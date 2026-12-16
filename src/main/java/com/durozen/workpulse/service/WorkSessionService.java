package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.repository.*;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class WorkSessionService {

    private final WorkSessionRepository sessionRepository;
    private final ActivityLogRepository activityRepository;

    @Value("${workpulse.tracking.idle-threshold-seconds:300}")
    private long idleThreshold;

    @Value("${workpulse.tracking.stale-threshold-seconds:90}")
    private long staleThreshold;
    private SubscriptionAccessService subscriptionAccessService;

    public WorkSessionService(
            WorkSessionRepository sessionRepository,
            ActivityLogRepository activityRepository) {

        this.sessionRepository = sessionRepository;
        this.activityRepository = activityRepository;
    }

    @Transactional
    public WorkSession startSession(Long userId, Long companyId) {

        LocalDateTime now = LocalDateTime.now();

        WorkSession session = new WorkSession();

        session.setSessionToken(UUID.randomUUID().toString());
        session.setUserId(userId);
        session.setCompanyId(companyId);
        session.setStartedAt(now);
        session.setLastSeenAt(now);
        session.setLastInteractionAt(now);
        session.setBrowserVisible(true);
        session.setStatus(WorkSession.SessionStatus.ACTIVE);

        session = sessionRepository.save(session);

        logEvent(session, "SESSION_STARTED");

        return session;
    }

    @Transactional
    public WorkSession heartbeat(
            String token,
            Long userId,
            Long companyId,
            boolean visible) {

        subscriptionAccessService.validateCompanyAccess(companyId);

        WorkSession session = getSession(token, userId, companyId);

        if (session.getStatus() == WorkSession.SessionStatus.ENDED
                || session.getStatus() == WorkSession.SessionStatus.STALE) {
            throw new IllegalStateException("Session is no longer active");
        }

        LocalDateTime now = LocalDateTime.now();

        session.setLastSeenAt(now);
        session.setBrowserVisible(visible);

        WorkSession.SessionStatus previousStatus = session.getStatus();

        updateStatus(session, now);

        if (previousStatus != session.getStatus()) {
            logEvent(session, "STATUS_CHANGED_TO_" + session.getStatus());
        }

        return sessionRepository.save(session);
    }

    @Transactional
    public WorkSession recordActivity(
            String token,
            Long userId,
            Long companyId) {

        subscriptionAccessService.validateCompanyAccess(companyId);

        WorkSession session = getSession(token, userId, companyId);

        if (session.getStatus() == WorkSession.SessionStatus.ENDED
                || session.getStatus() == WorkSession.SessionStatus.STALE) {
            throw new IllegalStateException("Session is no longer active");
        }

        LocalDateTime now = LocalDateTime.now();

        session.setLastInteractionAt(now);

        WorkSession.SessionStatus previousStatus = session.getStatus();

        updateStatus(session, now);

        if (previousStatus != session.getStatus()) {
            logEvent(session, "STATUS_CHANGED_TO_" + session.getStatus());
        }

        return sessionRepository.save(session);
    }

    @Transactional
    public void endSession(
            String token,
            Long userId,
            Long companyId) {

        subscriptionAccessService.validateCompanyAccess(companyId);

        WorkSession session = getSession(token, userId, companyId);

        if (session.getStatus() == WorkSession.SessionStatus.ENDED) {
            return;
        }

        session.setStatus(WorkSession.SessionStatus.ENDED);
        session.setEndedAt(LocalDateTime.now());

        sessionRepository.save(session);

        logEvent(session, "SESSION_ENDED");
    }

    public List<WorkSession> getMySessions(
            Long userId,
            Long companyId) {

        return sessionRepository
                .findByUserIdAndCompanyIdOrderByStartedAtDesc(
                        userId, companyId);
    }

    private WorkSession getSession(
            String token,
            Long userId,
            Long companyId) {

        return sessionRepository
                .findBySessionTokenAndUserIdAndCompanyId(
                        token, userId, companyId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Session not found"));
    }

    private void updateStatus(
            WorkSession session,
            LocalDateTime now) {

        if (!session.isBrowserVisible()) {
            session.setStatus(WorkSession.SessionStatus.INACTIVE);
            return;
        }

        long idleSeconds =
                java.time.Duration.between(
                                session.getLastInteractionAt(), now)
                        .getSeconds();

        if (idleSeconds >= idleThreshold) {
            session.setStatus(WorkSession.SessionStatus.IDLE);
        } else {
            session.setStatus(WorkSession.SessionStatus.ACTIVE);
        }
    }

    private void logEvent(
            WorkSession session,
            String eventType) {

        ActivityLog log = new ActivityLog();

        log.setSessionId(session.getId());
        log.setUserId(session.getUserId());
        log.setCompanyId(session.getCompanyId());
        log.setEventType(eventType);
        log.setEventTime(LocalDateTime.now());

        activityRepository.save(log);
    }

    @Transactional
    @Scheduled(fixedDelay = 30000)
    public void markStaleSessions() {

        LocalDateTime cutoff =
                LocalDateTime.now().minusSeconds(staleThreshold);

        List<WorkSession> staleSessions =
                sessionRepository.findByStatusInAndLastSeenAtBefore(
                        List.of(
                                WorkSession.SessionStatus.ACTIVE,
                                WorkSession.SessionStatus.IDLE,
                                WorkSession.SessionStatus.INACTIVE
                        ),
                        cutoff
                );

        for (WorkSession session : staleSessions) {
            session.setStatus(WorkSession.SessionStatus.STALE);
            session.setEndedAt(LocalDateTime.now());

            sessionRepository.save(session);

            logEvent(session, "SESSION_MARKED_STALE");
        }
    }
}