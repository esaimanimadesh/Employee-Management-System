package com.ems.employeemanagement.config;

import com.ems.employeemanagement.entity.*;
import com.ems.employeemanagement.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;
    private final RoleRepository roleRepository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final AttendanceRepository attendanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        log.info("Checking if initial seed data is required...");

        // 1. Seed Departments
        if (departmentRepository.count() == 0) {
            log.info("Seeding default departments...");
            List<String> departments = List.of(
                    "Engineering", "Human Resources", "Finance", "Marketing", "Sales", "Customer Support"
            );
            for (String name : departments) {
                Department dept = new Department();
                dept.setDepartmentName(name);
                departmentRepository.save(dept);
            }
        }

        // 2. Seed Job Roles
        if (roleRepository.count() == 0) {
            log.info("Seeding default job roles...");
            List<String> roles = List.of(
                    "Senior Software Engineer", "Full Stack Developer", "HR Manager",
                    "Financial Analyst", "Marketing Specialist", "Sales Executive", "DevOps Engineer"
            );
            for (String name : roles) {
                Role role = new Role();
                role.setRoleName(name);
                roleRepository.save(role);
            }
        }

        // 3. Seed Users & Employees if admin does not exist
        if (!userRepository.existsByUsername("admin")) {
            log.info("Seeding default admin and employee accounts...");

            Department engDept = departmentRepository.findByDepartmentNameIgnoreCase("Engineering").orElse(null);
            Department hrDept = departmentRepository.findByDepartmentNameIgnoreCase("Human Resources").orElse(null);
            Role devRole = roleRepository.findByRoleNameIgnoreCase("Senior Software Engineer").orElse(null);
            Role hrRole = roleRepository.findByRoleNameIgnoreCase("HR Manager").orElse(null);

            // Admin Employee
            Employee adminEmp = new Employee();
            adminEmp.setFirstName("System");
            adminEmp.setLastName("Administrator");
            adminEmp.setEmail("admin@company.com");
            adminEmp.setPhone("123-456-7890");
            adminEmp.setSalary(new BigDecimal("120000.00"));
            adminEmp.setDepartment(engDept);
            adminEmp.setRole(devRole);
            adminEmp.setJoiningDate(LocalDate.of(2023, 1, 15));
            adminEmp.setStatus(EmployeeStatus.ACTIVE);
            adminEmp = employeeRepository.save(adminEmp);

            // Admin User Login
            User adminUser = new User();
            adminUser.setUsername("admin");
            adminUser.setEmail("admin@company.com");
            adminUser.setPassword(passwordEncoder.encode("admin123"));
            adminUser.setRole(ERole.ADMIN);
            adminUser.setEmployee(adminEmp);
            userRepository.save(adminUser);

            // Standard Employee 1
            Employee emp1 = new Employee();
            emp1.setFirstName("Jane");
            emp1.setLastName("Doe");
            emp1.setEmail("jane.doe@company.com");
            emp1.setPhone("987-654-3210");
            emp1.setSalary(new BigDecimal("85000.00"));
            emp1.setDepartment(engDept);
            emp1.setRole(devRole);
            emp1.setJoiningDate(LocalDate.of(2023, 6, 1));
            emp1.setStatus(EmployeeStatus.ACTIVE);
            emp1 = employeeRepository.save(emp1);

            // Employee User Login
            User empUser = new User();
            empUser.setUsername("employee");
            empUser.setEmail("jane.doe@company.com");
            empUser.setPassword(passwordEncoder.encode("employee123"));
            empUser.setRole(ERole.EMPLOYEE);
            empUser.setEmployee(emp1);
            userRepository.save(empUser);

            // Standard Employee 2
            Employee emp2 = new Employee();
            emp2.setFirstName("Michael");
            emp2.setLastName("Scott");
            emp2.setEmail("michael.scott@company.com");
            emp2.setPhone("555-0199");
            emp2.setSalary(new BigDecimal("78000.00"));
            emp2.setDepartment(hrDept);
            emp2.setRole(hrRole);
            emp2.setJoiningDate(LocalDate.of(2024, 2, 10));
            emp2.setStatus(EmployeeStatus.ACTIVE);
            employeeRepository.save(emp2);

            // Sample Attendance for today for Jane Doe
            Attendance att = new Attendance();
            att.setEmployee(emp1);
            att.setDate(LocalDate.now());
            att.setCheckIn(LocalTime.of(9, 15));
            attendanceRepository.save(att);

            // Sample Leave Request for Jane Doe
            LeaveRequest leave = new LeaveRequest();
            leave.setEmployee(emp1);
            leave.setLeaveType("CASUAL");
            leave.setFromDate(LocalDate.now().plusDays(5));
            leave.setToDate(LocalDate.now().plusDays(7));
            leave.setStatus(LeaveStatus.PENDING);
            leaveRequestRepository.save(leave);

            log.info("Seed data successfully initialized! Default credentials:");
            log.info(" -> Admin: admin / admin123");
            log.info(" -> Employee: employee / employee123");
        }
    }
}
