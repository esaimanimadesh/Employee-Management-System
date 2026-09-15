-- ==========================================================
-- Employee Management System - Database Schema
-- MySQL 8+
-- Note: Hibernate (spring.jpa.hibernate.ddl-auto=update) will also
-- create/update these tables automatically on app startup.
-- This script is provided for manual setup / review / seeding.
-- ==========================================================

CREATE DATABASE IF NOT EXISTS employee_management_db;
USE employee_management_db;

-- ----------------------------------------------------------
-- departments
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    department_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE
);

-- ----------------------------------------------------------
-- roles (job roles, e.g. "Software Engineer")
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    role_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(100) NOT NULL UNIQUE
);

-- ----------------------------------------------------------
-- employees
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS employees (
    employee_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    phone         VARCHAR(20),
    salary        DECIMAL(12,2) NOT NULL,
    department_id BIGINT,
    role_id       BIGINT,
    joining_date  DATE,
    status        VARCHAR(20) DEFAULT 'ACTIVE',
    CONSTRAINT fk_employee_department FOREIGN KEY (department_id) REFERENCES departments(department_id) ON DELETE SET NULL,
    CONSTRAINT fk_employee_role FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE SET NULL
);

-- ----------------------------------------------------------
-- attendance
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance (
    attendance_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id   BIGINT NOT NULL,
    date          DATE NOT NULL,
    check_in      TIME,
    check_out     TIME,
    CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE CASCADE,
    CONSTRAINT uq_attendance_employee_date UNIQUE (employee_id, date)
);

-- ----------------------------------------------------------
-- leave_requests
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS leave_requests (
    leave_id    BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    leave_type  VARCHAR(50) NOT NULL,
    from_date   DATE NOT NULL,
    to_date     DATE NOT NULL,
    status      VARCHAR(20) DEFAULT 'PENDING',
    CONSTRAINT fk_leave_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- users (authentication)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(50) NOT NULL UNIQUE,
    email       VARCHAR(150) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    role        VARCHAR(20) NOT NULL DEFAULT 'EMPLOYEE',
    employee_id BIGINT,
    CONSTRAINT fk_user_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE SET NULL
);

-- ----------------------------------------------------------
-- Seed data (optional)
-- ----------------------------------------------------------
INSERT INTO departments (department_name) VALUES ('Engineering'), ('Human Resources'), ('Sales') 
    ON DUPLICATE KEY UPDATE department_name = department_name;

INSERT INTO roles (role_name) VALUES ('Software Engineer'), ('HR Manager'), ('Sales Executive')
    ON DUPLICATE KEY UPDATE role_name = role_name;
