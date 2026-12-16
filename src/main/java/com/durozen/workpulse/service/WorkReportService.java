
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.WorkReport;
import com.durozen.workpulse.repository.WorkReportRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class WorkReportService {

    private final WorkReportRepository reportRepository;
    private final NotificationService notificationService;

    public WorkReportService(
            WorkReportRepository reportRepository,NotificationService notificationService) {
        this.reportRepository = reportRepository;
        this.notificationService = notificationService;
    }

    private WorkReport getReport(
            Long reportId, Long companyId) {

        return reportRepository
                .findByIdAndCompanyId(reportId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Work report not found"));
    }

    private void requireTeamLeader(String role) {

        if (!List.of(
                "COMPANY_ADMIN",
                "HR_MANAGER",
                "TEAM_LEADER"
        ).contains(role)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to review reports");
        }
    }

    // 1. CREATE DAILY REPORT
    @Transactional
    public WorkReport createReport(
            Long employeeId,
            Long companyId,
            WorkReportRequest request) {

        if (request.reportDate().isAfter(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Report date cannot be in the future");
        }

        if (reportRepository
                .findByEmployeeIdAndCompanyIdAndReportDate(
                        employeeId,
                        companyId,
                        request.reportDate()
                ).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A report already exists for this date");
        }

        WorkReport report = new WorkReport();

        report.setEmployeeId(employeeId);
        report.setCompanyId(companyId);

        applyRequest(report, request);

        report.setStatus(WorkReport.ReportStatus.DRAFT);

        return reportRepository.save(report);
    }

    // 2. UPDATE DRAFT OR RETURNED REPORT
    @Transactional
    public WorkReport updateReport(
            Long reportId,
            Long employeeId,
            Long companyId,
            WorkReportRequest request) {

        WorkReport report = getReport(reportId, companyId);

        if (!report.getEmployeeId().equals(employeeId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot update another employee's report");
        }

        if (report.getStatus() != WorkReport.ReportStatus.DRAFT
                && report.getStatus()
                != WorkReport.ReportStatus.NEEDS_REVISION) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only draft or returned reports can be updated");
        }

        if (request.reportDate().isAfter(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Report date cannot be in the future");
        }

        reportRepository
                .findByEmployeeIdAndCompanyIdAndReportDate(
                        employeeId,
                        companyId,
                        request.reportDate()
                )
                .filter(existing -> !existing.getId()
                        .equals(reportId))
                .ifPresent(existing -> {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "A report already exists for this date");
                });

        applyRequest(report, request);

        return reportRepository.save(report);
    }

    private void applyRequest(
            WorkReport report,
            WorkReportRequest request) {

        report.setReportDate(request.reportDate());
        report.setCompletedTasks(request.completedTasks());
        report.setWorkSummary(request.workSummary());
        report.setPendingTasks(request.pendingTasks());
        report.setIssuesBlockers(request.issuesBlockers());
        report.setNextDayPlan(request.nextDayPlan());
    }

    // 3. SUBMIT REPORT
    @Transactional
    public WorkReport submitReport(
            Long reportId,
            Long employeeId,
            Long companyId) {

        WorkReport report = getReport(reportId, companyId);

        if (!report.getEmployeeId().equals(employeeId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot submit another employee's report");
        }

        if (report.getStatus() != WorkReport.ReportStatus.DRAFT
                && report.getStatus()
                != WorkReport.ReportStatus.NEEDS_REVISION) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Report cannot be submitted in its current status");
        }

        report.setStatus(WorkReport.ReportStatus.SUBMITTED);
        report.setSubmittedAt(LocalDateTime.now());

        return reportRepository.save(report);
    }

    // 4. VIEW MY REPORT HISTORY
    public List<WorkReport> getMyReports(
            Long employeeId,
            Long companyId) {

        return reportRepository
                .findAllByEmployeeIdAndCompanyIdOrderByReportDateDesc(
                        employeeId, companyId);
    }

    // 5. VIEW REPORTS WAITING FOR REVIEW
    public List<WorkReport> getPendingReports(
            Long companyId,
            String role) {

        requireTeamLeader(role);

        return reportRepository
                .findAllByCompanyIdAndStatusOrderByReportDateDesc(
                        companyId,
                        WorkReport.ReportStatus.SUBMITTED);
    }

    // 6. REVIEW REPORT
    @Transactional
    public WorkReport reviewReport(
            Long reportId,
            Long reviewerId,
            Long companyId,
            String role,
            WorkReportReviewRequest request) {

        requireTeamLeader(role);

        WorkReport report = getReport(reportId, companyId);

        if (report.getStatus()
                != WorkReport.ReportStatus.SUBMITTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only submitted reports can be reviewed");
        }

        report.setReviewedBy(reviewerId);
        report.setReviewedAt(LocalDateTime.now());
        report.setFeedback(request.feedback());

        if (request.approved()) {
            report.setStatus(
                    WorkReport.ReportStatus.REVIEWED);

            notificationService.createNotification(
                    companyId,
                    new NotificationRequest(
                            report.getEmployeeId(),
                            "Work Report Reviewed",
                            "Your daily work report has been reviewed. Please check the feedback.",
                            "REPORT_REVIEWED",
                            report.getId(),
                            "WORK_REPORT"
                    )
            );

        } else {
            report.setStatus(
                    WorkReport.ReportStatus.NEEDS_REVISION);
        }

        return reportRepository.save(report);
    }

    // 7. VIEW A SINGLE REPORT
    public WorkReport getMyReport(
            Long reportId,
            Long employeeId,
            Long companyId) {

        WorkReport report = getReport(reportId, companyId);

        if (!report.getEmployeeId().equals(employeeId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot access another employee's report");
        }

        return report;
    }
}
