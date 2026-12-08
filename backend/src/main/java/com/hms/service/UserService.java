package com.hms.service;

import com.hms.dto.common.PageResponse;
import com.hms.dto.user.UserCreateRequest;
import com.hms.dto.user.UserResponse;
import com.hms.entity.RoleName;

public interface UserService {
    PageResponse<UserResponse> getUsers(String search, RoleName role, int page, int size);
    UserResponse createStaffUser(UserCreateRequest request);
    UserResponse toggleStatus(Long id, boolean enabled, String currentAdminEmail);
}
