package com.hms.service;

import com.hms.dto.department.DepartmentRequest;
import com.hms.dto.department.DepartmentResponse;

import java.util.List;

public interface DepartmentService {
    DepartmentResponse create(DepartmentRequest request);
    DepartmentResponse update(Long id, DepartmentRequest request);
    List<DepartmentResponse> getAll(boolean activeOnly);
    DepartmentResponse getById(Long id);
    void toggleActive(Long id, boolean active);
}
