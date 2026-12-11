package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.security.SecurityUtils;
import com.medichannel.backend.service.AppointmentService;
import com.medichannel.backend.service.ConsultationService;
import com.medichannel.backend.service.SessionService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctor")
@PreAuthorize("hasRole('DOCTOR')")
public class DoctorPortalController {

    private final SessionService sessionService;
    private final AppointmentService appointmentService;
    private final ConsultationService consultationService;

    public DoctorPortalController(
            SessionService sessionService,
            AppointmentService appointmentService,
            ConsultationService consultationService
    ) {
        this.sessionService = sessionService;
        this.appointmentService = appointmentService;
        this.consultationService = consultationService;
    }

    @GetMapping("/sessions")
    public List<SessionResponse> getMySessions() {
        return sessionService.getDoctorSessions(SecurityUtils.getCurrentUserId());
    }

    @PostMapping("/sessions/{id}/start")
    public SessionResponse startSession(@PathVariable Long id) {
        return sessionService.startSession(id, SecurityUtils.getCurrentUserId());
    }

    @PostMapping("/sessions/{id}/end")
    public SessionResponse endSession(@PathVariable Long id) {
        return sessionService.endSession(id, SecurityUtils.getCurrentUserId());
    }

    @PostMapping("/sessions/{id}/call-next")
    public SessionResponse callNextPatient(@PathVariable Long id) {
        return sessionService.callNextPatient(id, SecurityUtils.getCurrentUserId());
    }

    @GetMapping("/sessions/{id}/appointments")
    public List<AppointmentResponse> getSessionAppointments(@PathVariable Long id) {
        return appointmentService.getSessionAppointmentsForDoctor(id, SecurityUtils.getCurrentUserId());
    }

    @PutMapping("/appointments/{id}/status")
    public AppointmentResponse updateAppointmentStatus(
            @PathVariable Long id,
            @RequestParam String status
    ) {
        return appointmentService.updateAppointmentStatusByDoctor(id, SecurityUtils.getCurrentUserId(), status);
    }

    @GetMapping("/consultations/{appointmentId}")
    public ConsultationResponse getConsultation(@PathVariable Long appointmentId) {
        return consultationService.getConsultationByAppointment(
                appointmentId, SecurityUtils.getCurrentUserId(), "DOCTOR");
    }

    @PutMapping("/consultations/{appointmentId}")
    public ConsultationResponse saveConsultation(
            @PathVariable Long appointmentId,
            @Valid @RequestBody ConsultationRequest request
    ) {
        return consultationService.saveOrFinalizeConsultation(
                appointmentId, SecurityUtils.getCurrentUserId(), request);
    }
}
