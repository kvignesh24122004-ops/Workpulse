package com.durozen.workpulse.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class SystemHealthController {

    private final JdbcTemplate jdbcTemplate;

    public SystemHealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public ResponseEntity<Object> checkHealth() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("service", "DUROZEN WORKPULSE API");
        status.put("timestamp", LocalDateTime.now());

        try {
            Integer dbCheck = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            boolean dbUp = (dbCheck != null && dbCheck == 1);
            status.put("status", dbUp ? "UP" : "DEGRADED");
            status.put("database", dbUp ? "CONNECTED" : "UNAVAILABLE");
            return ResponseEntity.ok(status);
        } catch (Exception ex) {
            status.put("status", "DOWN");
            status.put("database", "DISCONNECTED");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(status);
        }
    }
}