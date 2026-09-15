package com.ems.employeemanagement.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CheckInOutRequest {

    @NotNull(message = "employeeId is required")
    private Long employeeId;
}
