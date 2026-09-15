package com.ems.employeemanagement.dto;

import com.ems.employeemanagement.entity.LeaveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class LeaveRequestDTO {
    private Long leaveId;

    @NotNull(message = "employeeId is required")
    private Long employeeId;
    private String employeeName;

    @NotBlank(message = "leaveType is required")
    private String leaveType;

    @NotNull(message = "fromDate is required")
    private LocalDate fromDate;

    @NotNull(message = "toDate is required")
    private LocalDate toDate;

    private LeaveStatus status;
}
