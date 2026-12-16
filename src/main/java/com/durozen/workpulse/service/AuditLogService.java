package com.durozen.workpulse.service;

import com.durozen.workpulse.entity.AuditLog;
import com.durozen.workpulse.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(
            Long companyId,
            Long actorUserId,
            String actorEmail,
            String action,
            String targetType,
            String targetId,
            String details,
            String status) {

        AuditLog entry = new AuditLog();
        entry.setCompanyId(companyId);
        entry.setActorUserId(actorUserId);
        entry.setActorEmail(actorEmail);
        entry.setAction(action);
        entry.setTargetType(targetType);
        entry.setTargetId(targetId);
        entry.setDetails(details);
        entry.setStatus(status != null ? status : "SUCCESS");
        entry.setIpAddress(resolveClientIp());

        auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> getCompanyAuditLogs(Long companyId) {
        return auditLogRepository.findTop100ByCompanyIdOrderByCreatedAtDesc(companyId);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> getPlatformAuditLogs() {
        return auditLogRepository.findTop200ByOrderByCreatedAtDesc();
    }

    private String resolveClientIp() {
        try {
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs == null) {
                return "SYSTEM";
            }
            HttpServletRequest request = attrs.getRequest();
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
            return request.getRemoteAddr();
        } catch (Exception ex) {
            return "UNKNOWN";
        }
    }
}