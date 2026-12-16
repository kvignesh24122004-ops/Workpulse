
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.service.*;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/leaves")
public class LeaveController {

    private final LeaveService leaveService;
    private final LeaveBalanceService balanceService;

    public LeaveController(
            LeaveService leaveService,
            LeaveBalanceService balanceService) {

        this.leaveService = leaveService;
        this.balanceService = balanceService;
    }

    private String getRole(Authentication auth) {
        return auth.getAuthorities()
                .stream()
                .findFirst()
                .orElseThrow()
                .getAuthority()
                .replace("ROLE_", "");
    }

    // 1. APPLY FOR LEAVE
    @PostMapping
    public LeaveRequest applyLeave(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody LeaveApplicationRequest request) {

        return leaveService.applyLeave(
                user.getId(),
                user.getCompanyId(),
                request);
    }

    // 2. VIEW MY LEAVE HISTORY
    @GetMapping("/my")
    public List<LeaveRequest> getMyHistory(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return leaveService.getMyHistory(
                user.getId(),
                user.getCompanyId());
    }

    // 3. VIEW MY LEAVE BALANCE
    @GetMapping("/balance")
    public List<LeaveBalance> getMyBalance(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @RequestParam(defaultValue = "2026") Integer year) {

        return leaveService.getMyBalance(
                user.getId(),
                user.getCompanyId(),
                year);
    }

    // 4. VIEW PENDING REQUESTS
    @GetMapping("/pending")
    public List<LeaveRequest> getPending(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication auth) {

        return leaveService.getPendingRequests(
                user.getCompanyId(),
                getRole(auth));
    }

    // 5. APPROVE OR REJECT
    @PostMapping("/{id}/review")
    public LeaveRequest review(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication auth,
            @Valid @RequestBody LeaveReviewRequest request) {

        return leaveService.reviewLeave(
                id,
                user.getId(),
                user.getCompanyId(),
                getRole(auth),
                request);
    }

    // 6. CANCEL LEAVE
    @PostMapping("/{id}/cancel")
    public LeaveRequest cancel(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return leaveService.cancelLeave(
                id,
                user.getId(),
                user.getCompanyId());
    }

    // 7. ALLOCATE EMPLOYEE LEAVE BALANCE
    @PostMapping("/allocate")
    public LeaveBalance allocate(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication auth,
            @Valid @RequestBody LeaveBalanceRequest request) {

        if (!List.of("COMPANY_ADMIN", "HR_MANAGER")
                .contains(getRole(auth))) {
            throw new org.springframework.web.server
                    .ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Only Admin or HR can allocate leave");
        }

        return balanceService.allocate(
                user.getCompanyId(), request);
    }
}
