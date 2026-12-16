package com.durozen.workpulse.controller;

import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.ReportService;
import com.durozen.workpulse.service.SubscriptionAccessService;
import com.durozen.workpulse.util.PdfReportGenerator;
import com.durozen.workpulse.util.ExcelReportGenerator;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/reports/export")
public class ReportExportController {

    private final ReportService reportService;
    private final PdfReportGenerator pdfGenerator;
    private final ExcelReportGenerator excelGenerator;
    private final SubscriptionAccessService subscriptionAccessService;

    public ReportExportController(
            ReportService reportService,
            PdfReportGenerator pdfGenerator,
            ExcelReportGenerator excelGenerator,
            SubscriptionAccessService subscriptionAccessService) {

        this.reportService = reportService;
        this.pdfGenerator = pdfGenerator;
        this.excelGenerator = excelGenerator;
        this.subscriptionAccessService = subscriptionAccessService;
    }

    @GetMapping("/{reportType}")
    public ResponseEntity<byte[]> exportReport(

            @PathVariable String reportType,

            @RequestParam String format,

            @RequestParam(required = false)
            LocalDate date,

            @RequestParam(required = false)
            Integer year,

            @RequestParam(required = false)
            Integer month,

            @RequestParam(required = false)
            LocalDate startDate,

            @RequestParam(required = false)
            LocalDate endDate,

            @AuthenticationPrincipal
            WorkpulseUserDetails user
    ) throws Exception {

        Long companyId = user.getCompanyId();

        // STEP 14.8.5: Validate PDF/Excel export access on plan
        subscriptionAccessService.validateReportExportAccess(companyId);

        String type = reportType.toLowerCase(Locale.ROOT);
        String fileFormat = format.toLowerCase(Locale.ROOT);

        List<?> data;

        switch (type) {

            case "daily-attendance" -> {

                if (date == null) {
                    throw new IllegalArgumentException(
                            "Date is required"
                    );
                }

                data = reportService.getDailyAttendance(
                        companyId, date
                );
            }

            case "monthly-attendance" -> {

                if (year == null || month == null) {
                    throw new IllegalArgumentException(
                            "Year and month are required"
                    );
                }

                data = reportService.getMonthlyAttendance(
                        companyId, year, month
                );
            }

            case "working-hours" -> {

                data = reportService.getWorkingHours(
                        companyId, startDate, endDate
                );
            }

            case "tasks" -> {

                data = reportService.getTaskCompletion(
                        companyId
                );
            }

            case "projects" -> {

                data = reportService.getProjectProgress(
                        companyId
                );
            }

            case "leaves" -> {

                data = reportService.getLeaveSummary(
                        companyId
                );
            }

            case "teams" -> {
                data = reportService.getTeamActivity(companyId);
            }

            default -> throw new IllegalArgumentException(
                    "Unsupported report type: " + reportType
            );
        }

        String fileName = "workpulse-" + type;

        byte[] file;
        MediaType contentType;

        if ("pdf".equals(fileFormat)) {

            file = pdfGenerator.generatePdf(
                    type, data
            );

            contentType = MediaType.APPLICATION_PDF;

            fileName += ".pdf";

        } else if ("excel".equals(fileFormat)) {

            file = excelGenerator.generateExcel(
                    type, data
            );

            contentType = MediaType.parseMediaType(
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            );

            fileName += ".xlsx";

        } else {

            throw new IllegalArgumentException(
                    "Format must be pdf or excel"
            );
        }

        return ResponseEntity.ok()
                .contentType(contentType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + fileName + "\""
                )
                .body(file);
    }
}