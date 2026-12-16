package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.repository.*;
import com.durozen.workpulse.util.GstInvoicePdfGenerator;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;
import java.util.UUID;

@Service
public class BillingService {

    private static final BigDecimal GST_TOTAL_RATE = new BigDecimal("18.00");
    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final String SELLER_STATE = "Tamil Nadu";

    private final CompanyRepository companyRepository;
    private final PlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;
    private final GstInvoicePdfGenerator invoicePdfGenerator;

    @Value("${workpulse.billing.default-gateway:RAZORPAY}")
    private String defaultGateway;

    public BillingService(
            CompanyRepository companyRepository,
            PlanRepository planRepository,
            SubscriptionRepository subscriptionRepository,
            PaymentRepository paymentRepository,
            InvoiceRepository invoiceRepository,
            GstInvoicePdfGenerator invoicePdfGenerator) {

        this.companyRepository = companyRepository;
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.paymentRepository = paymentRepository;
        this.invoiceRepository = invoiceRepository;
        this.invoicePdfGenerator = invoicePdfGenerator;
    }

    // 1. CREATE PAYMENT ORDER
    @Transactional
    public PaymentOrderResponse createPaymentOrder(
            Long companyId,
            PaymentOrderRequest request) {

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Company not found"));

        Plan plan = planRepository.findById(request.planId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subscription plan not found"));

        if (!Boolean.TRUE.equals(plan.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Selected plan is inactive");
        }

        BigDecimal taxableAmount = resolvePlanPrice(plan, request.billingCycle());
        BigDecimal gstAmount = taxableAmount.multiply(GST_TOTAL_RATE)
                .divide(HUNDRED, 2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = taxableAmount.add(gstAmount);

        Subscription subscription = subscriptionRepository
                .findTopByCompanyIdOrderByIdDesc(companyId)
                .orElseGet(() -> {
                    Subscription s = new Subscription();
                    s.setCompanyId(company.getId());
                    s.setPlan(plan);
                    s.setBillingCycle(request.billingCycle());
                    s.setStatus(Subscription.SubscriptionStatus.PAST_DUE);
                    s.setStartDate(LocalDateTime.now());
                    s.setEndDate(LocalDateTime.now());
                    s.setAutoRenew(false);
                    return subscriptionRepository.save(s);
                });

        String gateway = (request.paymentGateway() != null && !request.paymentGateway().isBlank())
                ? request.paymentGateway().trim().toUpperCase()
                : defaultGateway;

        String orderId = "ORD_" + companyId + "_" + UUID.randomUUID().toString()
                .replace("-", "").substring(0, 12).toUpperCase();

        Payment payment = new Payment();
        payment.setCompanyId(companyId);
        payment.setSubscription(subscription);
        payment.setAmount(totalAmount);
        payment.setCurrency(plan.getCurrency());
        payment.setPaymentGateway(gateway);
        payment.setGatewayOrderId(orderId);
        payment.setStatus(Payment.PaymentStatus.CREATED);
        payment.setFailureReason("PLAN:" + plan.getId() + "|CYCLE:" + request.billingCycle().name());

        Payment savedPayment = paymentRepository.save(payment);

        return new PaymentOrderResponse(
                savedPayment.getId(),
                companyId,
                subscription.getId(),
                plan.getId(),
                plan.getPlanName(),
                request.billingCycle(),
                savedPayment.getPaymentGateway(),
                savedPayment.getGatewayOrderId(),
                taxableAmount,
                gstAmount,
                totalAmount,
                savedPayment.getCurrency(),
                savedPayment.getStatus()
        );
    }

    // 2. RENEW CURRENT SUBSCRIPTION ORDER
    @Transactional
    public PaymentOrderResponse createRenewalOrder(
            Long companyId,
            String paymentGateway) {

        Subscription current = subscriptionRepository
                .findTopByCompanyIdOrderByIdDesc(companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No subscription found to renew"));

        PaymentOrderRequest renewalReq = new PaymentOrderRequest(
                current.getPlan().getId(),
                current.getBillingCycle(),
                paymentGateway,
                null
        );

        return createPaymentOrder(companyId, renewalReq);
    }

    // 3. VERIFY PAYMENT, EXTEND SUBSCRIPTION & GENERATE GST INVOICE
    @Transactional
    public InvoiceResponse verifyPaymentAndGenerateInvoice(
            Long companyId,
            PaymentVerifyRequest request) {

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Company not found"));

        Payment payment = paymentRepository.findByGatewayOrderId(request.gatewayOrderId().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment order not found"));

        if (!payment.getCompanyId().equals(companyId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Payment order does not belong to your company");
        }

        if (payment.getStatus() == Payment.PaymentStatus.SUCCESS) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Payment order has already been verified");
        }

        if (paymentRepository.findByGatewayPaymentId(request.gatewayPaymentId().trim()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Duplicate gateway payment ID");
        }

        Plan targetPlan = payment.getSubscription().getPlan();
        Subscription.BillingCycle cycle = payment.getSubscription().getBillingCycle();

        String meta = payment.getFailureReason();
        if (meta != null && meta.startsWith("PLAN:")) {
            String[] parts = meta.split("\\|");
            Long targetPlanId = Long.parseLong(parts[0].replace("PLAN:", ""));
            cycle = Subscription.BillingCycle.valueOf(parts[1].replace("CYCLE:", ""));
            targetPlan = planRepository.findById(targetPlanId).orElse(targetPlan);
        }

        LocalDateTime now = LocalDateTime.now();
        payment.setGatewayPaymentId(request.gatewayPaymentId().trim());
        payment.setStatus(Payment.PaymentStatus.SUCCESS);
        payment.setPaidAt(now);
        payment.setFailureReason(null);
        paymentRepository.save(payment);

        // Activate or extend subscription
        Subscription subscription = payment.getSubscription();
        LocalDateTime baseStart = (subscription.getEndDate() != null
                && subscription.getEndDate().isAfter(now)
                && subscription.getPlan().getId().equals(targetPlan.getId()))
                ? subscription.getEndDate()
                : now;

        LocalDateTime newEndDate = (cycle == Subscription.BillingCycle.YEARLY)
                ? baseStart.plusYears(1)
                : baseStart.plusMonths(1);

        if (subscription.getStartDate() == null || !baseStart.equals(subscription.getEndDate())) {
            subscription.setStartDate(now);
        }
        subscription.setPlan(targetPlan);
        subscription.setBillingCycle(cycle);
        subscription.setEndDate(newEndDate);
        subscription.setStatus(Subscription.SubscriptionStatus.ACTIVE);
        subscription.setTrialStartDate(null);
        subscription.setTrialEndDate(null);
        subscriptionRepository.save(subscription);

        // GST Calculation (Tamil Nadu = 9% CGST + 9% SGST; Other states = 18% IGST)
        BigDecimal taxableAmount = resolvePlanPrice(targetPlan, cycle);
        BigDecimal totalTax = payment.getAmount().subtract(taxableAmount);

        String state = company.getState() != null ? company.getState().trim() : "Tamil Nadu";
        boolean isIntraState = SELLER_STATE.equalsIgnoreCase(state);

        String formattedAddress = String.join(", ",
                java.util.stream.Stream.of(
                                company.getAddress(),
                                company.getCity(),
                                company.getState(),
                                company.getCountry()
                        )
                        .filter(s -> s != null && !s.isBlank())
                        .toList()
        );

        Invoice invoice = new Invoice();
        invoice.setCompanyId(company.getId());
        invoice.setSubscription(subscription);
        invoice.setInvoiceNumber(generateInvoiceNumber(payment.getId()));
        invoice.setInvoiceDate(LocalDate.now());
        invoice.setDueDate(LocalDate.now());
        invoice.setBillingName(company.getCompanyName());
        invoice.setGstin(request.gstin());
        invoice.setBillingAddress(formattedAddress);
        invoice.setPlaceOfSupply(state);
        invoice.setTaxableAmount(taxableAmount);

        if (isIntraState) {
            BigDecimal halfTax = totalTax.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
            invoice.setCgstAmount(halfTax);
            invoice.setSgstAmount(totalTax.subtract(halfTax));
            invoice.setIgstAmount(BigDecimal.ZERO);
        } else {
            invoice.setCgstAmount(BigDecimal.ZERO);
            invoice.setSgstAmount(BigDecimal.ZERO);
            invoice.setIgstAmount(totalTax);
        }

        invoice.setTotalTax(totalTax);
        invoice.setTotalAmount(payment.getAmount());
        invoice.setCurrency(payment.getCurrency());
        invoice.setStatus(Invoice.InvoiceStatus.PAID);

        Invoice savedInvoice = invoiceRepository.save(invoice);
        return mapToInvoiceResponse(savedInvoice);
    }

    // 4. LIST COMPANY INVOICES
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getCompanyInvoices(Long companyId) {
        return invoiceRepository.findByCompanyIdOrderByInvoiceDateDesc(companyId)
                .stream()
                .map(this::mapToInvoiceResponse)
                .toList();
    }

    // 5. DOWNLOAD GST INVOICE PDF
    @Transactional(readOnly = true)
    public byte[] downloadInvoicePdf(Long companyId, Long invoiceId) throws Exception {
        Invoice invoice = invoiceRepository.findByIdAndCompanyId(invoiceId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Invoice not found"));

        return invoicePdfGenerator.generateInvoicePdf(invoice);
    }

    private BigDecimal resolvePlanPrice(Plan plan, Subscription.BillingCycle cycle) {
        if (cycle == Subscription.BillingCycle.YEARLY) {
            if (plan.getAnnualPrice() == null || plan.getAnnualPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Annual pricing is not configured for this plan");
            }
            return plan.getAnnualPrice();
        }
        return plan.getMonthlyPrice();
    }

    private String generateInvoiceNumber(Long paymentId) {
        int year = Year.now().getValue();
        String base = String.format("DRZ-INV-%d-%05d", year, paymentId);
        if (invoiceRepository.existsByInvoiceNumber(base)) {
            return base + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        }
        return base;
    }

    private InvoiceResponse mapToInvoiceResponse(Invoice inv) {
        return new InvoiceResponse(
                inv.getId(),
                inv.getInvoiceNumber(),
                inv.getCompanyId(),
                inv.getSubscription().getId(),
                inv.getInvoiceDate(),
                inv.getDueDate(),
                inv.getBillingName(),
                inv.getGstin(),
                inv.getBillingAddress(),
                inv.getPlaceOfSupply(),
                inv.getTaxableAmount(),
                inv.getCgstAmount(),
                inv.getSgstAmount(),
                inv.getIgstAmount(),
                inv.getTotalTax(),
                inv.getTotalAmount(),
                inv.getCurrency(),
                inv.getStatus(),
                inv.getCreatedAt()
        );
    }
}