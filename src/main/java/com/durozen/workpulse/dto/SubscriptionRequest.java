
package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Subscription;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record SubscriptionRequest(

        @NotNull(message = "Company ID is required")
        @Positive
        Long companyId,

        @NotNull(message = "Plan ID is required")
        @Positive
        Long planId,

        @NotNull(message = "Billing cycle is required")
        Subscription.BillingCycle billingCycle

) {}
