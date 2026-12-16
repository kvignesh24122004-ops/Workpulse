package com.durozen.workpulse.controller;

import com.durozen.workpulse.entity.AuditLog;
import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.AuditLogService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/audit-logs")
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<List<AuditLog>> getAuditLogs(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        boolean isSuperAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_SUPER_ADMIN".equals(a.getAuthority()));

        if (isSuperAdmin) {
            return ResponseEntity.ok(auditLogService.getPlatformAuditLogs());
        }

        boolean isCompanyAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_COMPANY_ADMIN".equals(a.getAuthority()));

        if (!isCompanyAdmin || user == null || user.getCompanyId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Company Admin or Super Admin can view audit logs"
            );
        }

        return ResponseEntity.ok(
                auditLogService.getCompanyAuditLogs(user.getCompanyId())
        );
    }
}