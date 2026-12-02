package com.medichannel.backend.service;

import com.medichannel.backend.dto.AppointmentRequest;
import com.medichannel.backend.dto.AppointmentResponse;
import com.medichannel.backend.dto.PaymentUpdateRequest;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AppointmentService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;
    private final SpecialisationRepository specialisationRepository;
    private final RoomRepository roomRepository;
    private final RealtimePublisher realtimePublisher;
    private final NotificationService notificationService;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository,
            SpecialisationRepository specialisationRepository,
            RoomRepository roomRepository,
            RealtimePublisher realtimePublisher,
            NotificationService notificationService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
        this.specialisationRepository = specialisationRepository;
        this.roomRepository = roomRepository;
        this.realtimePublisher = realtimePublisher;
        this.notificationService = notificationService;
    }

    @Transactional
    public AppointmentResponse bookForCustomer(Long customerUserId, AppointmentRequest request) {
        Patient patient = patientRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient profile not found"));
        return createAppointmentInternal(patient, request, false);
    }

    @Transactional
    public AppointmentResponse bookWalkIn(AppointmentRequest request) {
        if (request.getPatientId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient ID is required for walk-in booking");
        }
        Patient patient = patientRepository.findById(request.getPatientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
        return createAppointmentInternal(patient, request, true);
    }

    private AppointmentResponse createAppointmentInternal(Patient patient, AppointmentRequest request, boolean isWalkIn) {
        Session session = sessionRepository.findByIdForUpdate(request.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        if ("CANCELLED".equals(session.getStatus()) || "COMPLETED".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Session is not open for booking");
        }

        if (!isWalkIn) {
            LocalDateTime sessionStart = LocalDateTime.of(session.getSessionDate(), session.getStartTime());
            LocalDateTime now = LocalDateTime.now(COLOMBO_ZONE);
            long cutoffMinutes = "PHYSICAL".equals(session.getSessionType()) ? 60 : 30;
            if (!now.isBefore(sessionStart.minusMinutes(cutoffMinutes))) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Booking closes " + cutoffMinutes + " minutes before the session starts"
                );
            }
        }

        if (appointmentRepository.existsByPatientIdAndSessionIdAndStatusNot(patient.getId(), session.getId(), "CANCELLED")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You already have an active appointment in this session");
        }

        long activeBooked = appointmentRepository.countBySessionIdAndStatusNot(session.getId(), "CANCELLED");
        if (activeBooked >= session.getCapacity()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Session is fully booked");
        }

        Integer lastNumber = appointmentRepository.findLastAppointmentNumber(session.getId());
        int nextNumber = (lastNumber != null ? lastNumber : 0) + 1;
        if (nextNumber > session.getCapacity()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Session capacity reached");
        }

        int delay = session.getDelayMinutes() != null ? session.getDelayMinutes() : 0;
        LocalTime estimatedTime = session.getStartTime()
                .plusMinutes((long) (nextNumber - 1) * session.getMinutesPerPatient() + delay);

        Appointment appointment = new Appointment();
        appointment.setBookingReference(generateBookingRef(session.getSessionDate()));
        appointment.setPatientId(patient.getId());
        appointment.setSessionId(session.getId());
        appointment.setAppointmentNumber(nextNumber);
        appointment.setReasonForVisit(isWalkIn ? null : request.getReasonForVisit());
        appointment.setEstimatedTime(estimatedTime);
        appointment.setStatus("BOOKED");
        appointment.setPaymentStatus("PENDING");
        appointment.setAmount(session.getConsultationFee());
        appointment.setBookedAt(OffsetDateTime.now(COLOMBO_ZONE));

        Appointment saved = appointmentRepository.save(appointment);

        long newBookedCount = activeBooked + 1;
        long numbersLeft = Math.max(0, session.getCapacity() - newBookedCount);
        realtimePublisher.publishAvailabilityUpdate(
                session.getId(), newBookedCount, numbersLeft, session.getCapacity(), session.getStatus());

        return toResponse(saved, !isWalkIn);
    }

    public List<AppointmentResponse> getMyAppointments(Long customerUserId) {
        Patient patient = patientRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient profile not found"));
        return appointmentRepository.findByPatientIdOrderByBookedAtDesc(patient.getId())
                .stream()
                .map(a -> toResponse(a, true))
                .toList();
    }

    public List<AppointmentResponse> getSessionAppointmentsForDoctor(Long sessionId, Long doctorUserId) {
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        Doctor doctor = doctorRepository.findByUserId(doctorUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Doctor profile not found"));
        if (!session.getDoctorId().equals(doctor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view patients for your own sessions");
        }
        return appointmentRepository.findBySessionIdOrderByAppointmentNumberAsc(sessionId)
                .stream()
                .map(a -> toResponse(a, true))
                .toList();
    }

    public List<AppointmentResponse> getTodaysAppointmentsForReception() {
        LocalDate today = LocalDate.now(COLOMBO_ZONE);
        return appointmentRepository.findAppointmentsForDate(today)
                .stream()
                .map(a -> toResponse(a, false)) // Privacy rule: MANAGER never sees reasonForVisit
                .toList();
    }

    @Transactional
    public AppointmentResponse cancelMyAppointment(Long appointmentId, Long customerUserId) {
        Patient patient = patientRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient profile not found"));
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));

        if (!appointment.getPatientId().equals(patient.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only cancel your own appointments");
        }
        if ("CANCELLED".equals(appointment.getStatus()) || "COMPLETED".equals(appointment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Appointment cannot be cancelled in status " + appointment.getStatus());
        }
        if ("PAID".equals(appointment.getPaymentStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Paid appointments cannot be self-cancelled online");
        }

        Session session = sessionRepository.findById(appointment.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        LocalDateTime sessionStart = LocalDateTime.of(session.getSessionDate(), session.getStartTime());
        LocalDateTime now = LocalDateTime.now(COLOMBO_ZONE);
        if (!now.isBefore(sessionStart.minusHours(3))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Appointments can only be cancelled at least 3 hours before the session");
        }

        appointment.setStatus("CANCELLED");
        Appointment saved = appointmentRepository.save(appointment);

        long activeBooked = appointmentRepository.countBySessionIdAndStatusNot(session.getId(), "CANCELLED");
        long numbersLeft = Math.max(0, session.getCapacity() - activeBooked);
        realtimePublisher.publishAvailabilityUpdate(
                session.getId(), activeBooked, numbersLeft, session.getCapacity(), session.getStatus());

        return toResponse(saved, true);
    }

    @Transactional
    public AppointmentResponse markArrived(Long appointmentId) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        Session session = sessionRepository.findById(appointment.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        if (!"PHYSICAL".equals(session.getSessionType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only physical appointments can be marked ARRIVED at reception");
        }
        if (!"BOOKED".equals(appointment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only BOOKED appointments can be marked ARRIVED");
        }

        appointment.setStatus("ARRIVED");
        return toResponse(appointmentRepository.save(appointment), false);
    }

    @Transactional
    public AppointmentResponse updatePayment(Long appointmentId, PaymentUpdateRequest request) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));

        if ("CANCELLED".equals(appointment.getStatus()) && "PAID".equals(request.getPaymentStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot mark a cancelled appointment as PAID");
        }
        if ("PAID".equals(request.getPaymentStatus())
                && (request.getPaymentMethod() == null || request.getPaymentMethod().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment method (CASH or CARD) is required when marking PAID");
        }

        appointment.setPaymentStatus(request.getPaymentStatus());
        appointment.setPaymentMethod(request.getPaymentMethod());
        return toResponse(appointmentRepository.save(appointment), false);
    }

    @Transactional
    public AppointmentResponse updateAppointmentStatusByDoctor(Long appointmentId, Long doctorUserId, String newStatus) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        Session session = sessionRepository.findById(appointment.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        Doctor doctor = doctorRepository.findByUserId(doctorUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Doctor profile not found"));

        if (!session.getDoctorId().equals(doctor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update appointments in your own sessions");
        }

        String current = appointment.getStatus();
        if ("CANCELLED".equals(current) || "COMPLETED".equals(current) || "NO_SHOW".equals(current)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Appointment is already finalized in status " + current);
        }

        if ("IN_CONSULTATION".equals(newStatus)) {
            if (!"BOOKED".equals(current) && !"ARRIVED".equals(current)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot start consultation from status " + current);
            }
            appointment.setStatus("IN_CONSULTATION");
            session.setCurrentServingNumber(appointment.getAppointmentNumber());
            sessionRepository.save(session);
            patientRepository.findById(appointment.getPatientId()).ifPresent(p -> {
                String type = "ONLINE".equals(session.getSessionType()) ? "CONSULTATION_STARTED" : "CALLED";
                notificationService.sendNotification(
                        p.getUserId(),
                        type,
                        "ONLINE".equals(session.getSessionType())
                                ? "Your online consultation has started! Please enter the consultation room."
                                : "You are being called for appointment #" + appointment.getAppointmentNumber() + "."
                );
            });
            realtimePublisher.publishQueueUpdate(session.getId(), session.getCurrentServingNumber(), session.getStatus(), session.getDelayMinutes());
        } else if ("COMPLETED".equals(newStatus) || "NO_SHOW".equals(newStatus)) {
            appointment.setStatus(newStatus);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid doctor status transition: " + newStatus);
        }

        return toResponse(appointmentRepository.save(appointment), true);
    }

    private String generateBookingRef(LocalDate date) {
        String datePart = date.format(DateTimeFormatter.BASIC_ISO_DATE);
        String randPart = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "MC-" + datePart + "-" + randPart;
    }

    private AppointmentResponse toResponse(Appointment a, boolean includeMedicalReason) {
        Session session = sessionRepository.findById(a.getSessionId()).orElse(null);
        Doctor doctor = session != null ? doctorRepository.findById(session.getDoctorId()).orElse(null) : null;
        Patient patient = patientRepository.findById(a.getPatientId()).orElse(null);
        String specName = doctor != null
                ? specialisationRepository.findById(doctor.getSpecialisationId()).map(Specialisation::getName).orElse("General")
                : "General";
        String roomNumber = (session != null && session.getRoomId() != null)
                ? roomRepository.findById(session.getRoomId()).map(Room::getRoomNumber).orElse(null)
                : null;

        Integer currentServing = session != null && session.getCurrentServingNumber() != null ? session.getCurrentServingNumber() : 0;
        int ahead = Math.max(0, a.getAppointmentNumber() - currentServing - 1);

        return new AppointmentResponse(
                a.getId(),
                a.getBookingReference(),
                a.getPatientId(),
                patient != null ? patient.getFullName() : "Patient",
                a.getSessionId(),
                doctor != null ? doctor.getId() : null,
                doctor != null ? doctor.getDisplayName() : "Doctor",
                specName,
                session != null ? session.getSessionDate() : null,
                session != null ? session.getStartTime() : null,
                session != null ? session.getSessionType() : null,
                roomNumber,
                session != null ? session.getStatus() : null,
                currentServing,
                a.getAppointmentNumber(),
                ahead,
                a.getEstimatedTime(),
                includeMedicalReason ? a.getReasonForVisit() : null,
                a.getStatus(),
                a.getPaymentStatus(),
                a.getPaymentMethod(),
                a.getAmount(),
                a.getBookedAt()
        );
    }
}
