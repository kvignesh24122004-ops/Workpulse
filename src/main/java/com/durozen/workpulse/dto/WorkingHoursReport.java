
package com.durozen.workpulse.dto;

public record WorkingHoursReport(
        Long employeeId,
        String employeeName,
        Double regularHours,
        Double overtimeHours,
        Double totalHours
) {}
