
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.service.ReportService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    // ==========================================
    // 1. DAILY ATTENDANCE REPORT
    // ==========================================

    @GetMapping("/attendance/daily")
    public List<DailyAttendanceReport> getDailyAttendance(

            @AuthenticationPrincipal WorkpulseUserDetails user,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        return reportService.getDailyAttendance(
                user.getCompanyId(),
                date
        );
    }


    // ==========================================
    // 2. MONTHLY ATTENDANCE REPORT
    // ==========================================

    @GetMapping("/attendance/monthly")
    public List<MonthlyAttendanceReport> getMonthlyAttendance(

            @AuthenticationPrincipal WorkpulseUserDetails user,

            @RequestParam int year,

            @RequestParam int month) {

        return reportService.getMonthlyAttendance(
                user.getCompanyId(),
                year,
                month
        );
    }


    // ==========================================
    // 3. EMPLOYEE WORKING HOURS REPORT
    // ==========================================

    @GetMapping("/working-hours")
    public List<WorkingHoursReport> getWorkingHours(

            @AuthenticationPrincipal WorkpulseUserDetails user,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate) {

        return reportService.getWorkingHours(
                user.getCompanyId(),
                startDate,
                endDate
        );
    }


    // ==========================================
    // 4. TASK COMPLETION REPORT
    // ==========================================

    @GetMapping("/tasks")
    public List<TaskCompletionReport> getTaskCompletion(

            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return reportService.getTaskCompletion(
                user.getCompanyId()
        );
    }


    // ==========================================
    // 5. PROJECT PROGRESS REPORT
    // ==========================================

    @GetMapping("/projects")
    public List<ProjectProgressReport> getProjectProgress(

            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return reportService.getProjectProgress(
                user.getCompanyId()
        );
    }


    // ==========================================
    // 6. LEAVE SUMMARY REPORT
    // ==========================================

    @GetMapping("/leaves")
    public List<LeaveSummaryReport> getLeaveSummary(

            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return reportService.getLeaveSummary(
                user.getCompanyId()
        );
    }


    @GetMapping("/teams")
    public List<TeamActivityReport> getTeamActivity(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return reportService.getTeamActivity(
                user.getCompanyId()
        );
    }


}
