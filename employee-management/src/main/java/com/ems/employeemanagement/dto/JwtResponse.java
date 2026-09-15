package com.ems.employeemanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class JwtResponse {
    private String token;
    private String type = "Bearer";
    private Long userId;
    private String username;
    private String email;
    private String role;
    private Long employeeId;
    private String employeeName;

    public JwtResponse(String token, Long userId, String username, String email, String role, Long employeeId, String employeeName) {
        this.token = token;
        this.userId = userId;
        this.username = username;
        this.email = email;
        this.role = role;
        this.employeeId = employeeId;
        this.employeeName = employeeName;
    }

    public JwtResponse(String token, Long userId, String username, String role) {
        this(token, userId, username, null, role, null, null);
    }
}
