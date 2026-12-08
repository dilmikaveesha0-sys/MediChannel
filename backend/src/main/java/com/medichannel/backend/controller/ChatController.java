package com.medichannel.backend.controller;

import com.medichannel.backend.dto.ChatMessageDto;
import com.medichannel.backend.security.SecurityUtils;
import com.medichannel.backend.service.ChatService;
import com.medichannel.backend.service.RealtimePublisher;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
public class ChatController {

    private final ChatService chatService;
    private final RealtimePublisher realtimePublisher;

    public ChatController(ChatService chatService, RealtimePublisher realtimePublisher) {
        this.chatService = chatService;
        this.realtimePublisher = realtimePublisher;
    }

    @GetMapping("/api/chat/{appointmentId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'DOCTOR')")
    public List<ChatMessageDto> getChatHistory(@PathVariable Long appointmentId) {
        return chatService.getMessages(appointmentId, SecurityUtils.getCurrentUserId(), SecurityUtils.getCurrentRole());
    }

    @PostMapping("/api/chat/{appointmentId}")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('CUSTOMER', 'DOCTOR')")
    public ChatMessageDto sendChatMessage(
            @PathVariable Long appointmentId,
            @Valid @RequestBody ChatMessageDto payload
    ) {
        return chatService.sendMessage(
                appointmentId,
                SecurityUtils.getCurrentUserId(),
                SecurityUtils.getCurrentRole(),
                payload.getMessage()
        );
    }

    @MessageMapping("/chat/{appointmentId}")
    public void handleStompChat(
            @DestinationVariable Long appointmentId,
            @Payload ChatMessageDto payload,
            Principal principal
    ) {
        if (principal == null) return;
        Long userId = Long.valueOf(principal.getName());
        String role = extractRole(principal);
        chatService.sendMessage(appointmentId, userId, role, payload.getMessage());
    }

    @MessageMapping("/chat/{appointmentId}/typing")
    public void handleTyping(
            @DestinationVariable Long appointmentId,
            @Payload Map<String, Object> payload,
            Principal principal
    ) {
        if (principal == null) return;
        Long userId = Long.valueOf(principal.getName());
        String role = extractRole(principal);
        boolean typing = Boolean.TRUE.equals(payload.get("typing"));
        realtimePublisher.publishTypingIndicator(appointmentId, userId, role, typing);
    }

    private String extractRole(Principal principal) {
        if (principal instanceof Authentication auth) {
            return auth.getAuthorities().stream()
                    .map(a -> a.getAuthority().replace("ROLE_", ""))
                    .findFirst()
                    .orElse("CUSTOMER");
        }
        return "CUSTOMER";
    }
}
