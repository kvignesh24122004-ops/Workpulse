package com.durozen.workpulse.dto;

import java.math.BigDecimal;

public record PlatformStatsResponse(

        long totalCompanies,
        long totalUsers,
        long totalActiveEmployees,
        long activeSubscriptions,
        long trialSubscriptions,
        long expiredOrCancelledSubscriptions,
        long paidInvoicesCount,
        BigDecimal totalGrossRevenue,
        String currency

) {}