
package com.medichannel.backend.controller;

import com.medichannel.backend.dto.AuditLogResponse;
import com.medichannel.backend.service.AuditLogService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/audit-logs")
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public List<AuditLogResponse> getAllAuditLogs(
            Authentication authentication) {

        return auditLogService.getAllAuditLogs(authentication);
    }
}
