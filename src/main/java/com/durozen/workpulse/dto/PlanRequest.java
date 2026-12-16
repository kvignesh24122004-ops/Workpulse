
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record PlanRequest(

        @NotBlank(message = "Plan name is required")
        @Size(max = 100)
        String planName,

        @NotBlank(message = "Plan code is required")
        @Size(max = 50)
        @Pattern(
                regexp = "^[A-Z0-9_-]+$",
                message = "Plan code must contain uppercase letters, numbers, _ or -"
        )
        String planCode,

        @Size(max = 500)
        String description,

        @NotNull(message = "Monthly price is required")
        @DecimalMin(value = "0.00")
        @Digits(integer = 10, fraction = 2)
        BigDecimal monthlyPrice,

        @DecimalMin(value = "0.00")
        @Digits(integer = 10, fraction = 2)
        BigDecimal annualPrice,

        @NotBlank
        @Pattern(regexp = "^[A-Z]{3}$",
                message = "Currency must be a three-letter code")
        String currency,

        @NotNull
        @Min(value = 1, message = "Employee limit must be at least 1")
        Integer employeeLimit,

        @NotNull
        @Min(value = 0, message = "Trial days cannot be negative")
        Integer trialDays

) {}
