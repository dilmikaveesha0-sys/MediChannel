package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public class UserResponse {
    private Long id;
    private String email;
    private String role;
    private String status;
    private boolean mustChangePassword;
    private OffsetDateTime createdAt;

    public UserResponse(Long id, String email, String role, String status, boolean mustChangePassword, OffsetDateTime createdAt) {
        this.id = id;
        this.email = email;
        this.role = role;
        this.status = status;
        this.mustChangePassword = mustChangePassword;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public String getStatus() { return status; }
    public boolean isMustChangePassword() { return mustChangePassword; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
