package com.medichannel.backend.service;

import com.medichannel.backend.dto.ChatMessageDto;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class ChatService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final ChatMessageRepository chatMessageRepository;
    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final ConsultationRepository consultationRepository;
    private final RealtimePublisher realtimePublisher;

    public ChatService(
            ChatMessageRepository chatMessageRepository,
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            ConsultationRepository consultationRepository,
            RealtimePublisher realtimePublisher
    ) {
        this.chatMessageRepository = chatMessageRepository;
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.consultationRepository = consultationRepository;
        this.realtimePublisher = realtimePublisher;
    }

    public List<ChatMessageDto> getMessages(Long appointmentId, Long userId, String role) {
        ParticipantContext ctx = verifyParticipant(appointmentId, userId, role);

        return chatMessageRepository.findByAppointmentIdOrderBySentAtAsc(appointmentId)
                .stream()
                .map(m -> new ChatMessageDto(
                        m.getId(),
                        m.getAppointmentId(),
                        m.getSenderId(),
                        m.getSenderId().equals(ctx.patient.getUserId()) ? "CUSTOMER" : "DOCTOR",
                        m.getSenderId().equals(ctx.patient.getUserId()) ? ctx.patient.getFullName() : ctx.doctor.getDisplayName(),
                        m.getMessage(),
                        m.getSentAt()
                ))
                .toList();
    }

    @Transactional
    public ChatMessageDto sendMessage(Long appointmentId, Long userId, String role, String content) {
        if (content == null || content.isBlank() || content.length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chat message must be between 1 and 1000 characters");
        }

        ParticipantContext ctx = verifyParticipant(appointmentId, userId, role);

        if (!"ONLINE".equals(ctx.session.getSessionType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chat is only available for ONLINE consultations");
        }
        if (!"IN_CONSULTATION".equals(ctx.appointment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Consultation room is not active (must be IN_CONSULTATION)");
        }
        boolean finalized = consultationRepository.findByAppointmentId(appointmentId)
                .map(Consultation::isFinalized)
                .orElse(false);
        if (finalized) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Consultation has ended; chat is now read-only");
        }

        ChatMessage msg = new ChatMessage();
        msg.setAppointmentId(appointmentId);
        msg.setSenderId(userId);
        msg.setMessage(content.trim());
        msg.setSentAt(OffsetDateTime.now(COLOMBO_ZONE));

        ChatMessage saved = chatMessageRepository.save(msg);

        ChatMessageDto dto = new ChatMessageDto(
                saved.getId(),
                saved.getAppointmentId(),
                saved.getSenderId(),
                role,
                "CUSTOMER".equals(role) ? ctx.patient.getFullName() : ctx.doctor.getDisplayName(),
                saved.getMessage(),
                saved.getSentAt()
        );

        realtimePublisher.publishChatMessage(appointmentId, dto);
        return dto;
    }

    private ParticipantContext verifyParticipant(Long appointmentId, Long userId, String role) {
        if (!"CUSTOMER".equals(role) && !"DOCTOR".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the patient and treating doctor can access chat");
        }
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        Session session = sessionRepository.findById(appointment.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        Patient patient = patientRepository.findById(appointment.getPatientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
        Doctor doctor = doctorRepository.findById(session.getDoctorId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));

        if ("CUSTOMER".equals(role) && !patient.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a participant in this consultation");
        }
        if ("DOCTOR".equals(role) && !doctor.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not the treating doctor for this consultation");
        }

        return new ParticipantContext(appointment, session, patient, doctor);
    }

    private record ParticipantContext(Appointment appointment, Session session, Patient patient, Doctor doctor) {
    }
}
