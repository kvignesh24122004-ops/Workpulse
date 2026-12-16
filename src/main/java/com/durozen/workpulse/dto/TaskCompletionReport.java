
package com.durozen.workpulse.dto;

public record TaskCompletionReport(
        Long taskId,
        String taskTitle,
        String employeeName,
        String projectName,
        String taskStatus,
        Integer progress,
        String priority
) {}
