package com.ems.employeemanagement.service;

import com.ems.employeemanagement.dto.EmployeeDTO;
import com.ems.employeemanagement.entity.Department;
import com.ems.employeemanagement.entity.ERole;
import com.ems.employeemanagement.entity.Employee;
import com.ems.employeemanagement.entity.Role;
import com.ems.employeemanagement.entity.User;
import com.ems.employeemanagement.exception.DuplicateResourceException;
import com.ems.employeemanagement.exception.ResourceNotFoundException;
import com.ems.employeemanagement.repository.AttendanceRepository;
import com.ems.employeemanagement.repository.DepartmentRepository;
import com.ems.employeemanagement.repository.EmployeeRepository;
import com.ems.employeemanagement.repository.LeaveRequestRepository;
import com.ems.employeemanagement.repository.RoleRepository;
import com.ems.employeemanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final AttendanceRepository attendanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final PasswordEncoder passwordEncoder;

    public Page<EmployeeDTO> getAll(String search, Long departmentId, Pageable pageable) {
        return employeeRepository.search(
                (search == null || search.isBlank()) ? null : search,
                departmentId,
                pageable
        ).map(this::toDTO);
    }

    public EmployeeDTO getById(Long id) {
        return toDTO(employeeRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", id)));
    }

    @Transactional
    public EmployeeDTO create(EmployeeDTO dto) {
        if (employeeRepository.existsByEmailIgnoreCase(dto.getEmail())) {
            throw new DuplicateResourceException("Email already in use: " + dto.getEmail());
        }

        // Determine username: use provided username or auto-generate from email prefix
        String baseUsername = (dto.getUsername() != null && !dto.getUsername().isBlank())
                ? dto.getUsername().trim().toLowerCase()
                : dto.getEmail().split("@")[0].toLowerCase().replaceAll("[^a-z0-9._-]", "");

        if (baseUsername.isBlank()) {
            baseUsername = "user" + System.currentTimeMillis() % 10000;
        }

        // Ensure username uniqueness
        String finalUsername = baseUsername;
        int suffix = 1;
        while (userRepository.existsByUsername(finalUsername)) {
            finalUsername = baseUsername + suffix++;
        }

        // Determine password (use provided or default to employee123)
        String rawPassword = (dto.getPassword() != null && dto.getPassword().trim().length() >= 6)
                ? dto.getPassword().trim()
                : "employee123";

        Employee employee = new Employee();
        applyDto(employee, dto);
        Employee saved = employeeRepository.save(employee);

        // Always create and link the User login account
        if (!userRepository.existsByEmail(saved.getEmail())) {
            User user = new User();
            user.setUsername(finalUsername);
            user.setEmail(saved.getEmail());
            user.setPassword(passwordEncoder.encode(rawPassword));
            user.setRole(dto.getUserRole() != null ? dto.getUserRole() : ERole.EMPLOYEE);
            user.setEmployee(saved);
            userRepository.save(user);
        }

        return toDTO(saved);
    }

    @Transactional
    public EmployeeDTO update(Long id, EmployeeDTO dto) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", id));

        // If email changed, ensure uniqueness
        if (!employee.getEmail().equalsIgnoreCase(dto.getEmail())
                && employeeRepository.existsByEmailIgnoreCase(dto.getEmail())) {
            throw new DuplicateResourceException("Email already in use: " + dto.getEmail());
        }

        applyDto(employee, dto);
        return toDTO(employeeRepository.save(employee));
    }

    @Transactional
    public void delete(Long id) {
        if (!employeeRepository.existsById(id)) {
            throw ResourceNotFoundException.of("Employee", id);
        }

        // 1. Delete all attendance records for this employee to prevent FK constraint failure
        attendanceRepository.deleteByEmployeeId(id);

        // 2. Delete all leave requests for this employee to prevent FK constraint failure
        leaveRequestRepository.deleteByEmployeeId(id);

        // 3. Handle linked user account:
        //    - If it's an EMPLOYEE account, delete the user credentials so no orphaned login remains
        //    - If it's an ADMIN account, unlink the employee reference so the admin account stays active
        userRepository.findByEmployee_EmployeeId(id).ifPresent(user -> {
            if (user.getRole() == ERole.EMPLOYEE) {
                userRepository.delete(user);
            } else {
                user.setEmployee(null);
                userRepository.save(user);
            }
        });

        // 4. Finally, safely delete the employee record
        employeeRepository.deleteById(id);
    }

    private void applyDto(Employee employee, EmployeeDTO dto) {
        employee.setFirstName(dto.getFirstName());
        employee.setLastName(dto.getLastName());
        employee.setEmail(dto.getEmail());
        employee.setPhone(dto.getPhone());
        employee.setSalary(dto.getSalary());
        employee.setJoiningDate(dto.getJoiningDate());
        if (dto.getStatus() != null) {
            employee.setStatus(dto.getStatus());
        }

        if (dto.getDepartmentId() != null) {
            Department department = departmentRepository.findById(dto.getDepartmentId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Department", dto.getDepartmentId()));
            employee.setDepartment(department);
        } else {
            employee.setDepartment(null);
        }

        if (dto.getRoleId() != null) {
            Role role = roleRepository.findById(dto.getRoleId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Role", dto.getRoleId()));
            employee.setRole(role);
        } else {
            employee.setRole(null);
        }
    }

    private EmployeeDTO toDTO(Employee employee) {
        EmployeeDTO dto = new EmployeeDTO();
        dto.setEmployeeId(employee.getEmployeeId());
        dto.setFirstName(employee.getFirstName());
        dto.setLastName(employee.getLastName());
        dto.setEmail(employee.getEmail());
        dto.setPhone(employee.getPhone());
        dto.setSalary(employee.getSalary());
        dto.setJoiningDate(employee.getJoiningDate());
        dto.setStatus(employee.getStatus());
        if (employee.getDepartment() != null) {
            dto.setDepartmentId(employee.getDepartment().getDepartmentId());
            dto.setDepartmentName(employee.getDepartment().getDepartmentName());
        }
        if (employee.getRole() != null) {
            dto.setRoleId(employee.getRole().getRoleId());
            dto.setRoleName(employee.getRole().getRoleName());
        }
        return dto;
    }
}
