
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.*;

public record LeaveTypeRequest(

        @NotBlank
        @Size(max = 100)
        String name,

        String description,

        @NotNull
        @Min(0)
        Integer annualEntitlement,

        @NotNull
        Boolean paidLeave

) {}
