package com.ems.employeemanagement.service;

import com.ems.employeemanagement.dto.DepartmentDTO;
import com.ems.employeemanagement.entity.Department;
import com.ems.employeemanagement.exception.DuplicateResourceException;
import com.ems.employeemanagement.exception.ResourceNotFoundException;
import com.ems.employeemanagement.repository.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;

    public List<DepartmentDTO> getAll() {
        return departmentRepository.findAll().stream().map(this::toDTO).toList();
    }

    public DepartmentDTO getById(Long id) {
        return toDTO(departmentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Department", id)));
    }

    @Transactional
    public DepartmentDTO create(DepartmentDTO dto) {
        if (departmentRepository.existsByDepartmentNameIgnoreCase(dto.getDepartmentName())) {
            throw new DuplicateResourceException("Department already exists: " + dto.getDepartmentName());
        }
        Department department = new Department();
        department.setDepartmentName(dto.getDepartmentName());
        return toDTO(departmentRepository.save(department));
    }

    @Transactional
    public DepartmentDTO update(Long id, DepartmentDTO dto) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Department", id));
        department.setDepartmentName(dto.getDepartmentName());
        return toDTO(departmentRepository.save(department));
    }

    @Transactional
    public void delete(Long id) {
        if (!departmentRepository.existsById(id)) {
            throw ResourceNotFoundException.of("Department", id);
        }
        departmentRepository.deleteById(id);
    }

    private DepartmentDTO toDTO(Department department) {
        DepartmentDTO dto = new DepartmentDTO();
        dto.setDepartmentId(department.getDepartmentId());
        dto.setDepartmentName(department.getDepartmentName());
        return dto;
    }
}
