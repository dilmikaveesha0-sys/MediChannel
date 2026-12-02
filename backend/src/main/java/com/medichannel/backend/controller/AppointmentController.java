
package com.medichannel.backend.controller;

import com.medichannel.backend.dto.AppointmentRequest;
import com.medichannel.backend.dto.AppointmentResponse;
import com.medichannel.backend.service.AppointmentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(
            AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    // CUSTOMER: View own appointments
    @GetMapping
    public List<AppointmentResponse> getAllAppointments(
            Authentication authentication) {

        checkCustomerRole(authentication);

        Long userId = Long.valueOf(authentication.getName());

        return appointmentService.getAppointmentsForPatient(userId);
    }

    // CUSTOMER: Book appointment
    @PostMapping
    public AppointmentResponse createAppointment(
            @Valid @RequestBody AppointmentRequest request,
            Authentication authentication) {

        checkCustomerRole(authentication);

        Long userId = Long.valueOf(authentication.getName());

        return appointmentService.createAppointment(request, userId);
    }

    // CUSTOMER: Cancel own appointment
    @DeleteMapping("/{appointmentId}")
    public AppointmentResponse cancelAppointment(
            @PathVariable Long appointmentId,
            Authentication authentication) {

        checkCustomerRole(authentication);

        Long userId = Long.valueOf(authentication.getName());

        return appointmentService.cancelAppointment(
                appointmentId,
                userId
        );
    }

    // DOCTOR: Mark appointment as arrived
    @PostMapping("/{appointmentId}/arrived")
    public AppointmentResponse markArrived(
            @PathVariable Long appointmentId,
            Authentication authentication) {

        checkDoctorRole(authentication);

        Long userId = Long.valueOf(authentication.getName());

        return appointmentService.markArrived(
                appointmentId,
                userId
        );
    }

    // DOCTOR: Start consultation
    @PostMapping("/{appointmentId}/start")
    public AppointmentResponse startConsultation(
            @PathVariable Long appointmentId,
            Authentication authentication) {

        checkDoctorRole(authentication);

        Long userId = Long.valueOf(authentication.getName());

        return appointmentService.startConsultation(
                appointmentId,
                userId
        );
    }

    // DOCTOR: Complete consultation
    @PostMapping("/{appointmentId}/complete")
    public AppointmentResponse completeConsultation(
            @PathVariable Long appointmentId,
            Authentication authentication) {

        checkDoctorRole(authentication);

        Long userId = Long.valueOf(authentication.getName());

        return appointmentService.completeConsultation(
                appointmentId,
                userId
        );
    }

    private void checkCustomerRole(Authentication authentication) {

        if (authentication == null ||
                !authentication.getAuthorities().contains(
                        new SimpleGrantedAuthority("ROLE_CUSTOMER"))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can perform this action"
            );
        }
    }

    private void checkDoctorRole(Authentication authentication) {

        if (authentication == null ||
                !authentication.getAuthorities().contains(
                        new SimpleGrantedAuthority("ROLE_DOCTOR"))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only doctors can perform this action"
            );
        }
    }
}
