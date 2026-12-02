package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;

public class AppointmentResponse {
    private Long id;
    private String bookingReference;
    private Long patientId;
    private String patientName;
    private Long sessionId;
    private Long doctorId;
    private String doctorName;
    private String specialisationName;
    private LocalDate sessionDate;
    private LocalTime startTime;
    private String sessionType;
    private String roomNumber;
    private String sessionStatus;
    private Integer currentServingNumber;
    private Integer appointmentNumber;
    private Integer patientsAhead;
    private LocalTime estimatedTime;
    private String reasonForVisit; // NULL for ADMIN & MANAGER (privacy rule!)
    private String status;
    private String paymentStatus;
    private String paymentMethod;
    private BigDecimal amount;
    private OffsetDateTime bookedAt;

    public AppointmentResponse(Long id, String bookingReference, Long patientId, String patientName,
                               Long sessionId, Long doctorId, String doctorName, String specialisationName,
                               LocalDate sessionDate, LocalTime startTime, String sessionType, String roomNumber,
                               String sessionStatus, Integer currentServingNumber, Integer appointmentNumber,
                               Integer patientsAhead, LocalTime estimatedTime, String reasonForVisit,
                               String status, String paymentStatus, String paymentMethod, BigDecimal amount,
                               OffsetDateTime bookedAt) {
        this.id = id;
        this.bookingReference = bookingReference;
        this.patientId = patientId;
        this.patientName = patientName;
        this.sessionId = sessionId;
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.specialisationName = specialisationName;
        this.sessionDate = sessionDate;
        this.startTime = startTime;
        this.sessionType = sessionType;
        this.roomNumber = roomNumber;
        this.sessionStatus = sessionStatus;
        this.currentServingNumber = currentServingNumber;
        this.appointmentNumber = appointmentNumber;
        this.patientsAhead = patientsAhead;
        this.estimatedTime = estimatedTime;
        this.reasonForVisit = reasonForVisit;
        this.status = status;
        this.paymentStatus = paymentStatus;
        this.paymentMethod = paymentMethod;
        this.amount = amount;
        this.bookedAt = bookedAt;
    }

    public Long getId() { return id; }
    public String getBookingReference() { return bookingReference; }
    public Long getPatientId() { return patientId; }
    public String getPatientName() { return patientName; }
    public Long getSessionId() { return sessionId; }
    public Long getDoctorId() { return doctorId; }
    public String getDoctorName() { return doctorName; }
    public String getSpecialisationName() { return specialisationName; }
    public LocalDate getSessionDate() { return sessionDate; }
    public LocalTime getStartTime() { return startTime; }
    public String getSessionType() { return sessionType; }
    public String getRoomNumber() { return roomNumber; }
    public String getSessionStatus() { return sessionStatus; }
    public Integer getCurrentServingNumber() { return currentServingNumber; }
    public Integer getAppointmentNumber() { return appointmentNumber; }
    public Integer getPatientsAhead() { return patientsAhead; }
    public LocalTime getEstimatedTime() { return estimatedTime; }
    public String getReasonForVisit() { return reasonForVisit; }
    public String getStatus() { return status; }
    public String getPaymentStatus() { return paymentStatus; }
    public String getPaymentMethod() { return paymentMethod; }
    public BigDecimal getAmount() { return amount; }
    public OffsetDateTime getBookedAt() { return bookedAt; }
}
