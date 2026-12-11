package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public class SessionResponse {
    private Long id;
    private Long doctorId;
    private String doctorName;
    private Long specialisationId;
    private String specialisationName;
    private Long roomId;
    private String roomNumber;
    private String roomName;
    private LocalDate sessionDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private String sessionType;
    private Integer capacity;
    private Integer minutesPerPatient;
    private Integer delayMinutes;
    private Integer currentServingNumber;
    private long bookedCount;
    private long numbersLeft;
    private BigDecimal consultationFee;
    private String status;

    public SessionResponse(Long id, Long doctorId, String doctorName, Long specialisationId, String specialisationName,
                           Long roomId, String roomNumber, String roomName, LocalDate sessionDate, LocalTime startTime,
                           LocalTime endTime, String sessionType, Integer capacity, Integer minutesPerPatient,
                           Integer delayMinutes, Integer currentServingNumber, long bookedCount, long numbersLeft,
                           BigDecimal consultationFee, String status) {
        this.id = id;
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.specialisationId = specialisationId;
        this.specialisationName = specialisationName;
        this.roomId = roomId;
        this.roomNumber = roomNumber;
        this.roomName = roomName;
        this.sessionDate = sessionDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.sessionType = sessionType;
        this.capacity = capacity;
        this.minutesPerPatient = minutesPerPatient;
        this.delayMinutes = delayMinutes;
        this.currentServingNumber = currentServingNumber;
        this.bookedCount = bookedCount;
        this.numbersLeft = numbersLeft;
        this.consultationFee = consultationFee;
        this.status = status;
    }

    public Long getId() { return id; }
    public Long getDoctorId() { return doctorId; }
    public String getDoctorName() { return doctorName; }
    public Long getSpecialisationId() { return specialisationId; }
    public String getSpecialisationName() { return specialisationName; }
    public Long getRoomId() { return roomId; }
    public String getRoomNumber() { return roomNumber; }
    public String getRoomName() { return roomName; }
    public LocalDate getSessionDate() { return sessionDate; }
    public LocalTime getStartTime() { return startTime; }
    public LocalTime getEndTime() { return endTime; }
    public String getSessionType() { return sessionType; }
    public Integer getCapacity() { return capacity; }
    public Integer getMinutesPerPatient() { return minutesPerPatient; }
    public Integer getDelayMinutes() { return delayMinutes; }
    public Integer getCurrentServingNumber() { return currentServingNumber; }
    public long getBookedCount() { return bookedCount; }
    public long getNumbersLeft() { return numbersLeft; }
    public BigDecimal getConsultationFee() { return consultationFee; }
    public String getStatus() { return status; }
}
