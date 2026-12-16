
package com.durozen.workpulse.dto;

public record TeamActivityReport(
        Long teamId,
        String teamName,
        Integer totalEmployees,
        Integer activeEmployees,
        Integer inactiveEmployees,
        Integer totalTasks,
        Integer completedTasks,
        Double completionPercentage
) {}
