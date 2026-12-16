package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.ActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityLogRepository
        extends JpaRepository<ActivityLog, Long> {

    List<ActivityLog> findBySessionIdAndCompanyIdOrderByEventTimeDesc(
            Long sessionId, Long companyId);
}