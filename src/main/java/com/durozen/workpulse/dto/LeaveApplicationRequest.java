
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record LeaveApplicationRequest(

        @NotNull
        Long leaveTypeId,

        @NotNull
        LocalDate startDate,

        @NotNull
        LocalDate endDate,

        @NotBlank
        @Size(max = 3000)
        String reason

) {}
