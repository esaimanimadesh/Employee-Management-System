package com.ems.employeemanagement.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RoleDTO {
    private Long roleId;

    @NotBlank(message = "Role name is required")
    private String roleName;
}
