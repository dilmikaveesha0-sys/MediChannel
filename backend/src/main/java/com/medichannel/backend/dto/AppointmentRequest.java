package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class AppointmentRequest {

    // Optional for walk-in (Manager specifies patientId); ignored for CUSTOMER (derived from JWT userId)
    private Long patientId;

    @NotNull(message = "Session ID is required")
    private Long sessionId;

    @Size(max = 500, message = "Reason for visit must not exceed 500 characters")
    private String reasonForVisit;

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }
    public Long getSessionId() { return sessionId; }
    public void setSessionId(Long sessionId) { this.sessionId = sessionId; }
    public String getReasonForVisit() { return reasonForVisit; }
    public void setReasonForVisit(String reasonForVisit) { this.reasonForVisit = reasonForVisit; }
}
