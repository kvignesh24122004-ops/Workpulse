package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.Plan;
import com.durozen.workpulse.service.SuperAdminService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/super-admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class SuperAdminController {

    private final SuperAdminService superAdminService;

    public SuperAdminController(SuperAdminService superAdminService) {
        this.superAdminService = superAdminService;
    }

    // 1. PLATFORM SAAS METRICS
    @GetMapping("/stats")
    public ResponseEntity<PlatformStatsResponse> getPlatformStats() {
        return ResponseEntity.ok(superAdminService.getPlatformStats());
    }

    // 2. LIST ALL TENANT COMPANIES
    @GetMapping("/companies")
    public ResponseEntity<List<SuperAdminCompanyResponse>> getAllCompanies() {
        return ResponseEntity.ok(superAdminService.getAllCompanies());
    }

    // 3. OVERRIDE / EXTEND / SUSPEND COMPANY SUBSCRIPTION
    @PatchMapping("/companies/{companyId}/subscription")
    public ResponseEntity<SuperAdminCompanyResponse> overrideSubscription(
            @PathVariable Long companyId,
            @Valid @RequestBody CompanySubscriptionOverrideRequest request) {

        return ResponseEntity.ok(
                superAdminService.overrideCompanySubscription(companyId, request)
        );
    }

    // 4. LIST ALL PLANS
    @GetMapping("/plans")
    public ResponseEntity<List<Plan>> getAllPlans() {
        return ResponseEntity.ok(superAdminService.getAllPlans());
    }

    // 5. CREATE SUBSCRIPTION PLAN
    @PostMapping("/plans")
    public ResponseEntity<Plan> createPlan(
            @Valid @RequestBody PlanRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(superAdminService.createPlan(request));
    }

    // 6. UPDATE SUBSCRIPTION PLAN
    @PutMapping("/plans/{planId}")
    public ResponseEntity<Plan> updatePlan(
            @PathVariable Long planId,
            @Valid @RequestBody PlanRequest request) {

        return ResponseEntity.ok(superAdminService.updatePlan(planId, request));
    }

    // 7. ACTIVATE / DEACTIVATE PLAN
    @PatchMapping("/plans/{planId}/status")
    public ResponseEntity<Plan> togglePlanStatus(
            @PathVariable Long planId,
            @RequestParam boolean active) {

        return ResponseEntity.ok(superAdminService.togglePlanStatus(planId, active));
    }
}