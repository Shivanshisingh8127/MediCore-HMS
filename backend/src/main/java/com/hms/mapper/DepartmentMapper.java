package com.hms.mapper;

import com.hms.dto.department.DepartmentResponse;
import com.hms.entity.Department;
import org.springframework.stereotype.Component;

@Component
public class DepartmentMapper {
    public DepartmentResponse toResponse(Department d) {
        return DepartmentResponse.builder()
                .id(d.getId())
                .name(d.getName())
                .description(d.getDescription())
                .active(d.isActive())
                .build();
    }
}
