
package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Subscription;

import java.time.LocalDateTime;

public record TrialResponse(

        Long subscriptionId,

        Long companyId,

        Long planId,

        String planName,

        Subscription.SubscriptionStatus status,

        Subscription.BillingCycle billingCycle,

        LocalDateTime trialStartDate,

        LocalDateTime trialEndDate,

        Long remainingDays,

        String message

) {}
