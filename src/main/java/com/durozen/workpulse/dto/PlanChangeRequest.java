package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Subscription;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record PlanChangeRequest(

        @NotNull(message = "Target plan ID is required")
        @Positive(message = "Target plan ID must be positive")
        Long targetPlanId,

        @NotNull(message = "Billing cycle is required")
        Subscription.BillingCycle billingCycle

) {}