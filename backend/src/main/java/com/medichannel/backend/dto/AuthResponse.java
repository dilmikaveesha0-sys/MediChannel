package com.medichannel.backend.dto;

public class AuthResponse {

    private String token;
    private String tokenType = "Bearer";
    private Long userId;
    private String role;
    private boolean mustChangePassword;

    public AuthResponse(String token, Long userId, String role, boolean mustChangePassword) {
        this.token = token;
        this.userId = userId;
        this.role = role;
        this.mustChangePassword = mustChangePassword;
    }

    public String getToken() { return token; }
    public String getTokenType() { return tokenType; }
    public Long getUserId() { return userId; }
    public String getRole() { return role; }
    public boolean isMustChangePassword() { return mustChangePassword; }
}
