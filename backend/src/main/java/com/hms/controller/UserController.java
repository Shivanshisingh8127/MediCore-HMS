package com.hms.controller;

import com.hms.dto.common.ApiResponse;
import com.hms.dto.common.PageResponse;
import com.hms.dto.user.UserCreateRequest;
import com.hms.dto.user.UserResponse;
import com.hms.entity.RoleName;
import com.hms.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public ApiResponse<PageResponse<UserResponse>> getUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) RoleName role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(userService.getUsers(search, role, page, size));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> createStaff(@Valid @RequestBody UserCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.of("User account created", userService.createStaffUser(request)));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<UserResponse> toggleStatus(@PathVariable Long id,
                                                  @RequestParam boolean enabled,
                                                  Authentication authentication) {
        return ApiResponse.of("User status updated",
                userService.toggleStatus(id, enabled, authentication.getName()));
    }
}
