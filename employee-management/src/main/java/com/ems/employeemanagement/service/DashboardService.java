package com.ems.employeemanagement.service;

import com.ems.employeemanagement.dto.DashboardDTO;
import com.ems.employeemanagement.entity.EmployeeStatus;
import com.ems.employeemanagement.entity.LeaveStatus;
import com.ems.employeemanagement.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final RoleRepository roleRepository;
    private final AttendanceRepository attendanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;

    public DashboardDTO getStats() {
        LocalDate today = LocalDate.now();

        long totalEmployees = employeeRepository.count();
        long activeEmployees = employeeRepository.countByStatus(EmployeeStatus.ACTIVE);
        long onLeaveEmployees = employeeRepository.countByStatus(EmployeeStatus.ON_LEAVE);
        long inactiveEmployees = employeeRepository.countByStatus(EmployeeStatus.INACTIVE);

        long totalDepartments = departmentRepository.count();
        long totalRoles = roleRepository.count();

        long todayPresent = attendanceRepository.countByDate(today);
        long todayCheckedOut = attendanceRepository.countByDateAndCheckOutIsNotNull(today);
        long pendingLeaveRequests = leaveRequestRepository.countByStatus(LeaveStatus.PENDING);

        Map<String, Long> departmentCounts = new HashMap<>();
        List<Object[]> results = employeeRepository.countEmployeesByDepartment();
        for (Object[] row : results) {
            String deptName = (String) row[0];
            Long count = (Long) row[1];
            departmentCounts.put(deptName, count);
        }

        return DashboardDTO.builder()
                .totalEmployees(totalEmployees)
                .activeEmployees(activeEmployees)
                .onLeaveEmployees(onLeaveEmployees)
                .inactiveEmployees(inactiveEmployees)
                .totalDepartments(totalDepartments)
                .totalRoles(totalRoles)
                .todayPresent(todayPresent)
                .todayCheckedOut(todayCheckedOut)
                .pendingLeaveRequests(pendingLeaveRequests)
                .departmentEmployeeCounts(departmentCounts)
                .build();
    }
}
