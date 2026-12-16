
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record WorkReportRequest(

        @NotNull
        LocalDate reportDate,

        @NotBlank
        @Size(max = 10000)
        String completedTasks,

        @NotBlank
        @Size(max = 10000)
        String workSummary,

        @Size(max = 10000)
        String pendingTasks,

        @Size(max = 10000)
        String issuesBlockers,

        @Size(max = 10000)
        String nextDayPlan

) {}
