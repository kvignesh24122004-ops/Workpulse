package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Payment;
import com.durozen.workpulse.entity.Subscription;

import java.math.BigDecimal;

public record PaymentOrderResponse(

        Long paymentId,
        Long companyId,
        Long subscriptionId,
        Long planId,
        String planName,
        Subscription.BillingCycle billingCycle,
        String paymentGateway,
        String gatewayOrderId,
        BigDecimal taxableAmount,
        BigDecimal gstAmount,
        BigDecimal totalAmount,
        String currency,
        Payment.PaymentStatus status

) {}