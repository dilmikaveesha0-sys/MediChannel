package com.medichannel.backend.dto;

import jakarta.validation.constraints.Size;

public class ConsultationRequest {
    @Size(max = 2000)
    private String diagnosis;
    @Size(max = 2000)
    private String advice;
    @Size(max = 2000)
    private String prescription;
    @Size(max = 2000)
    private String consultationNotes;
    private boolean finalizeConsultation = false;

    public String getDiagnosis() { return diagnosis; }
    public void setDiagnosis(String diagnosis) { this.diagnosis = diagnosis; }
    public String getAdvice() { return advice; }
    public void setAdvice(String advice) { this.advice = advice; }
    public String getPrescription() { return prescription; }
    public void setPrescription(String prescription) { this.prescription = prescription; }
    public String getConsultationNotes() { return consultationNotes; }
    public void setConsultationNotes(String consultationNotes) { this.consultationNotes = consultationNotes; }
    public boolean isFinalizeConsultation() { return finalizeConsultation; }
    public void setFinalizeConsultation(boolean finalizeConsultation) { this.finalizeConsultation = finalizeConsultation; }
}
