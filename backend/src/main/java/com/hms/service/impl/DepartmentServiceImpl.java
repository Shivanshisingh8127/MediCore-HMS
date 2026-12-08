package com.hms.service.impl;

import com.hms.dto.department.DepartmentRequest;
import com.hms.dto.department.DepartmentResponse;
import com.hms.entity.Department;
import com.hms.exception.DuplicateResourceException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.mapper.DepartmentMapper;
import com.hms.repository.DepartmentRepository;
import com.hms.service.DepartmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentServiceImpl implements DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final DepartmentMapper departmentMapper;

    @Override
    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String trimmedName = request.getName().trim();
        if (departmentRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new DuplicateResourceException("Department already exists: " + trimmedName);
        }
        Department department = Department.builder()
                .name(trimmedName)
                .description(request.getDescription())
                .active(true)
                .build();
        return departmentMapper.toResponse(departmentRepository.save(department));
    }

    @Override
    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department department = findDepartment(id);
        String trimmedName = request.getName().trim();
        departmentRepository.findByNameIgnoreCase(trimmedName)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Department already exists: " + trimmedName);
                });
        department.setName(trimmedName);
        department.setDescription(request.getDescription());
        return departmentMapper.toResponse(departmentRepository.save(department));
    }

    @Override
    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAll(boolean activeOnly) {
        List<Department> list = activeOnly
                ? departmentRepository.findByActiveTrueOrderByNameAsc()
                : departmentRepository.findAllByOrderByNameAsc();
        return list.stream().map(departmentMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public DepartmentResponse getById(Long id) {
        return departmentMapper.toResponse(findDepartment(id));
    }

    @Override
    @Transactional
    public void toggleActive(Long id, boolean active) {
        Department department = findDepartment(id);
        department.setActive(active);
        departmentRepository.save(department);
    }

    private Department findDepartment(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
    }
}
