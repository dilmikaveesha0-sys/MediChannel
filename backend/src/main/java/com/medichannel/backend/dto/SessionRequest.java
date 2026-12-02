package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public class SessionRequest {

    @NotNull(message = "Doctor ID is required")
    private Long doctorId;

    private Long roomId;

    @NotNull(message = "Session date is required")
    private LocalDate sessionDate;

    @NotNull(message = "Start time is required")
    private LocalTime startTime;

    @NotNull(message = "End time is required")
    private LocalTime endTime;

    @NotBlank(message = "Session type is required")
    @Pattern(regexp = "^(PHYSICAL|ONLINE)$", message = "Session type must be PHYSICAL or ONLINE")
    private String sessionType;

    @NotNull(message = "Capacity is required")
    @Min(value = 1, message = "Maximum patients must be at least 1")
    @Max(value = 60, message = "Maximum patients cannot exceed 60")
    private Integer capacity;

    @NotNull(message = "Minutes per patient is required")
    @Min(value = 5, message = "Minutes per patient must be at least 5")
    @Max(value = 30, message = "Minutes per patient cannot exceed 30")
    private Integer minutesPerPatient = 15;

    @NotNull(message = "Consultation fee is required")
    @DecimalMin(value = "0.00", message = "Fee cannot be negative")
    private BigDecimal consultationFee;

    public Long getDoctorId() { return doctorId; }
    public void setDoctorId(Long doctorId) { this.doctorId = doctorId; }
    public Long getRoomId() { return roomId; }
    public void setRoomId(Long roomId) { this.roomId = roomId; }
    public LocalDate getSessionDate() { return sessionDate; }
    public void setSessionDate(LocalDate sessionDate) { this.sessionDate = sessionDate; }
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }
    public String getSessionType() { return sessionType; }
    public void setSessionType(String sessionType) { this.sessionType = sessionType; }
    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }
    public Integer getMinutesPerPatient() { return minutesPerPatient; }
    public void setMinutesPerPatient(Integer minutesPerPatient) { this.minutesPerPatient = minutesPerPatient; }
    public BigDecimal getConsultationFee() { return consultationFee; }
    public void setConsultationFee(BigDecimal consultationFee) { this.consultationFee = consultationFee; }
}
