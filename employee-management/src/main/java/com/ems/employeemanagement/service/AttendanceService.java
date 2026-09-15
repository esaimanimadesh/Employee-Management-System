package com.ems.employeemanagement.service;

import com.ems.employeemanagement.dto.AttendanceDTO;
import com.ems.employeemanagement.entity.Attendance;
import com.ems.employeemanagement.entity.ERole;
import com.ems.employeemanagement.entity.Employee;
import com.ems.employeemanagement.entity.User;
import com.ems.employeemanagement.exception.ResourceNotFoundException;
import com.ems.employeemanagement.repository.AttendanceRepository;
import com.ems.employeemanagement.repository.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional
    public AttendanceDTO checkIn(Long employeeId) {
        validateEmployeeAccess(employeeId);

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", employeeId));

        LocalDate today = LocalDate.now();
        Attendance attendance = attendanceRepository
                .findByEmployee_EmployeeIdAndDate(employeeId, today)
                .orElseGet(() -> {
                    Attendance a = new Attendance();
                    a.setEmployee(employee);
                    a.setDate(today);
                    return a;
                });

        if (attendance.getCheckIn() != null) {
            throw new IllegalArgumentException("Employee has already checked in today");
        }

        attendance.setCheckIn(LocalTime.now());
        return toDTO(attendanceRepository.save(attendance));
    }

    @Transactional
    public AttendanceDTO checkOut(Long employeeId) {
        validateEmployeeAccess(employeeId);

        LocalDate today = LocalDate.now();
        Attendance attendance = attendanceRepository
                .findByEmployee_EmployeeIdAndDate(employeeId, today)
                .orElseThrow(() -> new IllegalArgumentException("Employee has not checked in today"));

        if (attendance.getCheckOut() != null) {
            throw new IllegalArgumentException("Employee has already checked out today");
        }

        attendance.setCheckOut(LocalTime.now());
        return toDTO(attendanceRepository.save(attendance));
    }

    @Transactional(readOnly = true)
    public Page<AttendanceDTO> getAll(LocalDate date, Long employeeId, Pageable pageable) {
        return attendanceRepository.searchAttendance(date, employeeId, pageable).map(this::toDTO);
    }

    @Transactional(readOnly = true)
    public Page<AttendanceDTO> getByEmployee(Long employeeId, Pageable pageable) {
        validateEmployeeAccess(employeeId);
        if (!employeeRepository.existsById(employeeId)) {
            throw ResourceNotFoundException.of("Employee", employeeId);
        }
        return attendanceRepository.findByEmployee_EmployeeId(employeeId, pageable).map(this::toDTO);
    }

    @Transactional(readOnly = true)
    public AttendanceDTO getTodayStatus(Long employeeId) {
        validateEmployeeAccess(employeeId);
        LocalDate today = LocalDate.now();
        return attendanceRepository.findByEmployee_EmployeeIdAndDate(employeeId, today)
                .map(this::toDTO)
                .orElse(null);
    }

    private void validateEmployeeAccess(Long employeeId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof User user) {
            if (user.getRole() == ERole.EMPLOYEE) {
                if (user.getEmployee() == null || !user.getEmployee().getEmployeeId().equals(employeeId)) {
                    throw new AccessDeniedException("You are not authorized to access attendance for this employee");
                }
            }
        }
    }

    private AttendanceDTO toDTO(Attendance attendance) {
        AttendanceDTO dto = new AttendanceDTO();
        dto.setAttendanceId(attendance.getAttendanceId());
        dto.setEmployeeId(attendance.getEmployee().getEmployeeId());
        dto.setEmployeeName(attendance.getEmployee().getFirstName() + " " + attendance.getEmployee().getLastName());
        dto.setDate(attendance.getDate());
        dto.setCheckIn(attendance.getCheckIn());
        dto.setCheckOut(attendance.getCheckOut());
        return dto;
    }
}
