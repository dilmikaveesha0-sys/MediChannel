
package com.medichannel.backend.controller;

import com.medichannel.backend.dto.ConsultationRequest;
import com.medichannel.backend.dto.ConsultationResponse;
import com.medichannel.backend.service.ConsultationService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.bind.annotation.*;



@RestController
@RequestMapping("/api/consultations")
public class ConsultationController {

    private final ConsultationService consultationService;

    public ConsultationController(
            ConsultationService consultationService) {

        this.consultationService = consultationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConsultationResponse completeConsultation(
            @Valid @RequestBody ConsultationRequest request,
            Authentication authentication) {

        checkDoctorRole(authentication);

        Long userId = Long.valueOf(authentication.getName());

        return consultationService.completeConsultation(
                request,
                userId
        );
    }

    @GetMapping("/{appointmentId}")
    public ConsultationResponse getConsultation(
            @PathVariable Long appointmentId,
            Authentication authentication) {

        return consultationService.getConsultation(
                appointmentId,
                authentication
        );
    }

    private void checkDoctorRole(Authentication authentication) {

        if (authentication == null ||
                !authentication.getAuthorities().contains(
                        new SimpleGrantedAuthority("ROLE_DOCTOR"))) {

            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only doctors can complete consultations"
            );
        }
    }
}
