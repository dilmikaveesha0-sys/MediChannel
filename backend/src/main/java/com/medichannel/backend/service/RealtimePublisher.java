package com.medichannel.backend.service;

import com.medichannel.backend.dto.ChatMessageDto;
import com.medichannel.backend.dto.NotificationResponse;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * Central publisher for STOMP WebSocket real-time events (RT-01 through RT-04).
 */
@Service
public class RealtimePublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public RealtimePublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void publishQueueUpdate(Long sessionId, Integer currentServingNumber, String status, Integer delayMinutes) {
        Object payload = Map.of(
                "sessionId", sessionId,
                "currentServingNumber", currentServingNumber != null ? currentServingNumber : 0,
                "status", status,
                "delayMinutes", delayMinutes != null ? delayMinutes : 0
        );
        messagingTemplate.convertAndSend("/topic/sessions/" + sessionId + "/queue", payload);
    }

    public void publishAvailabilityUpdate(Long sessionId, long bookedCount, long numbersLeft, int capacity, String status) {
        Object payload = Map.of(
                "sessionId", sessionId,
                "bookedCount", bookedCount,
                "numbersLeft", numbersLeft,
                "capacity", capacity,
                "status", status
        );
        messagingTemplate.convertAndSend("/topic/sessions/" + sessionId + "/availability", payload);
    }

    public void publishChatMessage(Long appointmentId, ChatMessageDto dto) {
        messagingTemplate.convertAndSend("/topic/chat/" + appointmentId, (Object) dto);
    }

    public void publishTypingIndicator(Long appointmentId, Long senderId, String senderRole, boolean typing) {
        Object payload = Map.of("senderId", senderId, "senderRole", senderRole, "typing", typing);
        messagingTemplate.convertAndSend("/topic/chat/" + appointmentId + "/typing", payload);
    }

    public void publishUserNotification(Long userId, NotificationResponse notification) {
        messagingTemplate.convertAndSendToUser(
                userId.toString(),
                "/queue/notifications",
                notification
        );
    }
}
