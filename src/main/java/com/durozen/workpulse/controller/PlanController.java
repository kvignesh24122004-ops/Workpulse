
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.PlanRequest;
import com.durozen.workpulse.dto.PlanResponse;
import com.durozen.workpulse.service.PlanService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/plans")
public class PlanController {

    private final PlanService planService;

    public PlanController(PlanService planService) {
        this.planService = planService;
    }

    // CREATE PLAN
    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlanResponse> createPlan(
            @Valid @RequestBody PlanRequest request) {

        PlanResponse response =
                planService.createPlan(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // GET ALL PLANS
    @GetMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<PlanResponse>> getAllPlans() {

        return ResponseEntity.ok(
                planService.getAllPlans()
        );
    }

    // GET ACTIVE PLANS
    @GetMapping("/active")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<PlanResponse>> getActivePlans() {

        return ResponseEntity.ok(
                planService.getActivePlans()
        );
    }

    // GET INACTIVE PLANS
    @GetMapping("/inactive")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<PlanResponse>> getInactivePlans() {

        return ResponseEntity.ok(
                planService.getInactivePlans()
        );
    }

    // GET PLAN BY ID
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlanResponse> getPlanById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                planService.getPlanById(id)
        );
    }

    // UPDATE PLAN
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlanResponse> updatePlan(
            @PathVariable Long id,
            @Valid @RequestBody PlanRequest request) {

        return ResponseEntity.ok(
                planService.updatePlan(id, request)
        );
    }

    // ACTIVATE PLAN
    @PatchMapping("/{id}/activate")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlanResponse> activatePlan(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                planService.activatePlan(id)
        );
    }

    // DEACTIVATE PLAN
    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlanResponse> deactivatePlan(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                planService.deactivatePlan(id)
        );
    }
}
