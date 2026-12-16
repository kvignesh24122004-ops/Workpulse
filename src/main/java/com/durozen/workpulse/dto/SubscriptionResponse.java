
package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Subscription;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record SubscriptionResponse(

        Long subscriptionId,

        Long companyId,

        Long planId,

        String planName,

        Subscription.SubscriptionStatus status,

        Subscription.BillingCycle billingCycle,

        BigDecimal monthlyPrice,

        BigDecimal annualPrice,

        String currency,

        LocalDateTime startDate,

        LocalDateTime endDate,

        LocalDateTime trialStartDate,

        LocalDateTime trialEndDate,

        Boolean autoRenew

) {}
