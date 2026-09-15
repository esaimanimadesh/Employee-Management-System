package com.ems.employeemanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardDTO {
    private long totalEmployees;
    private long activeEmployees;
    private long onLeaveEmployees;
    private long inactiveEmployees;
    private long totalDepartments;
    private long totalRoles;
    private long todayPresent;
    private long todayCheckedOut;
    private long pendingLeaveRequests;
    private Map<String, Long> departmentEmployeeCounts;
}
