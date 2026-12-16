
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.service.AttendanceService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import jakarta.validation.Valid;

import org.springframework.security.core.annotation.AuthenticationPrincipal;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(
            AttendanceService attendanceService) {

        this.attendanceService = attendanceService;
    }

    // Clock in
    @PostMapping("/clock-in")
    public AttendanceResponse clockIn(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody AttendanceRequest request) {

        return attendanceService.clockIn(
                user.getId(),
                request.getShiftId()
        );
    }

    // Clock out
    @PostMapping("/clock-out")
    public AttendanceResponse clockOut(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return attendanceService.clockOut(user.getId());
    }

    // Break start
    @PostMapping("/break-start")
    public String breakStart(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody BreakRequest request) {

        return attendanceService.breakStart(
                user.getId(),
                request.getBreakType()
        );
    }

    // Break end
    @PostMapping("/break-end")
    public String breakEnd(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return attendanceService.breakEnd(user.getId());
    }

    // Today's attendance
    @GetMapping("/today")
    public AttendanceResponse getToday(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return attendanceService.getToday(user.getId());
    }

    // Monthly attendance
    @GetMapping("/monthly")
    public List<AttendanceResponse> getMonthly(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @RequestParam int year,
            @RequestParam int month) {

        return attendanceService.getMonthlyAttendance(
                user.getId(), year, month
        );
    }

    // Attendance correction
    @PostMapping("/correction")
    public String correction(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody AttendanceCorrectionRequest request) {

        return attendanceService.requestCorrection(
                user.getId(), request
        );
    }

    // View pending attendance corrections (Admin / HR)
    @GetMapping("/corrections/pending")
    public List<com.durozen.workpulse.entity.AttendanceCorrection> getPendingCorrections(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            org.springframework.security.core.Authentication auth) {

        boolean allowed = auth.getAuthorities().stream()
                .anyMatch(a -> List.of("ROLE_COMPANY_ADMIN", "ROLE_HR_MANAGER")
                        .contains(a.getAuthority()));
        if (!allowed) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Only Company Admin or HR Manager can view pending corrections"
            );
        }
        return attendanceService.getPendingCorrections(user.getCompanyId());
    }

    // Approve or reject attendance correction (Admin / HR)
    @PostMapping("/corrections/{correctionId}/review")
    public AttendanceResponse reviewCorrection(
            @PathVariable Long correctionId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            org.springframework.security.core.Authentication auth,
            @Valid @RequestBody CorrectionReviewRequest request) {

        boolean allowed = auth.getAuthorities().stream()
                .anyMatch(a -> List.of("ROLE_COMPANY_ADMIN", "ROLE_HR_MANAGER")
                        .contains(a.getAuthority()));
        if (!allowed) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Only Company Admin or HR Manager can review attendance corrections"
            );
        }
        return attendanceService.reviewCorrection(
                correctionId,
                user.getId(),
                user.getCompanyId(),
                request
        );
    }
}
