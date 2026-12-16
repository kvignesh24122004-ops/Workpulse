package com.durozen.workpulse.dto;

public record SessionHeartbeatRequest(
        String sessionToken,
        boolean browserVisible
) {}