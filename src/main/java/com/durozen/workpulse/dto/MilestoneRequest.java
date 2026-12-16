
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record MilestoneRequest(

        @NotBlank
        String milestoneName,

        String description,

        @NotNull
        LocalDate targetDate

) {}
