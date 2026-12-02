package com.medichannel.backend.service;

import com.medichannel.backend.dto.ConsultationRequest;
import com.medichannel.backend.dto.ConsultationResponse;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;

@Service
public class ConsultationService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final ConsultationRepository consultationRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;
    private final AuditLogService auditLogService;

    public ConsultationService(
            ConsultationRepository consultationRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository,
            AuditLogService auditLogService
    ) {
        this.consultationRepository = consultationRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
        this.auditLogService = auditLogService;
    }

    public ConsultationResponse getConsultationByAppointment(Long appointmentId, Long userId, String role) {
        if (!"CUSTOMER".equals(role) && !"DOCTOR".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Medical records are restricted to the patient and treating doctor");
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
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view your own consultation summary");
        }
        if ("DOCTOR".equals(role) && !doctor.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view consultations for your own patients");
        }

        Consultation consultation = consultationRepository.findByAppointmentId(appointmentId)
                .orElse(null);

        auditLogService.log(userId, "CONSULTATION_OPENED", "Opened consultation record for appointment ID " + appointmentId);

        if (consultation == null) {
            return new ConsultationResponse(
                    null, appointmentId, appointment.getBookingReference(),
                    patient.getFullName(), doctor.getDisplayName(),
                    null, null, null, null, false, null, null
            );
        }

        return toResponse(consultation, appointment, patient, doctor);
    }

    @Transactional
    public ConsultationResponse saveOrFinalizeConsultation(Long appointmentId, Long doctorUserId, ConsultationRequest request) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        Session session = sessionRepository.findById(appointment.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        Doctor doctor = doctorRepository.findByUserId(doctorUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Doctor profile not found"));

        if (!session.getDoctorId().equals(doctor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only write consultations for your own appointments");
        }
        if ("CANCELLED".equals(appointment.getStatus()) || "NO_SHOW".equals(appointment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot record consultation for a " + appointment.getStatus() + " appointment");
        }

        Patient patient = patientRepository.findById(appointment.getPatientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));

        Consultation consultation = consultationRepository.findByAppointmentId(appointmentId)
                .orElseGet(() -> {
                    Consultation c = new Consultation();
                    c.setAppointmentId(appointmentId);
                    c.setCreatedAt(OffsetDateTime.now(COLOMBO_ZONE));
                    return c;
                });

        if (consultation.isFinalized()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consultation is finalized and read-only");
        }

        consultation.setDiagnosis(request.getDiagnosis());
        consultation.setAdvice(request.getAdvice());
        consultation.setPrescription(request.getPrescription());
        consultation.setConsultationNotes(request.getConsultationNotes());

        if (request.isFinalizeConsultation()) {
            consultation.setFinalized(true);
            consultation.setEndedAt(OffsetDateTime.now(COLOMBO_ZONE));
            appointment.setStatus("COMPLETED");
            appointmentRepository.save(appointment);
        }

        Consultation saved = consultationRepository.save(consultation);
        return toResponse(saved, appointment, patient, doctor);
    }

    private ConsultationResponse toResponse(Consultation c, Appointment a, Patient p, Doctor d) {
        return new ConsultationResponse(
                c.getId(),
                c.getAppointmentId(),
                a.getBookingReference(),
                p.getFullName(),
                d.getDisplayName(),
                c.getDiagnosis(),
                c.getAdvice(),
                c.getPrescription(),
                c.getConsultationNotes(),
                c.isFinalized(),
                c.getCreatedAt(),
                c.getEndedAt()
        );
    }
}
