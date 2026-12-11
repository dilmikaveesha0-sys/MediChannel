package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public class DoctorRequest {
    @NotNull(message = "User ID is required")
    private Long userId;

    @NotNull(message = "Specialisation ID is required")
    private Long specialisationId;

    @NotBlank(message = "SLMC number is required")
    @Size(max = 50)
    private String slmcNumber;

    @NotBlank(message = "Qualifications are required")
    private String qualifications;

    @NotBlank(message = "Display name is required")
    @Size(max = 150)
    private String displayName;

    @NotNull(message = "Consultation fee is required")
    @DecimalMin(value = "0.00", message = "Fee cannot be negative")
    private BigDecimal consultationFee;

    private String bio;

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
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
