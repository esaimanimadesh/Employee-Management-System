package com.ems.employeemanagement.service;

import com.ems.employeemanagement.dto.LeaveRequestDTO;
import com.ems.employeemanagement.entity.ERole;
import com.ems.employeemanagement.entity.Employee;
import com.ems.employeemanagement.entity.LeaveRequest;
import com.ems.employeemanagement.entity.LeaveStatus;
import com.ems.employeemanagement.entity.User;
import com.ems.employeemanagement.exception.ResourceNotFoundException;
import com.ems.employeemanagement.repository.EmployeeRepository;
import com.ems.employeemanagement.repository.LeaveRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LeaveRequestService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional
    public LeaveRequestDTO create(LeaveRequestDTO dto) {
        validateEmployeeOwnership(dto.getEmployeeId());

        Employee employee = employeeRepository.findById(dto.getEmployeeId())
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", dto.getEmployeeId()));

        if (dto.getToDate().isBefore(dto.getFromDate())) {
            throw new IllegalArgumentException("toDate cannot be before fromDate");
        }

        LeaveRequest leaveRequest = new LeaveRequest();
        leaveRequest.setEmployee(employee);
        leaveRequest.setLeaveType(dto.getLeaveType());
        leaveRequest.setFromDate(dto.getFromDate());
        leaveRequest.setToDate(dto.getToDate());
        leaveRequest.setStatus(LeaveStatus.PENDING);

        return toDTO(leaveRequestRepository.save(leaveRequest));
    }

    @Transactional(readOnly = true)
    public Page<LeaveRequestDTO> getAll(Long employeeId, Pageable pageable) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof User user) {
            if (user.getRole() == ERole.EMPLOYEE) {
                // An employee can only view their own leave requests
                if (user.getEmployee() != null) {
                    employeeId = user.getEmployee().getEmployeeId();
                } else {
                    return Page.empty(pageable);
                }
            }
        }

        if (employeeId != null) {
            return leaveRequestRepository.findByEmployee_EmployeeId(employeeId, pageable).map(this::toDTO);
        }
        return leaveRequestRepository.findAll(pageable).map(this::toDTO);
    }

    @Transactional
    public LeaveRequestDTO updateStatus(Long leaveId, LeaveStatus status) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> ResourceNotFoundException.of("LeaveRequest", leaveId));
        leaveRequest.setStatus(status);
        return toDTO(leaveRequestRepository.save(leaveRequest));
    }

    @Transactional
    public void delete(Long leaveId) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> ResourceNotFoundException.of("LeaveRequest", leaveId));

        validateEmployeeOwnership(leaveRequest.getEmployee().getEmployeeId());
        if (leaveRequest.getStatus() != LeaveStatus.PENDING) {
            throw new IllegalArgumentException("Only PENDING leave requests can be cancelled");
        }
        leaveRequestRepository.delete(leaveRequest);
    }

    private void validateEmployeeOwnership(Long employeeId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof User user) {
            if (user.getRole() == ERole.EMPLOYEE) {
                if (user.getEmployee() == null || !user.getEmployee().getEmployeeId().equals(employeeId)) {
                    throw new AccessDeniedException("You are not authorized to submit or modify leaves for this employee");
                }
            }
        }
    }

    private LeaveRequestDTO toDTO(LeaveRequest leaveRequest) {
        LeaveRequestDTO dto = new LeaveRequestDTO();
        dto.setLeaveId(leaveRequest.getLeaveId());
        dto.setEmployeeId(leaveRequest.getEmployee().getEmployeeId());
        dto.setEmployeeName(leaveRequest.getEmployee().getFirstName() + " " + leaveRequest.getEmployee().getLastName());
        dto.setLeaveType(leaveRequest.getLeaveType());
        dto.setFromDate(leaveRequest.getFromDate());
        dto.setToDate(leaveRequest.getToDate());
        dto.setStatus(leaveRequest.getStatus());
        return dto;
    }
}
