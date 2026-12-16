
package com.durozen.workpulse.dto;

import java.time.LocalDate;

public record ProjectProgressReport(
        Long projectId,
        String projectName,
        LocalDate startDate,
        LocalDate deadline,
        Integer totalTasks,
        Integer completedTasks,
        Integer pendingTasks,
        Double progressPercentage,
        String projectStatus
) {}
