package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.WorkSession;
import com.durozen.workpulse.service.WorkSessionService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/activity/sessions")
public class WorkSessionController {

    private final WorkSessionService sessionService;

    public WorkSessionController(WorkSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping("/start")
    public Map<String, Object> start(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        WorkSession session = sessionService.startSession(
                user.getId(),
                user.getCompanyId()
        );

        return Map.of(
                "sessionToken", session.getSessionToken(),
                "status", session.getStatus(),
                "startedAt", session.getStartedAt()
        );
    }

    @PostMapping("/heartbeat")
    public Map<String, Object> heartbeat(
            @RequestBody SessionHeartbeatRequest request,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        WorkSession session = sessionService.heartbeat(
                request.sessionToken(),
                user.getId(),
                user.getCompanyId(),
                request.browserVisible()
        );

        return Map.of(
                "status", session.getStatus(),
                "lastSeenAt", session.getLastSeenAt()
        );
    }

    @PostMapping("/activity")
    public Map<String, Object> activity(
            @RequestBody SessionActivityRequest request,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        WorkSession session = sessionService.recordActivity(
                request.sessionToken(),
                user.getId(),
                user.getCompanyId()
        );

        return Map.of("status", session.getStatus());
    }

    @PostMapping("/end")
    public Map<String, String> end(
            @RequestBody SessionActivityRequest request,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        sessionService.endSession(
                request.sessionToken(),
                user.getId(),
                user.getCompanyId()
        );

        return Map.of("message", "Session ended successfully");
    }

    @GetMapping("/my-history")
    public List<WorkSession> myHistory(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return sessionService.getMySessions(
                user.getId(),
                user.getCompanyId()
        );
    }
}