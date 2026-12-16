package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.repository.ReportRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.ArrayList;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final ReportRepository reportRepository;
    private final SubscriptionAccessService subscriptionAccessService;

    public ReportService(ReportRepository reportRepository, SubscriptionAccessService subscriptionAccessService) {
        this.reportRepository = reportRepository;
        this.subscriptionAccessService = subscriptionAccessService;
    }

    // ==========================================
    // HELPER METHODS
    // ==========================================

    private Double toHours(Object minutes) {
        if (minutes == null) {
            return 0.0;
        }

        return ((Number) minutes).doubleValue() / 60.0;
    }

    private Integer toInteger(Object value) {
        if (value == null) {
            return 0;
        }

        return ((Number) value).intValue();
    }

    private Double toDouble(Object value) {
        if (value == null) {
            return 0.0;
        }

        return ((Number) value).doubleValue();
    }

    private String toStringValue(Object value) {
        return value == null ? "" : value.toString();
    }


    // ==========================================
    // 1. DAILY ATTENDANCE REPORT
    // ==========================================

    public List<DailyAttendanceReport> getDailyAttendance(
            Long companyId,
            LocalDate reportDate) {

        subscriptionAccessService.validateReportsAccess(companyId);

        List<Object[]> rows =
                reportRepository.getDailyAttendance(
                        companyId,
                        reportDate);

        List<DailyAttendanceReport> result =
                new ArrayList<>();

        for (Object[] row : rows) {

            result.add(new DailyAttendanceReport(
                    (Long) row[0],
                    toStringValue(row[1]),
                    (LocalDate) row[2],
                    (java.time.LocalDateTime) row[3],
                    (java.time.LocalDateTime) row[4],
                    toHours(row[5]),
                    toHours(row[6]),
                    toStringValue(row[7])
            ));
        }

        return result;
    }


    // ==========================================
    // 2. MONTHLY ATTENDANCE REPORT
    // ==========================================

    public List<MonthlyAttendanceReport> getMonthlyAttendance(
            Long companyId,
            int year,
            int month) {

        subscriptionAccessService.validateReportsAccess(companyId);

        YearMonth yearMonth = YearMonth.of(year, month);

        LocalDate startDate = yearMonth.atDay(1);

        LocalDate endDate = yearMonth.atEndOfMonth();

        List<Object[]> rows =
                reportRepository.getMonthlyAttendance(
                        companyId,
                        startDate,
                        endDate);

        List<MonthlyAttendanceReport> result =
                new ArrayList<>();

        for (Object[] row : rows) {

            result.add(new MonthlyAttendanceReport(
                    (Long) row[0],
                    toStringValue(row[1]),
                    toInteger(row[2]),
                    toInteger(row[3]),
                    toInteger(row[4]),
                    toInteger(row[5]),
                    toInteger(row[6]),
                    toHours(row[7])
            ));
        }

        return result;
    }


    // ==========================================
    // 3. WORKING HOURS REPORT
    // ==========================================

    public List<WorkingHoursReport> getWorkingHours(
            Long companyId,
            LocalDate startDate,
            LocalDate endDate) {

        subscriptionAccessService.validateReportsAccess(companyId);

        validateDateRange(startDate, endDate);

        List<Object[]> rows =
                reportRepository.getWorkingHours(
                        companyId,
                        startDate,
                        endDate);

        List<WorkingHoursReport> result =
                new ArrayList<>();

        for (Object[] row : rows) {

            Double regularHours = toHours(row[2]);

            Double overtimeHours = toHours(row[3]);

            Double totalHours =
                    regularHours + overtimeHours;

            result.add(new WorkingHoursReport(
                    (Long) row[0],
                    toStringValue(row[1]),
                    regularHours,
                    overtimeHours,
                    totalHours
            ));
        }

        return result;
    }


    // ==========================================
    // 4. TASK COMPLETION REPORT
    // ==========================================

    public List<TaskCompletionReport> getTaskCompletion(
            Long companyId) {

        subscriptionAccessService.validateReportsAccess(companyId);

        List<Object[]> rows =
                reportRepository.getTaskCompletion(companyId);

        List<TaskCompletionReport> result =
                new ArrayList<>();

        for (Object[] row : rows) {

            result.add(new TaskCompletionReport(
                    (Long) row[0],
                    toStringValue(row[1]),
                    toStringValue(row[2]),
                    toStringValue(row[3]),
                    toStringValue(row[4]),
                    toInteger(row[5]),
                    toStringValue(row[6])
            ));
        }

        return result;
    }


    // ==========================================
    // 5. PROJECT PROGRESS REPORT
    // ==========================================

    public List<ProjectProgressReport> getProjectProgress(
            Long companyId) {

        subscriptionAccessService.validateReportsAccess(companyId);

        List<Object[]> rows =
                reportRepository.getProjectProgress(companyId);

        List<ProjectProgressReport> result =
                new ArrayList<>();

        for (Object[] row : rows) {

            Integer totalTasks = toInteger(row[4]);

            Integer completedTasks = toInteger(row[5]);

            Integer pendingTasks = toInteger(row[6]);

            Double progress;

            if (totalTasks == 0) {
                progress = 0.0;
            } else {
                progress = (completedTasks * 100.0)
                        / totalTasks;
            }

            result.add(new ProjectProgressReport(
                    (Long) row[0],
                    toStringValue(row[1]),
                    (LocalDate) row[2],
                    (LocalDate) row[3],
                    totalTasks,
                    completedTasks,
                    pendingTasks,
                    progress,
                    toStringValue(row[8])
            ));
        }

        return result;
    }


    // ==========================================
    // 6. LEAVE SUMMARY REPORT
    // ==========================================

    public List<LeaveSummaryReport> getLeaveSummary(
            Long companyId) {

        subscriptionAccessService.validateReportsAccess(companyId);

        List<Object[]> rows =
                reportRepository.getLeaveSummary(companyId);

        List<LeaveSummaryReport> result =
                new ArrayList<>();

        for (Object[] row : rows) {

            result.add(new LeaveSummaryReport(
                    (Long) row[0],
                    toStringValue(row[1]),
                    toInteger(row[2]),
                    toInteger(row[3]),
                    toInteger(row[4]),
                    toInteger(row[5]),
                    toInteger(row[6])
            ));
        }

        return result;
    }


    // ==========================================
    // 7. TEAM ACTIVITY REPORT
    // ==========================================

    public List<TeamActivityReport> getTeamActivity(
            Long companyId) {

        subscriptionAccessService.validateReportsAccess(companyId);

        List<Object[]> rows =
                reportRepository.getTeamActivity(companyId);

        List<TeamActivityReport> result =
                new ArrayList<>();

        for (Object[] row : rows) {

            Integer totalEmployees = toInteger(row[2]);
            Integer activeEmployees = toInteger(row[3]);
            Integer inactiveEmployees = toInteger(row[4]);
            Integer totalTasks = toInteger(row[5]);
            Integer completedTasks = toInteger(row[6]);

            Double completionPercentage = totalTasks == 0
                    ? 0.0
                    : completedTasks * 100.0 / totalTasks;

            result.add(new TeamActivityReport(
                    (Long) row[0],
                    toStringValue(row[1]),
                    totalEmployees,
                    activeEmployees,
                    inactiveEmployees,
                    totalTasks,
                    completedTasks,
                    completionPercentage
            ));
        }

        return result;
    }


    // ==========================================
    // DATE VALIDATION
    // ==========================================

    private void validateDateRange(
            LocalDate startDate,
            LocalDate endDate) {

        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException(
                    "Start date and end date are required");
        }

        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                    "Start date cannot be after end date");
        }
    }
}