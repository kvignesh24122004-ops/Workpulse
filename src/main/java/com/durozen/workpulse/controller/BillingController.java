package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.BillingService;

import jakarta.validation.Valid;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    private final BillingService billingService;

    public BillingController(BillingService billingService) {
        this.billingService = billingService;
    }

    private Long requireCompanyAdmin(
            WorkpulseUserDetails user,
            Authentication authentication) {

        if (user == null || user.getCompanyId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Company account is required"
            );
        }

        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_COMPANY_ADMIN".equals(a.getAuthority())
                        || "ROLE_SUPER_ADMIN".equals(a.getAuthority()));

        if (!isAdmin) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Company Admin can manage billing and payments"
            );
        }

        return user.getCompanyId();
    }

    // 1. CREATE PAYMENT ORDER
    @PostMapping("/create-order")
    public ResponseEntity<PaymentOrderResponse> createOrder(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody PaymentOrderRequest request) {

        Long companyId = requireCompanyAdmin(user, authentication);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(billingService.createPaymentOrder(companyId, request));
    }

    // 2. CREATE RENEWAL PAYMENT ORDER
    @PostMapping("/renew")
    public ResponseEntity<PaymentOrderResponse> renewSubscription(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @RequestParam(required = false) String gateway) {

        Long companyId = requireCompanyAdmin(user, authentication);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(billingService.createRenewalOrder(companyId, gateway));
    }

    // 3. VERIFY PAYMENT & GENERATE GST INVOICE
    @PostMapping("/verify-payment")
    public ResponseEntity<InvoiceResponse> verifyPayment(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody PaymentVerifyRequest request) {

        Long companyId = requireCompanyAdmin(user, authentication);

        return ResponseEntity.ok(
                billingService.verifyPaymentAndGenerateInvoice(companyId, request)
        );
    }

    // 4. LIST COMPANY GST INVOICES
    @GetMapping("/invoices")
    public ResponseEntity<List<InvoiceResponse>> getInvoices(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        Long companyId = requireCompanyAdmin(user, authentication);

        return ResponseEntity.ok(
                billingService.getCompanyInvoices(companyId)
        );
    }

    // 5. DOWNLOAD GST INVOICE PDF
    @GetMapping("/invoices/{invoiceId}/pdf")
    public ResponseEntity<byte[]> downloadInvoicePdf(
            @PathVariable Long invoiceId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) throws Exception {

        Long companyId = requireCompanyAdmin(user, authentication);
        byte[] pdfBytes = billingService.downloadInvoicePdf(companyId, invoiceId);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"durozen-gst-invoice-" + invoiceId + ".pdf\""
                )
                .body(pdfBytes);
    }
}