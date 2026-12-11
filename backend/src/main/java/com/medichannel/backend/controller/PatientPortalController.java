package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.security.SecurityUtils;
import com.medichannel.backend.service.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/patient")
@PreAuthorize("hasRole('CUSTOMER')")
public class PatientPortalController {

    private final PatientService patientService;
    private final AppointmentService appointmentService;
    private final ConsultationService consultationService;
    private final FeedbackService feedbackService;
    private final NotificationService notificationService;

    public PatientPortalController(
            PatientService patientService,
            AppointmentService appointmentService,
            ConsultationService consultationService,
            FeedbackService feedbackService,
            NotificationService notificationService
    ) {
        this.patientService = patientService;
        this.appointmentService = appointmentService;
        this.consultationService = consultationService;
        this.feedbackService = feedbackService;
        this.notificationService = notificationService;
    }

    @GetMapping("/profile")
    public PatientResponse getMyProfile() {
        return patientService.getMyProfile(SecurityUtils.getCurrentUserId());
    }

    @PutMapping("/profile")
    public PatientResponse updateMyProfile(@Valid @RequestBody PatientProfileUpdateRequest request) {
        return patientService.updateMyProfile(SecurityUtils.getCurrentUserId(), request);
    }

    @GetMapping("/appointments")
    public List<AppointmentResponse> getMyAppointments() {
        return appointmentService.getMyAppointments(SecurityUtils.getCurrentUserId());
    }

    @PostMapping("/appointments")
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentResponse bookAppointment(@Valid @RequestBody AppointmentRequest request) {
        return appointmentService.bookForCustomer(SecurityUtils.getCurrentUserId(), request);
    }

    @PutMapping("/appointments/{id}/cancel")
    public AppointmentResponse cancelAppointment(@PathVariable Long id) {
        return appointmentService.cancelMyAppointment(id, SecurityUtils.getCurrentUserId());
    }

    @GetMapping("/consultations/{appointmentId}")
    public ConsultationResponse getMyConsultation(@PathVariable Long appointmentId) {
        return consultationService.getConsultationByAppointment(
                appointmentId, SecurityUtils.getCurrentUserId(), "CUSTOMER");
    }

    @PostMapping("/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public FeedbackResponse submitFeedback(@Valid @RequestBody FeedbackRequest request) {
        return feedbackService.submitFeedback(SecurityUtils.getCurrentUserId(), request);
    }

    @GetMapping("/notifications")
    public List<NotificationResponse> getMyNotifications() {
        return notificationService.getMyNotifications(SecurityUtils.getCurrentUserId());
    }

    @PutMapping("/notifications/{id}/read")
    public Map<String, String> markNotificationRead(@PathVariable Long id) {
        notificationService.markAsRead(id, SecurityUtils.getCurrentUserId());
        return Map.of("message", "Notification marked as read");
    }

    @PutMapping("/notifications/read-all")
    public Map<String, String> markAllNotificationsRead() {
        notificationService.markAllAsRead(SecurityUtils.getCurrentUserId());
        return Map.of("message", "All notifications marked as read");
    }
}
