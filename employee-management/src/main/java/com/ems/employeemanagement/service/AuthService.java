package com.ems.employeemanagement.service;

import com.ems.employeemanagement.dto.JwtResponse;
import com.ems.employeemanagement.dto.LoginRequest;
import com.ems.employeemanagement.dto.RegisterRequest;
import com.ems.employeemanagement.dto.UserProfileDTO;
import com.ems.employeemanagement.entity.ERole;
import com.ems.employeemanagement.entity.Employee;
import com.ems.employeemanagement.entity.User;
import com.ems.employeemanagement.exception.DuplicateResourceException;
import com.ems.employeemanagement.exception.ResourceNotFoundException;
import com.ems.employeemanagement.repository.EmployeeRepository;
import com.ems.employeemanagement.repository.UserRepository;
import com.ems.employeemanagement.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    @Transactional
    public JwtResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException("Username is already taken: " + request.getUsername());
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email is already registered: " + request.getEmail());
        }

        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole() != null ? request.getRole() : ERole.EMPLOYEE);

        if (request.getEmployeeId() != null) {
            Employee employee = employeeRepository.findById(request.getEmployeeId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Employee", request.getEmployeeId()));
            user.setEmployee(employee);
        }

        User saved = userRepository.save(user);
        String token = jwtUtil.generateToken(saved);

        Long empId = saved.getEmployee() != null ? saved.getEmployee().getEmployeeId() : null;
        String empName = saved.getEmployee() != null
                ? saved.getEmployee().getFirstName() + " " + saved.getEmployee().getLastName()
                : null;

        return new JwtResponse(token, saved.getId(), saved.getUsername(), saved.getEmail(), saved.getRole().name(), empId, empName);
    }

    @Transactional(readOnly = true)
    public JwtResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));

        UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String token = jwtUtil.generateToken(userDetails);
        Long empId = user.getEmployee() != null ? user.getEmployee().getEmployeeId() : null;
        String empName = user.getEmployee() != null
                ? user.getEmployee().getFirstName() + " " + user.getEmployee().getLastName()
                : null;

        return new JwtResponse(token, user.getId(), user.getUsername(), user.getEmail(), user.getRole().name(), empId, empName);
    }

    @Transactional(readOnly = true)
    public UserProfileDTO getCurrentUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        UserProfileDTO profile = new UserProfileDTO();
        profile.setId(user.getId());
        profile.setUsername(user.getUsername());
        profile.setEmail(user.getEmail());
        profile.setRole(user.getRole());

        if (user.getEmployee() != null) {
            Employee emp = user.getEmployee();
            profile.setEmployeeId(emp.getEmployeeId());
            profile.setEmployeeName(emp.getFirstName() + " " + emp.getLastName());
            if (emp.getDepartment() != null) {
                profile.setDepartmentName(emp.getDepartment().getDepartmentName());
            }
            if (emp.getRole() != null) {
                profile.setRoleName(emp.getRole().getRoleName());
            }
        }
        return profile;
    }
}
