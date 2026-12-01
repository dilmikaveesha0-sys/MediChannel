
package com.medichannel.backend.service;

import com.medichannel.backend.dto.AppointmentRequest;
import com.medichannel.backend.dto.AppointmentResponse;
import com.medichannel.backend.entity.Appointment;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Patient;
import com.medichannel.backend.entity.Session;
import com.medichannel.backend.repository.AppointmentRepository;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.PatientRepository;
import com.medichannel.backend.repository.SessionRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class AppointmentService {

    private static final ZoneId SRI_LANKA =
            ZoneId.of("Asia/Colombo");

    private static final List<String> CAPACITY_STATUSES =
            List.of(
                    "BOOKED",
                    "CONFIRMED",
                    "ARRIVED",
                    "IN_CONSULTATION",
                    "COMPLETED",
                    "NO_SHOW"
            );

    private static final List<String> ACTIVE_STATUSES =
            List.of(
                    "BOOKED",
                    "CONFIRMED",
                    "ARRIVED",
                    "IN_CONSULTATION"
            );

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository) {

        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
    }

    public List<AppointmentResponse> getAppointmentsForPatient(Long userId) {

        Patient patient = patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        return appointmentRepository.findByPatientId(patient.getId())
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse createAppointment(
            AppointmentRequest request,
            Long userId) {

        Patient patient = patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        Session session = sessionRepository.findByIdForUpdate(
                        request.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Session not found"
                ));

        if (!"SCHEDULED".equalsIgnoreCase(session.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Session is not available"
            );
        }

        LocalDateTime sessionStart = LocalDateTime.of(
                session.getSessionDate(),
                session.getStartTime()
        );

        LocalDateTime now = LocalDateTime.now(SRI_LANKA);

        int cutoffMinutes;

        if ("IN_PERSON".equalsIgnoreCase(session.getSessionType())) {
            cutoffMinutes = 60;
        } else if ("ONLINE".equalsIgnoreCase(session.getSessionType())) {
            cutoffMinutes = 30;
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid session type"
            );
        }

        if (!now.isBefore(sessionStart.minusMinutes(cutoffMinutes))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking deadline has passed"
            );
        }

        long bookedCount =
                appointmentRepository.countBySessionIdAndStatusIn(
                        session.getId(),
                        CAPACITY_STATUSES
                );

        if (bookedCount >= session.getCapacity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Session is fully booked"
            );
        }

        boolean alreadyBooked =
                appointmentRepository.existsByPatientIdAndSessionIdAndStatusIn(
                        patient.getId(),
                        session.getId(),
                        ACTIVE_STATUSES
                );

        if (alreadyBooked) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Patient already has an active appointment for this session"
            );
        }

        Integer lastNumber =
                appointmentRepository.findLastAppointmentNumber(
                        session.getId()
                );

        Appointment appointment = new Appointment();

        appointment.setPatientId(patient.getId());
        appointment.setSessionId(session.getId());
        appointment.setAppointmentNumber(lastNumber + 1);
        appointment.setStatus("BOOKED");
        appointment.setPaymentStatus("PENDING");
        appointment.setAmount(session.getConsultationFee());
        appointment.setBookedAt(OffsetDateTime.now(SRI_LANKA));

        Appointment saved = appointmentRepository.save(appointment);

        return convertToResponse(saved);
    }

    @Transactional
    public AppointmentResponse cancelAppointment(
            Long appointmentId,
            Long userId) {

        Patient patient = patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));

        // Lock the appointment before checking and updating it
        Appointment appointment =
                appointmentRepository.findByIdForUpdate(appointmentId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        ));

        // Make sure this appointment belongs to the logged-in patient
        if (!patient.getId().equals(appointment.getPatientId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Appointment not found"
            );
        }

        if (!"PENDING".equalsIgnoreCase(appointment.getPaymentStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only unpaid appointments can be cancelled"
            );
        }

        if (!"BOOKED".equalsIgnoreCase(appointment.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This appointment cannot be cancelled"
            );
        }

        Session session = sessionRepository.findById(
                        appointment.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Session not found"
                ));

        LocalDateTime sessionStart = LocalDateTime.of(
                session.getSessionDate(),
                session.getStartTime()
        );

        LocalDateTime cancellationDeadline =
                sessionStart.minusHours(3);

        LocalDateTime now = LocalDateTime.now(SRI_LANKA);

        if (!now.isBefore(cancellationDeadline)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cancellation is allowed only at least 3 hours before the session"
            );
        }

        appointment.setStatus("CANCELLED");

        Appointment updated = appointmentRepository.save(appointment);

        return convertToResponse(updated);
    }

    // Doctor marks a physical appointment as ARRIVED
    @Transactional
    public AppointmentResponse markArrived(
            Long appointmentId,
            Long userId) {

        Appointment appointment =
                getDoctorAppointmentForUpdate(appointmentId, userId);

        Session session = getSession(appointment.getSessionId());

        if (!"IN_PERSON".equalsIgnoreCase(session.getSessionType())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "ARRIVED status is only for physical appointments"
            );
        }

        if (!"BOOKED".equalsIgnoreCase(appointment.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only booked appointments can be marked as arrived"
            );
        }

        appointment.setStatus("ARRIVED");

        return convertToResponse(
                appointmentRepository.save(appointment)
        );
    }

    // Doctor starts a consultation
    @Transactional
    public AppointmentResponse startConsultation(
            Long appointmentId,
            Long userId) {

        Appointment appointment =
                getDoctorAppointmentForUpdate(appointmentId, userId);

        Session session = getSession(appointment.getSessionId());

        String currentStatus = appointment.getStatus();
        String sessionType = session.getSessionType();

        if ("IN_PERSON".equalsIgnoreCase(sessionType)) {

            if (!"ARRIVED".equalsIgnoreCase(currentStatus)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Physical appointment must be marked ARRIVED first"
                );
            }

        } else if ("ONLINE".equalsIgnoreCase(sessionType)) {

            if (!"BOOKED".equalsIgnoreCase(currentStatus)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Online appointment must be BOOKED before consultation"
                );
            }

        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid session type"
            );
        }

        appointment.setStatus("IN_CONSULTATION");

        return convertToResponse(
                appointmentRepository.save(appointment)
        );
    }

    // Doctor completes the consultation
    @Transactional
    public AppointmentResponse completeConsultation(
            Long appointmentId,
            Long userId) {

        Appointment appointment =
                getDoctorAppointmentForUpdate(appointmentId, userId);

        if (!"IN_CONSULTATION".equalsIgnoreCase(appointment.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only ongoing consultations can be completed"
            );
        }

        appointment.setStatus("COMPLETED");

        return convertToResponse(
                appointmentRepository.save(appointment)
        );
    }

    // Checks whether the appointment belongs to this doctor
    private Appointment getDoctorAppointmentForUpdate(
            Long appointmentId,
            Long userId) {

        Doctor doctor = doctorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"
                ));

        Appointment appointment =
                appointmentRepository.findByIdForUpdate(appointmentId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Appointment not found"
                        ));

        Session session = getSession(appointment.getSessionId());

        if (!doctor.getId().equals(session.getDoctorId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to update this appointment"
            );
        }

        return appointment;
    }

    private Session getSession(Long sessionId) {

        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Session not found"
                ));
    }

    private AppointmentResponse convertToResponse(
            Appointment appointment) {

        Session session = getSession(appointment.getSessionId());

        int patientDuration = session.getPatientDurationMinutes();
        int sessionDelay = session.getSessionDelay();

        long minutesToAdd =
                (long) (appointment.getAppointmentNumber() - 1)
                        * patientDuration
                        + sessionDelay;

        LocalDateTime sessionStart = LocalDateTime.of(
                session.getSessionDate(),
                session.getStartTime()
        );

        OffsetDateTime estimatedAppointmentTime =
                sessionStart.plusMinutes(minutesToAdd)
                        .atZone(SRI_LANKA)
                        .toOffsetDateTime();

        return new AppointmentResponse(
                appointment.getId(),
                appointment.getPatientId(),
                appointment.getSessionId(),
                appointment.getAppointmentNumber(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                appointment.getAmount(),
                appointment.getBookedAt(),
                estimatedAppointmentTime
        );
    }
}
