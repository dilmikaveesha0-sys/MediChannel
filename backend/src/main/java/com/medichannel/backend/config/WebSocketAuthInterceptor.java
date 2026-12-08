package com.medichannel.backend.config;

import com.medichannel.backend.entity.Appointment;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Patient;
import com.medichannel.backend.entity.Session;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.AppointmentRepository;
import com.medichannel.backend.repository.ConsultationRepository;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.PatientRepository;
import com.medichannel.backend.repository.SessionRepository;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.service.JwtService;
import com.medichannel.backend.service.TokenBlacklistService;
import io.jsonwebtoken.JwtException;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Authenticates STOMP WebSocket connections and enforces strict destination permissions.
 */
@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final Pattern CHAT_DEST_PATTERN =
            Pattern.compile("^/(?:topic|app)/chat/(\\d+)(?:/typing)?$");
    private static final Pattern SESSION_DEST_PATTERN =
            Pattern.compile("^/topic/sessions/\\d+/(?:availability|queue)$");

    private final JwtService jwtService;
    private final TokenBlacklistService tokenBlacklistService;
    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;
    private final ConsultationRepository consultationRepository;

    public WebSocketAuthInterceptor(
            JwtService jwtService,
            TokenBlacklistService tokenBlacklistService,
            UserRepository userRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository,
            ConsultationRepository consultationRepository
    ) {
        this.jwtService = jwtService;
        this.tokenBlacklistService = tokenBlacklistService;
        this.userRepository = userRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
        this.consultationRepository = consultationRepository;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            if (authHeader != null && !authHeader.isBlank()) {
                if (!authHeader.startsWith("Bearer ")) {
                    throw new AccessDeniedException("Invalid WebSocket authorization header");
                }
                String token = authHeader.substring(7);
                try {
                    if (tokenBlacklistService.isTokenBlacklisted(token)) {
                        throw new AccessDeniedException("Revoked token");
                    }
                    Long userId = jwtService.extractUserId(token);
                    User user = userRepository.findById(userId).orElse(null);
                    if (user == null || !"ACTIVE".equals(user.getStatus())) {
                        throw new AccessDeniedException("Account is not active");
                    }
                    var auth = new UsernamePasswordAuthenticationToken(
                            user.getId().toString(),
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole()))
                    );
                    accessor.setUser(auth);
                } catch (JwtException | IllegalArgumentException ex) {
                    throw new AccessDeniedException("Invalid or expired WebSocket token");
                }
            }
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())
                || StompCommand.SEND.equals(accessor.getCommand())) {
            String destination = accessor.getDestination();
            if (destination == null || destination.contains("..")) {
                throw new AccessDeniedException("Invalid STOMP destination");
            }

            if (destination.startsWith("/topic/chat/") || destination.startsWith("/app/chat/")) {
                Matcher matcher = CHAT_DEST_PATTERN.matcher(destination);
                if (!matcher.matches()) {
                    throw new AccessDeniedException("Invalid chat destination");
                }
                Principal user = accessor.getUser();
                if (user == null) {
                    throw new AccessDeniedException("Authentication required for consultation chat");
                }
                Long userId = Long.valueOf(user.getName());
                Long appointmentId = Long.valueOf(matcher.group(1));
                if (!isAppointmentParticipant(appointmentId, userId)) {
                    throw new AccessDeniedException("Only the patient and treating doctor can access this chat");
                }
                if (StompCommand.SEND.equals(accessor.getCommand()) && !isChatWritable(appointmentId)) {
                    throw new AccessDeniedException("Consultation room is not active or has been finalized");
                }
            } else if (destination.startsWith("/user/")) {
                if (accessor.getUser() == null) {
                    throw new AccessDeniedException("Authentication required for user notifications");
                }
                if (!"/user/queue/notifications".equals(destination)) {
                    throw new AccessDeniedException("Unauthorized user destination");
                }
            } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
                if (!SESSION_DEST_PATTERN.matcher(destination).matches()) {
                    throw new AccessDeniedException("Unauthorized topic subscription");
                }
            } else {
                throw new AccessDeniedException("Unauthorized STOMP message destination");
            }
        }

        return message;
    }

    private boolean isAppointmentParticipant(Long appointmentId, Long userId) {
        Appointment appointment = appointmentRepository.findById(appointmentId).orElse(null);
        if (appointment == null) {
            return false;
        }
        Patient patient = patientRepository.findById(appointment.getPatientId()).orElse(null);
        if (patient != null && patient.getUserId().equals(userId)) {
            return true;
        }
        Session session = sessionRepository.findById(appointment.getSessionId()).orElse(null);
        if (session == null) {
            return false;
        }
        Doctor doctor = doctorRepository.findById(session.getDoctorId()).orElse(null);
        return doctor != null && doctor.getUserId().equals(userId);
    }

    private boolean isChatWritable(Long appointmentId) {
        Appointment appointment = appointmentRepository.findById(appointmentId).orElse(null);
        if (appointment == null || !"IN_CONSULTATION".equals(appointment.getStatus())) {
            return false;
        }
        return !consultationRepository.findByAppointmentId(appointmentId)
                .map(c -> c.isFinalized())
                .orElse(false);
    }
}
