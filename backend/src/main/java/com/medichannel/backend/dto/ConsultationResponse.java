package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public class ConsultationResponse {
    private Long id;
    private Long appointmentId;
    private String bookingReference;
    private String patientName;
    private String doctorName;
    private String diagnosis;
    private String advice;
    private String prescription;
    private String consultationNotes;
    private boolean finalized;
    private OffsetDateTime createdAt;
    private OffsetDateTime endedAt;

    public ConsultationResponse(Long id, Long appointmentId, String bookingReference, String patientName,
                                String doctorName, String diagnosis, String advice, String prescription,
                                String consultationNotes, boolean finalized, OffsetDateTime createdAt,
                                OffsetDateTime endedAt) {
        this.id = id;
        this.appointmentId = appointmentId;
        this.bookingReference = bookingReference;
        this.patientName = patientName;
        this.doctorName = doctorName;
        this.diagnosis = diagnosis;
        this.advice = advice;
        this.prescription = prescription;
        this.consultationNotes = consultationNotes;
        this.finalized = finalized;
        this.createdAt = createdAt;
        this.endedAt = endedAt;
    }

    public Long getId() { return id; }
    public Long getAppointmentId() { return appointmentId; }
    public String getBookingReference() { return bookingReference; }
    public String getPatientName() { return patientName; }
    public String getDoctorName() { return doctorName; }
    public String getDiagnosis() { return diagnosis; }
    public String getAdvice() { return advice; }
    public String getPrescription() { return prescription; }
    public String getConsultationNotes() { return consultationNotes; }
    public boolean isFinalized() { return finalized; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getEndedAt() { return endedAt; }
}
