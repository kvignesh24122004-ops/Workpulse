package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Subscription;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CompanySubscriptionOverrideRequest(

        @NotNull(message = "Plan ID is required")
        @Positive
        Long planId,

        @NotNull(message = "Subscription status is required")
        Subscription.SubscriptionStatus status,

        @NotNull(message = "Billing cycle is required")
        Subscription.BillingCycle billingCycle,

        @NotNull(message = "Duration in days is required")
        @Positive
        Integer durationDays

) {}