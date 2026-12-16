
package com.durozen.workpulse.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PlanResponse(

        Long id,

        String planName,

        String planCode,

        String description,

        BigDecimal monthlyPrice,

        BigDecimal annualPrice,

        String currency,

        Integer employeeLimit,

        Integer trialDays,

        Boolean active,

        LocalDateTime createdAt,

        LocalDateTime updatedAt

) {}
