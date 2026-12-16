package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.PlanChangeRequest;
import com.durozen.workpulse.dto.SubscriptionRequest;
import com.durozen.workpulse.dto.SubscriptionResponse;
import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.SubscriptionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    public SubscriptionController(
            SubscriptionService subscriptionService) {

        this.subscriptionService = subscriptionService;
    }

    private void requireCompanyAdmin(
            WorkpulseUserDetails user,
            Authentication authentication) {

        if (user == null || user.getCompanyId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Company account is required"
            );
        }

        boolean isCompanyAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_COMPANY_ADMIN".equals(a.getAuthority()));

        if (!isCompanyAdmin) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Company Admin can upgrade or downgrade the subscription plan"
            );
        }
    }

    // 1. ASSIGN SUBSCRIPTION
    @PostMapping
    public ResponseEntity<SubscriptionResponse> assignSubscription(
            @Valid @RequestBody SubscriptionRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(subscriptionService.assignSubscription(request));
    }

    // 2. GET CURRENT SUBSCRIPTION
    @GetMapping("/company/{companyId}")
    public ResponseEntity<SubscriptionResponse> getCurrentSubscription(
            @PathVariable Long companyId) {

        return ResponseEntity.ok(
                subscriptionService.getCurrentSubscription(companyId)
        );
    }

    // 3. GET SUBSCRIPTION HISTORY
    @GetMapping("/company/{companyId}/history")
    public ResponseEntity<List<SubscriptionResponse>> getHistory(
            @PathVariable Long companyId) {

        return ResponseEntity.ok(
                subscriptionService.getSubscriptionHistory(companyId)
        );
    }

    // 4. CANCEL SUBSCRIPTION
    @PatchMapping("/{subscriptionId}/cancel")
    public ResponseEntity<SubscriptionResponse> cancelSubscription(
            @PathVariable Long subscriptionId) {

        return ResponseEntity.ok(
                subscriptionService.cancelSubscription(subscriptionId)
        );
    }

    // 5. RENEW SUBSCRIPTION
    @PostMapping("/{subscriptionId}/renew")
    public ResponseEntity<SubscriptionResponse> renewSubscription(
            @PathVariable Long subscriptionId) {

        return ResponseEntity.ok(
                subscriptionService.renewSubscription(subscriptionId)
        );
    }

    // 6. STEP 14.8.6A: UPGRADE CURRENT COMPANY PLAN
    @PostMapping("/upgrade")
    public ResponseEntity<SubscriptionResponse> upgradePlan(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody PlanChangeRequest request) {

        requireCompanyAdmin(user, authentication);

        return ResponseEntity.ok(
                subscriptionService.upgradePlan(
                        user.getCompanyId(),
                        request
                )
        );
    }

    // 7. STEP 14.8.6B: DOWNGRADE CURRENT COMPANY PLAN
    @PostMapping("/downgrade")
    public ResponseEntity<SubscriptionResponse> downgradePlan(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody PlanChangeRequest request) {

        requireCompanyAdmin(user, authentication);

        return ResponseEntity.ok(
                subscriptionService.downgradePlan(
                        user.getCompanyId(),
                        request
                )
        );
    }
}