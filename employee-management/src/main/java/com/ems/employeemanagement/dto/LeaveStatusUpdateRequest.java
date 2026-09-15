package com.ems.employeemanagement.dto;

import com.ems.employeemanagement.entity.LeaveStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class LeaveStatusUpdateRequest {
    @NotNull(message = "status is required")
    private LeaveStatus status;
}
