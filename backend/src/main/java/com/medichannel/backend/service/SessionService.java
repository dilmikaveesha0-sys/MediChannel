
package com.medichannel.backend.service;

import com.medichannel.backend.dto.SessionResponse;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Session;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.SessionRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class SessionService {

    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;

    public SessionService(
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository) {

        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
    }

    public List<SessionResponse> getAllSessions() {

        Long userId = getCurrentUserId();

        if (hasRole("CUSTOMER") || hasRole("MANAGER")) {

            return sessionRepository.findAll()
                    .stream()
                    .map(this::convertToResponse)
                    .toList();
        }

        if (hasRole("DOCTOR")) {

            Doctor doctor = doctorRepository.findByUserId(userId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Doctor profile not found"
                    ));

            return sessionRepository.findAll()
                    .stream()
                    .filter(session ->
                            doctor.getId().equals(session.getDoctorId()))
                    .map(this::convertToResponse)
                    .toList();
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You are not authorized to access sessions"
        );
    }

    private SessionResponse convertToResponse(Session session) {

        return new SessionResponse(
                session.getId(),
                session.getDoctorId(),
                session.getRoomId(),
                session.getSessionDate(),
                session.getStartTime(),
                session.getEndTime(),
                session.getSessionType(),
                session.getCapacity(),
                session.getConsultationFee(),
                session.getPatientDurationMinutes(),
                session.getSessionDelay(),
                session.getStatus()
        );
    }

    private Long getCurrentUserId() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        try {
            return Long.parseLong(authentication.getName());

        } catch (NumberFormatException e) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authenticated user"
            );
        }
    }

    private boolean hasRole(String role) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        return authentication != null
                && authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority ->
                        authority.equals("ROLE_" + role));
    }
}
