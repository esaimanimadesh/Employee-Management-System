package com.ems.employeemanagement.service;

import com.ems.employeemanagement.dto.RoleDTO;
import com.ems.employeemanagement.entity.Role;
import com.ems.employeemanagement.exception.DuplicateResourceException;
import com.ems.employeemanagement.exception.ResourceNotFoundException;
import com.ems.employeemanagement.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RoleService {

    private final RoleRepository roleRepository;

    public List<RoleDTO> getAll() {
        return roleRepository.findAll().stream()
                .map(this::toDTO)
                .toList();
    }

    public RoleDTO getById(Long id) {
        return toDTO(roleRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Role", id)));
    }

    @Transactional
    public RoleDTO create(RoleDTO dto) {
        if (roleRepository.existsByRoleNameIgnoreCase(dto.getRoleName())) {
            throw new DuplicateResourceException("Role already exists: " + dto.getRoleName());
        }
        Role role = new Role();
        role.setRoleName(dto.getRoleName());
        return toDTO(roleRepository.save(role));
    }

    @Transactional
    public RoleDTO update(Long id, RoleDTO dto) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Role", id));

        if (!role.getRoleName().equalsIgnoreCase(dto.getRoleName())
                && roleRepository.existsByRoleNameIgnoreCase(dto.getRoleName())) {
            throw new DuplicateResourceException("Role already exists: " + dto.getRoleName());
        }

        role.setRoleName(dto.getRoleName());
        return toDTO(roleRepository.save(role));
    }

    @Transactional
    public void delete(Long id) {
        if (!roleRepository.existsById(id)) {
            throw ResourceNotFoundException.of("Role", id);
        }
        roleRepository.deleteById(id);
    }

    private RoleDTO toDTO(Role role) {
        RoleDTO dto = new RoleDTO();
        dto.setRoleId(role.getRoleId());
        dto.setRoleName(role.getRoleName());
        return dto;
    }
}
