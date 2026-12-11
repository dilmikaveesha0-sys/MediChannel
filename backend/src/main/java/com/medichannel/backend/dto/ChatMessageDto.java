package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;

public class ChatMessageDto {
    private Long id;
    private Long appointmentId;
    private Long senderId;
    private String senderRole;
    private String senderName;

    @NotBlank(message = "Message cannot be empty")
    @Size(max = 1000, message = "Chat message must not exceed 1000 characters")
    private String message;

    private OffsetDateTime sentAt;

    public ChatMessageDto() {
    }

    public ChatMessageDto(Long id, Long appointmentId, Long senderId, String senderRole, String senderName, String message, OffsetDateTime sentAt) {
        this.id = id;
        this.appointmentId = appointmentId;
        this.senderId = senderId;
        this.senderRole = senderRole;
        this.senderName = senderName;
        this.message = message;
        this.sentAt = sentAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }
    public Long getSenderId() { return senderId; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }
    public String getSenderRole() { return senderRole; }
    public void setSenderRole(String senderRole) { this.senderRole = senderRole; }
    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public OffsetDateTime getSentAt() { return sentAt; }
    public void setSentAt(OffsetDateTime sentAt) { this.sentAt = sentAt; }
}
