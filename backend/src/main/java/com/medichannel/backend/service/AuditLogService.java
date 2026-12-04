package com.medichannel.backend.service;

import com.medichannel.backend.dto.AuditLogResponse;
import com.medichannel.backend.entity.AuditLog;
import com.medichannel.backend.repository.AuditLogRepository;
import com.medichannel.backend.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneId;

@Service
public class AuditLogService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");
    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void log(Long userId, String action, String details) {
        AuditLog log = new AuditLog();
        log.setUserId(userId);
        log.setAction(action);
        log.setEventTimestamp(OffsetDateTime.now(COLOMBO_ZONE));
        log.setIpAddress(SecurityUtils.getClientIp());
        log.setDetails(details);
        auditLogRepository.save(log);
    }

    public Page<AuditLogResponse> getAuditLogs(Pageable pageable) {
        return auditLogRepository.findAllByOrderByEventTimestampDesc(pageable)
                .map(a -> new AuditLogResponse(
                        a.getId(),
                        a.getUserId(),
                        a.getAction(),
                        a.getEventTimestamp(),
                        a.getIpAddress(),
                        a.getDetails()
                ));
    }
}
