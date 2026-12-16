
package com.durozen.workpulse.dto;

public record LeaveSummaryReport(
        Long employeeId,
        String employeeName,
        Integer totalLeaveApplications,
        Integer approvedLeaves,
        Integer rejectedLeaves,
        Integer pendingLeaves,
        Integer totalLeaveDays
) {}
