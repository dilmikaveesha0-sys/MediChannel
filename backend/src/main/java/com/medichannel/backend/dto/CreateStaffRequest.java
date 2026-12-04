package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public class CreateStaffRequest {

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @NotBlank(message = "Temporary password is required")
    @Pattern(
        regexp = "^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,72}$",
        message = "Password must be 8+ characters with at least one letter, number, and symbol"
    )
    private String password;

    @NotBlank(message = "Role is required")
    @Pattern(regexp = "^(DOCTOR|MANAGER)$", message = "Role must be DOCTOR or MANAGER")
    private String role;

    // Optional fields when creating DOCTOR directly
    private Long specialisationId;
    private String slmcNumber;
    private String qualifications;
    private String displayName;
    @DecimalMin(value = "0.00", message = "Consultation fee cannot be negative")
    private BigDecimal consultationFee;
    private String bio;

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public Long getSpecialisationId() { return specialisationId; }
    public void setSpecialisationId(Long specialisationId) { this.specialisationId = specialisationId; }
    public String getSlmcNumber() { return slmcNumber; }
    public void setSlmcNumber(String slmcNumber) { this.slmcNumber = slmcNumber; }
    public String getQualifications() { return qualifications; }
    public void setQualifications(String qualifications) { this.qualifications = qualifications; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public BigDecimal getConsultationFee() { return consultationFee; }
    public void setConsultationFee(BigDecimal consultationFee) { this.consultationFee = consultationFee; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
}
