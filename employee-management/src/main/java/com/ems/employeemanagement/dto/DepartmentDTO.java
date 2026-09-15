package com.ems.employeemanagement.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class DepartmentDTO {
    private Long departmentId;

    @NotBlank(message = "Department name is required")
    private String departmentName;
}
