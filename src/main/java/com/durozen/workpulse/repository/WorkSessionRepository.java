package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.WorkSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface WorkSessionRepository
        extends JpaRepository<WorkSession, Long> {

    Optional<WorkSession> findBySessionTokenAndUserIdAndCompanyId(
            String token, Long userId, Long companyId);

    List<WorkSession> findByUserIdAndCompanyIdOrderByStartedAtDesc(
            Long userId, Long companyId);

    List<WorkSession> findByStatusInAndLastSeenAtBefore(
            List<WorkSession.SessionStatus> statuses,
            LocalDateTime cutoff);
}