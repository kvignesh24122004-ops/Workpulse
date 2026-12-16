package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findTop100ByCompanyIdOrderByCreatedAtDesc(Long companyId);

    List<AuditLog> findTop200ByOrderByCreatedAtDesc();

    long deleteByCreatedAtBefore(LocalDateTime cutoff);
}