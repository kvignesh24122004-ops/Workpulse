
package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Subscription;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record TrialRequest(

        @NotNull(message = "Company ID is required")
        @Positive(message = "Company ID must be positive")
        Long companyId,

        @NotNull(message = "Plan ID is required")
        @Positive(message = "Plan ID must be positive")
        Long planId,

        @NotNull(message = "Billing cycle is required")
        Subscription.BillingCycle billingCycle

) {}
