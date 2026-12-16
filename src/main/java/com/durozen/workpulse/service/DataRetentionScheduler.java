package com.durozen.workpulse.service;

import com.durozen.workpulse.repository.AuditLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class DataRetentionScheduler {

    private static final Logger log = LoggerFactory.getLogger(DataRetentionScheduler.class);

    private final AuditLogRepository auditLogRepository;

    @Value("${workpulse.retention.audit-log-days:365}")
    private int auditLogRetentionDays;

    public DataRetentionScheduler(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    // Runs daily at 02:30 AM server time
    @Scheduled(cron = "0 30 2 * * *")
    @Transactional
    public void purgeExpiredAuditLogs() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(auditLogRetentionDays);
        long deleted = auditLogRepository.deleteByCreatedAtBefore(cutoff);
        if (deleted > 0) {
            log.info("DataRetentionScheduler: purged {} audit logs older than {} days",
                    deleted, auditLogRetentionDays);
        }
    }
}