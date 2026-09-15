package com.ems.employeemanagement.entity;

/**
 * Security roles used for authentication/authorization (Spring Security),
 * distinct from the business "roles" table (job titles like Manager, Developer).
 */
public enum ERole {
    ADMIN,
    EMPLOYEE
}
