package com.medichannel.backend.service;

import com.medichannel.backend.dto.FeedbackRequest;
import com.medichannel.backend.dto.FeedbackResponse;
import com.medichannel.backend.entity.Appointment;
import com.medichannel.backend.entity.Feedback;
import com.medichannel.backend.entity.Patient;
import com.medichannel.backend.repository.AppointmentRepository;
import com.medichannel.backend.repository.FeedbackRepository;
import com.medichannel.backend.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class FeedbackService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final FeedbackRepository feedbackRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository
    ) {
        this.feedbackRepository = feedbackRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
    }

    public List<FeedbackResponse> getApprovedFeedback() {
        return feedbackRepository.findByStatusOrderByCreatedAtDesc("APPROVED")
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<FeedbackResponse> getAllFeedback() {
        return feedbackRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public FeedbackResponse submitFeedback(Long customerUserId, FeedbackRequest request) {
        Patient patient = patientRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient profile not found"));
        Appointment appointment = appointmentRepository.findById(request.getAppointmentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));

        if (!appointment.getPatientId().equals(patient.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only leave feedback for your own appointments");
        }
        if (!"COMPLETED".equals(appointment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Feedback can only be submitted after a COMPLETED appointment");
        }
        if (feedbackRepository.existsByAppointmentId(appointment.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Feedback already submitted for this appointment");
        }

        Feedback feedback = new Feedback();
        feedback.setAppointmentId(appointment.getId());
        feedback.setRating(request.getRating());
        feedback.setComment(request.getComment());
        feedback.setStatus("PENDING");
        feedback.setCreatedAt(OffsetDateTime.now(COLOMBO_ZONE));

        return toResponse(feedbackRepository.save(feedback));
    }

    @Transactional
    public FeedbackResponse updateFeedbackStatus(Long id, String status) {
        if (!"APPROVED".equals(status) && !"HIDDEN".equals(status) && !"PENDING".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid feedback status");
        }
        Feedback feedback = feedbackRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Feedback not found"));
        feedback.setStatus(status);
        return toResponse(feedbackRepository.save(feedback));
    }

    @Transactional
    public void deleteFeedback(Long id) {
        Feedback feedback = feedbackRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Feedback not found"));
        feedbackRepository.delete(feedback);
    }

    private FeedbackResponse toResponse(Feedback f) {
        return new FeedbackResponse(f.getId(), f.getAppointmentId(), f.getRating(), f.getComment(), f.getStatus(), f.getCreatedAt());
    }
}
