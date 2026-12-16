
package com.durozen.workpulse.dto;

public record MonthlyAttendanceReport(
        Long employeeId,
        String employeeName,
        Integer totalWorkingDays,
        Integer presentDays,
        Integer absentDays,
        Integer lateDays,
        Integer leaveDays,
        Double totalWorkingHours
) {}
