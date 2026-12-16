package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;

public record PaymentVerifyRequest(

        @NotBlank(message = "Gateway order ID is required")
        String gatewayOrderId,

        @NotBlank(message = "Gateway payment ID is required")
        String gatewayPaymentId,

        String signature,

        String gstin

) {}