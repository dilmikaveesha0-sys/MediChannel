package com.medichannel.backend.service;

import com.medichannel.backend.dto.SessionRequest;
import com.medichannel.backend.dto.SessionResponse;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;
import com.medichannel.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class SessionService {

    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;
    private final SpecialisationRepository specialisationRepository;
    private final RoomRepository roomRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final NotificationService notificationService;
    private final RealtimePublisher realtimePublisher;
    private final AuditLogService auditLogService;

    public SessionService(
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository,
            SpecialisationRepository specialisationRepository,
            RoomRepository roomRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            NotificationService notificationService,
            RealtimePublisher realtimePublisher,
            AuditLogService auditLogService
    ) {
        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
        this.specialisationRepository = specialisationRepository;
        this.roomRepository = roomRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.notificationService = notificationService;
        this.realtimePublisher = realtimePublisher;
        this.auditLogService = auditLogService;
    }

    public List<SessionResponse> searchSessions(String doctorName, Long specialisationId, LocalDate date, String sessionType) {
        Map<Long, Doctor> doctors = doctorRepository.findAll().stream()
                .collect(Collectors.toMap(Doctor::getId, d -> d));
        Map<Long, String> specs = specialisationRepository.findAll().stream()
                .collect(Collectors.toMap(Specialisation::getId, Specialisation::getName));
        Map<Long, Room> rooms = roomRepository.findAll().stream()
                .collect(Collectors.toMap(Room::getId, r -> r));

        return sessionRepository.findAll().stream()
                .filter(s -> date == null || s.getSessionDate().equals(date))
                .filter(s -> sessionType == null || sessionType.isBlank() || s.getSessionType().equalsIgnoreCase(sessionType))
                .filter(s -> {
                    Doctor d = doctors.get(s.getDoctorId());
                    if (d == null) return false;
                    if (specialisationId != null && !d.getSpecialisationId().equals(specialisationId)) return false;
                    if (doctorName != null && !doctorName.isBlank()
                            && !d.getDisplayName().toLowerCase().contains(doctorName.trim().toLowerCase())) {
                        return false;
                    }
                    return true;
                })
                .map(s -> toResponse(s, doctors.get(s.getDoctorId()), specs, rooms))
                .toList();
    }

    public SessionResponse getSessionById(Long id) {
        Session session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        Doctor doctor = doctorRepository.findById(session.getDoctorId()).orElse(null);
        Map<Long, String> specs = specialisationRepository.findAll().stream()
                .collect(Collectors.toMap(Specialisation::getId, Specialisation::getName));
        Map<Long, Room> rooms = roomRepository.findAll().stream()
                .collect(Collectors.toMap(Room::getId, r -> r));
        return toResponse(session, doctor, specs, rooms);
    }

    public List<SessionResponse> getDoctorSessions(Long doctorUserId) {
        Doctor doctor = doctorRepository.findByUserId(doctorUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor profile not found"));
        Map<Long, String> specs = specialisationRepository.findAll().stream()
                .collect(Collectors.toMap(Specialisation::getId, Specialisation::getName));
        Map<Long, Room> rooms = roomRepository.findAll().stream()
                .collect(Collectors.toMap(Room::getId, r -> r));

        return sessionRepository.findByDoctorIdOrderBySessionDateAscStartTimeAsc(doctor.getId())
                .stream()
                .map(s -> toResponse(s, doctor, specs, rooms))
                .toList();
    }

    @Transactional
    public SessionResponse createSession(SessionRequest request) {
        validateSessionRules(request, null);

        Session session = new Session();
        applyRequest(session, request);
        session.setStatus("SCHEDULED");
        session.setDelayMinutes(0);
        session.setCurrentServingNumber(0);

        Session saved = sessionRepository.save(session);
        return getSessionById(saved.getId());
    }

    @Transactional
    public SessionResponse updateSession(Long id, SessionRequest request) {
        Session session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        if ("COMPLETED".equals(session.getStatus()) || "CANCELLED".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot edit a completed or cancelled session");
        }
        validateSessionRules(request, id);
        applyRequest(session, request);
        Session saved = sessionRepository.save(session);
        return getSessionById(saved.getId());
    }

    @Transactional
    public SessionResponse delaySession(Long sessionId, int delayMinutes) {
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        if ("COMPLETED".equals(session.getStatus()) || "CANCELLED".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot delay a completed or cancelled session");
        }

        session.setDelayMinutes(delayMinutes);
        sessionRepository.save(session);

        List<Appointment> appointments = appointmentRepository.findBySessionIdOrderByAppointmentNumberAsc(sessionId);
        for (Appointment appt : appointments) {
            if (!"CANCELLED".equals(appt.getStatus()) && !"COMPLETED".equals(appt.getStatus()) && !"NO_SHOW".equals(appt.getStatus())) {
                LocalTime newEst = session.getStartTime()
                        .plusMinutes((long) (appt.getAppointmentNumber() - 1) * session.getMinutesPerPatient() + delayMinutes);
                appt.setEstimatedTime(newEst);
                appointmentRepository.save(appt);

                patientRepository.findById(appt.getPatientId()).ifPresent(p ->
                        notificationService.sendNotification(
                                p.getUserId(),
                                "DELAYED",
                                "Session on " + session.getSessionDate() + " is delayed by " + delayMinutes
                                        + " minutes. Your new estimated time is " + newEst + "."
                        )
                );
            }
        }

        realtimePublisher.publishQueueUpdate(sessionId, session.getCurrentServingNumber(), session.getStatus(), delayMinutes);
        return getSessionById(sessionId);
    }

    @Transactional
    public SessionResponse cancelSession(Long sessionId) {
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        if ("COMPLETED".equals(session.getStatus()) || "CANCELLED".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Session is already " + session.getStatus());
        }

        session.setStatus("CANCELLED");
        sessionRepository.save(session);

        List<Appointment> appointments = appointmentRepository.findBySessionIdOrderByAppointmentNumberAsc(sessionId);
        for (Appointment appt : appointments) {
            if (!"CANCELLED".equals(appt.getStatus())) {
                appt.setStatus("CANCELLED");
                appointmentRepository.save(appt);

                patientRepository.findById(appt.getPatientId()).ifPresent(p ->
                        notificationService.sendNotification(
                                p.getUserId(),
                                "CANCELLED",
                                "Your appointment (" + appt.getBookingReference() + ") on "
                                        + session.getSessionDate() + " has been cancelled because the session was cancelled."
                        )
                );
            }
        }

        auditLogService.log(SecurityUtils.getCurrentUserId(), "SESSION_CANCELLED", "Cancelled session ID " + sessionId);
        realtimePublisher.publishQueueUpdate(sessionId, session.getCurrentServingNumber(), "CANCELLED", session.getDelayMinutes());
        realtimePublisher.publishAvailabilityUpdate(sessionId, 0, 0, session.getCapacity(), "CANCELLED");

        return getSessionById(sessionId);
    }

    @Transactional
    public SessionResponse startSession(Long sessionId, Long doctorUserId) {
        Session session = verifyDoctorOwnsSession(sessionId, doctorUserId);
        if ("CANCELLED".equals(session.getStatus()) || "COMPLETED".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot start a " + session.getStatus() + " session");
        }
        session.setStatus("IN_PROGRESS");
        sessionRepository.save(session);
        realtimePublisher.publishQueueUpdate(sessionId, session.getCurrentServingNumber(), "IN_PROGRESS", session.getDelayMinutes());
        return getSessionById(sessionId);
    }

    @Transactional
    public SessionResponse endSession(Long sessionId, Long doctorUserId) {
        Session session = verifyDoctorOwnsSession(sessionId, doctorUserId);
        if ("CANCELLED".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Session is cancelled");
        }
        session.setStatus("COMPLETED");
        sessionRepository.save(session);
        realtimePublisher.publishQueueUpdate(sessionId, session.getCurrentServingNumber(), "COMPLETED", session.getDelayMinutes());
        return getSessionById(sessionId);
    }

    @Transactional
    public SessionResponse callNextPatient(Long sessionId, Long doctorUserId) {
        Session session = verifyDoctorOwnsSession(sessionId, doctorUserId);
        if (!"IN_PROGRESS".equals(session.getStatus())) {
            session.setStatus("IN_PROGRESS");
        }

        List<String> eligibleStatuses = "PHYSICAL".equals(session.getSessionType())
                ? List.of("ARRIVED", "BOOKED")
                : List.of("BOOKED");

        List<Appointment> waiting = appointmentRepository
                .findBySessionIdAndStatusInOrderByAppointmentNumberAsc(sessionId, eligibleStatuses);

        Appointment next = waiting.stream()
                .filter(a -> a.getAppointmentNumber() > (session.getCurrentServingNumber() != null ? session.getCurrentServingNumber() : 0))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No waiting patients in queue"));

        next.setStatus("IN_CONSULTATION");
        appointmentRepository.save(next);

        session.setCurrentServingNumber(next.getAppointmentNumber());
        sessionRepository.save(session);

        // Notify called patient (RT-04)
        patientRepository.findById(next.getPatientId()).ifPresent(p -> {
            String type = "ONLINE".equals(session.getSessionType()) ? "CONSULTATION_STARTED" : "CALLED";
            String msg = "ONLINE".equals(session.getSessionType())
                    ? "Your online consultation (#" + next.getAppointmentNumber() + ") has started. You can join the chat room now."
                    : "You are now being called! Appointment #" + next.getAppointmentNumber() + ".";
            notificationService.sendNotification(p.getUserId(), type, msg);
        });

        // Notify patient who is 3 numbers away (RT-04)
        int threeAwayNum = next.getAppointmentNumber() + 3;
        waiting.stream()
                .filter(a -> a.getAppointmentNumber() == threeAwayNum)
                .findFirst()
                .ifPresent(awayAppt -> patientRepository.findById(awayAppt.getPatientId()).ifPresent(p ->
                        notificationService.sendNotification(
                                p.getUserId(),
                                "THREE_AWAY",
                                "You are 3 numbers away! Now serving #" + next.getAppointmentNumber()
                                        + ". Your number is #" + awayAppt.getAppointmentNumber() + "."
                        )
                ));

        realtimePublisher.publishQueueUpdate(sessionId, session.getCurrentServingNumber(), session.getStatus(), session.getDelayMinutes());
        return getSessionById(sessionId);
    }

    private Session verifyDoctorOwnsSession(Long sessionId, Long doctorUserId) {
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        Doctor doctor = doctorRepository.findByUserId(doctorUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Doctor profile not found"));
        if (!session.getDoctorId().equals(doctor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage your own sessions");
        }
        return session;
    }

    private void validateSessionRules(SessionRequest request, Long excludeId) {
        if (!doctorRepository.existsById(request.getDoctorId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found");
        }
        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        if ("PHYSICAL".equals(request.getSessionType())) {
            if (request.getRoomId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Physical sessions require a room");
            }
            Room room = roomRepository.findById(request.getRoomId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
            if (!Boolean.TRUE.equals(room.getIsActive())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected room is inactive");
            }
            if (sessionRepository.existsRoomOverlap(
                    request.getRoomId(), request.getSessionDate(), request.getStartTime(), request.getEndTime(), excludeId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Room is already booked for an overlapping session");
            }
        } else {
            request.setRoomId(null);
        }

        if (sessionRepository.existsDoctorOverlap(
                request.getDoctorId(), request.getSessionDate(), request.getStartTime(), request.getEndTime(), excludeId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Doctor already has an overlapping session");
        }
    }

    private void applyRequest(Session session, SessionRequest request) {
        session.setDoctorId(request.getDoctorId());
        session.setRoomId("PHYSICAL".equals(request.getSessionType()) ? request.getRoomId() : null);
        session.setSessionDate(request.getSessionDate());
        session.setStartTime(request.getStartTime());
        session.setEndTime(request.getEndTime());
        session.setSessionType(request.getSessionType());
        session.setCapacity(request.getCapacity());
        session.setMinutesPerPatient(request.getMinutesPerPatient());
        session.setConsultationFee(request.getConsultationFee());
    }

    private SessionResponse toResponse(Session s, Doctor doctor, Map<Long, String> specs, Map<Long, Room> rooms) {
        long bookedCount = appointmentRepository.countBySessionIdAndStatusNot(s.getId(), "CANCELLED");
        long numbersLeft = Math.max(0, s.getCapacity() - bookedCount);
        Room room = s.getRoomId() != null ? rooms.get(s.getRoomId()) : null;
        return new SessionResponse(
                s.getId(),
                s.getDoctorId(),
                doctor != null ? doctor.getDisplayName() : "Doctor",
                doctor != null ? doctor.getSpecialisationId() : null,
                doctor != null ? specs.getOrDefault(doctor.getSpecialisationId(), "General") : "General",
                s.getRoomId(),
                room != null ? room.getRoomNumber() : null,
                room != null ? room.getRoomName() : null,
                s.getSessionDate(),
                s.getStartTime(),
                s.getEndTime(),
                s.getSessionType(),
                s.getCapacity(),
                s.getMinutesPerPatient(),
                s.getDelayMinutes(),
                s.getCurrentServingNumber(),
                bookedCount,
                numbersLeft,
                s.getConsultationFee(),
                s.getStatus()
        );
    }
}
