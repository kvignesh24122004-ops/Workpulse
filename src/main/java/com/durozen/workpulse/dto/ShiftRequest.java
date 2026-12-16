package com.durozen.workpulse.dto;

import jakarta.validation.constraints.*;
import java.time.LocalTime;

public record ShiftRequest(

        @NotBlank(message = "Shift name is required")
        @Size(max = 100)
        String shiftName,

        @NotNull(message = "Start time is required")
        LocalTime startTime,

        @NotNull(message = "End time is required")
        LocalTime endTime,

        @NotNull(message = "Grace period minutes is required")
        @Min(0)
        @Max(180)
        Integer gracePeriodMinutes,

        @NotNull(message = "Required work minutes is required")
        @Min(60)
        @Max(1440)
        Integer requiredWorkMinutes,

        Boolean active

) {}