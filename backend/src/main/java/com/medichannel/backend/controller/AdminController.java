package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.AuditLogService;
import com.medichannel.backend.service.ReportService;
import com.medichannel.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserService userService;
    private final AuditLogService auditLogService;
    private final ReportService reportService;

    public AdminController(
            UserService userService,
            AuditLogService auditLogService,
            ReportService reportService
    ) {
        this.userService = userService;
        this.auditLogService = auditLogService;
        this.reportService = reportService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> getDashboard() {
        return reportService.getAdminDashboard();
    }

    @GetMapping("/users")
    public Page<UserResponse> getUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return userService.getUsers(role, status, PageRequest.of(page, Math.min(size, 100), Sort.by("id").descending()));
    }

    @PostMapping("/users/staff")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createStaff(@Valid @RequestBody CreateStaffRequest request) {
        return userService.createStaffAccount(request);
    }

    @PutMapping("/users/{userId}/activate")
    public Map<String, String> activateUser(@PathVariable Long userId) {
        userService.updateUserStatus(userId, "ACTIVE");
        return Map.of("message", "User account activated successfully");
    }

    @PutMapping("/users/{userId}/deactivate")
    public Map<String, String> deactivateUser(@PathVariable Long userId) {
        userService.updateUserStatus(userId, "INACTIVE");
        return Map.of("message", "User account deactivated successfully");
    }

    @PutMapping("/users/{userId}/reset-password")
    public Map<String, String> resetStaffPassword(
            @PathVariable Long userId,
            @Valid @RequestBody PasswordResetRequest request
    ) {
        userService.resetStaffPassword(userId, request.getNewPassword());
        return Map.of("message", "Staff temporary password reset successfully");
    }

    @GetMapping("/audit-logs")
    public Page<AuditLogResponse> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return auditLogService.getAuditLogs(PageRequest.of(page, Math.min(size, 100)));
    }
}
