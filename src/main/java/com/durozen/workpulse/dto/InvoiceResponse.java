package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Invoice;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record InvoiceResponse(

        Long invoiceId,
        String invoiceNumber,
        Long companyId,
        Long subscriptionId,
        LocalDate invoiceDate,
        LocalDate dueDate,
        String billingName,
        String gstin,
        String billingAddress,
        String placeOfSupply,
        BigDecimal taxableAmount,
        BigDecimal cgstAmount,
        BigDecimal sgstAmount,
        BigDecimal igstAmount,
        BigDecimal totalTax,
        BigDecimal totalAmount,
        String currency,
        Invoice.InvoiceStatus status,
        LocalDateTime createdAt

) {}