
package com.medichannel.backend.service;

import com.medichannel.backend.dto.AppointmentRequest;
import com.medichannel.backend.dto.AppointmentResponse;
import com.medichannel.backend.entity.Appointment;
import com.medichannel.backend.entity.Session;
import com.medichannel.backend.repository.AppointmentRepository;
import com.medichannel.backend.repository.PatientRepository;
import com.medichannel.backend.repository.SessionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.List;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final SessionRepository sessionRepository;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            SessionRepository sessionRepository) {

        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.sessionRepository = sessionRepository;
    }

    public List<AppointmentResponse> getAllAppointments() {
        return appointmentRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse createAppointment(AppointmentRequest request) {

        if (!patientRepository.existsById(request.getPatientId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Patient not found");
        }

        Session session = sessionRepository.findByIdForUpdate(request.getSessionId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Session not found"));

        if (!"SCHEDULED".equalsIgnoreCase(session.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Session is not available");
        }

        long bookedCount =
                appointmentRepository.countBySessionId(session.getId());

        if (bookedCount >= session.getCapacity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Session is fully booked");
        }

        Integer lastNumber =
                appointmentRepository.findLastAppointmentNumber(session.getId());

        Appointment appointment = new Appointment();

        appointment.setPatientId(request.getPatientId());
        appointment.setSessionId(session.getId());
        appointment.setAppointmentNumber(lastNumber + 1);
        appointment.setStatus("BOOKED");
        appointment.setPaymentStatus("PENDING");
        appointment.setAmount(session.getConsultationFee());
        appointment.setBookedAt(OffsetDateTime.now());

        Appointment saved = appointmentRepository.save(appointment);

        return convertToResponse(saved);
    }

    private AppointmentResponse convertToResponse(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(),
                appointment.getPatientId(),
                appointment.getSessionId(),
                appointment.getAppointmentNumber(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                appointment.getAmount(),
                appointment.getBookedAt()
        );
    }
}
