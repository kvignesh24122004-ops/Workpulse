package com.durozen.workpulse.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record DailyAttendanceReport(
        Long employeeId,
        String employeeName,
        LocalDate attendanceDate,
        LocalDateTime clockIn,
        LocalDateTime clockOut,
        Double workingHours,
        Double overtimeHours,
        String attendanceStatus
) {}