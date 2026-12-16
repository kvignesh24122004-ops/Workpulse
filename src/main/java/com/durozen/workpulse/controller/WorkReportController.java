
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.WorkReport;
import com.durozen.workpulse.service.WorkReportService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/work-reports")
public class WorkReportController {

    private final WorkReportService reportService;

    public WorkReportController(
            WorkReportService reportService) {
        this.reportService = reportService;
    }

    private String getRole(Authentication authentication) {

        return authentication.getAuthorities()
                .stream()
                .findFirst()
                .orElseThrow(() ->
                        new IllegalStateException("User role not found"))
                .getAuthority()
                .replace("ROLE_", "");
    }

    // 1. CREATE DAILY REPORT
    @PostMapping
    public WorkReport createReport(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody WorkReportRequest request) {

        return reportService.createReport(
                user.getId(),
                user.getCompanyId(),
                request
        );
    }

    // 2. UPDATE DAILY REPORT
    @PutMapping("/{reportId}")
    public WorkReport updateReport(
            @PathVariable Long reportId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody WorkReportRequest request) {

        return reportService.updateReport(
                reportId,
                user.getId(),
                user.getCompanyId(),
                request
        );
    }

    // 3. SUBMIT DAILY REPORT
    @PostMapping("/{reportId}/submit")
    public WorkReport submitReport(
            @PathVariable Long reportId,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return reportService.submitReport(
                reportId,
                user.getId(),
                user.getCompanyId()
        );
    }

    // 4. VIEW MY REPORT HISTORY
    @GetMapping("/my")
    public List<WorkReport> getMyReports(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return reportService.getMyReports(
                user.getId(),
                user.getCompanyId()
        );
    }

    // 5. VIEW REPORTS WAITING FOR REVIEW
    @GetMapping("/pending-review")
    public List<WorkReport> getPendingReports(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        return reportService.getPendingReports(
                user.getCompanyId(),
                getRole(authentication)
        );
    }

    // 6. REVIEW REPORT
    @PostMapping("/{reportId}/review")
    public WorkReport reviewReport(
            @PathVariable Long reportId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody WorkReportReviewRequest request) {

        return reportService.reviewReport(
                reportId,
                user.getId(),
                user.getCompanyId(),
                getRole(authentication),
                request
        );
    }

    // 7. VIEW MY SINGLE REPORT
    @GetMapping("/{reportId}")
    public WorkReport getMyReport(
            @PathVariable Long reportId,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return reportService.getMyReport(
                reportId,
                user.getId(),
                user.getCompanyId()
        );
    }
}
