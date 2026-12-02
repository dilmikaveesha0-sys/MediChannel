
package com.medichannel.backend.service;

import com.medichannel.backend.dto.AuditLogResponse;
import com.medichannel.backend.entity.AuditLog;
import com.medichannel.backend.repository.AuditLogRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public List<AuditLogResponse> getAllAuditLogs(
            Authentication authentication) {

        if (authentication == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a ->
                        a.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only administrators can view audit logs"
            );
        }

        return auditLogRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    private AuditLogResponse convertToResponse(AuditLog auditLog) {

        return new AuditLogResponse(
                auditLog.getId(),
                auditLog.getUserId(),
                auditLog.getAction(),
                auditLog.getEventTimestamp(),
                auditLog.getIpAddress(),
                auditLog.getDetails()
        );
    }
}
