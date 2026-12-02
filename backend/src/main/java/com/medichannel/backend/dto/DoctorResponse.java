package com.medichannel.backend.dto;

import java.math.BigDecimal;

public class DoctorResponse {
    private Long id;
    private Long userId;
    private Long specialisationId;
    private String specialisationName;
    private String slmcNumber;
    private String qualifications;
    private String displayName;
    private BigDecimal consultationFee;
    private String bio;

    public DoctorResponse(Long id, Long userId, Long specialisationId, String specialisationName,
                          String slmcNumber, String qualifications, String displayName,
                          BigDecimal consultationFee, String bio) {
        this.id = id;
        this.userId = userId;
        this.specialisationId = specialisationId;
        this.specialisationName = specialisationName;
        this.slmcNumber = slmcNumber;
        this.qualifications = qualifications;
        this.displayName = displayName;
        this.consultationFee = consultationFee;
        this.bio = bio;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getSpecialisationId() { return specialisationId; }
    public String getSpecialisationName() { return specialisationName; }
    public String getSlmcNumber() { return slmcNumber; }
    public String getQualifications() { return qualifications; }
    public String getDisplayName() { return displayName; }
    public BigDecimal getConsultationFee() { return consultationFee; }
    public String getBio() { return bio; }
}
