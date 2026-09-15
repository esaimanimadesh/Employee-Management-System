package com.ems.employeemanagement.dto;

import com.ems.employeemanagement.entity.ERole;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileDTO {
    private Long id;
    private String username;
    private String email;
    private ERole role;
    private Long employeeId;
    private String employeeName;
    private String departmentName;
    private String roleName;
}
