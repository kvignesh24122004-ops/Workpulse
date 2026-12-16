package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Subscription;
import java.time.LocalDateTime;

public record SuperAdminCompanyResponse(

        Long companyId,
        String companyName,
        String email,
        String phone,
        String city,
        String state,
        String country,
        LocalDateTime createdAt,
        long activeEmployees,
        Long subscriptionId,
        String planName,
        String planCode,
        Subscription.SubscriptionStatus subscriptionStatus,
        Subscription.BillingCycle billingCycle,
        LocalDateTime subscriptionEndDate

) {}