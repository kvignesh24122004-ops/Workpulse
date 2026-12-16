package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class SuperAdminService {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final InvoiceRepository invoiceRepository;

    public SuperAdminService(
            CompanyRepository companyRepository,
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            PlanRepository planRepository,
            SubscriptionRepository subscriptionRepository,
            InvoiceRepository invoiceRepository) {

        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.invoiceRepository = invoiceRepository;
    }

    // 1. PLATFORM SAAS METRICS & OVERVIEW
    @Transactional(readOnly = true)
    public PlatformStatsResponse getPlatformStats() {
        long totalCompanies = companyRepository.count();
        long totalUsers = userRepository.count();
        long totalActiveEmployees = employeeRepository.findAll().stream()
                .filter(e -> "ACTIVE".equalsIgnoreCase(e.getStatus()))
                .count();

        List<Subscription> allSubscriptions = subscriptionRepository.findAll();
        long activeSubs = allSubscriptions.stream()
                .filter(s -> s.getStatus() == Subscription.SubscriptionStatus.ACTIVE)
                .count();
        long trialSubs = allSubscriptions.stream()
                .filter(s -> s.getStatus() == Subscription.SubscriptionStatus.TRIAL)
                .count();
        long expiredOrCancelled = allSubscriptions.stream()
                .filter(s -> s.getStatus() == Subscription.SubscriptionStatus.EXPIRED
                        || s.getStatus() == Subscription.SubscriptionStatus.CANCELLED
                        || s.getStatus() == Subscription.SubscriptionStatus.PAST_DUE)
                .count();

        List<Invoice> paidInvoices = invoiceRepository.findAll().stream()
                .filter(inv -> inv.getStatus() == Invoice.InvoiceStatus.PAID)
                .toList();

        BigDecimal totalRevenue = paidInvoices.stream()
                .map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new PlatformStatsResponse(
                totalCompanies,
                totalUsers,
                totalActiveEmployees,
                activeSubs,
                trialSubs,
                expiredOrCancelled,
                paidInvoices.size(),
                totalRevenue,
                "INR"
        );
    }

    // 2. LIST ALL REGISTERED COMPANIES WITH SUBSCRIPTION & EMPLOYEE COUNTS
    @Transactional(readOnly = true)
    public List<SuperAdminCompanyResponse> getAllCompanies() {
        return companyRepository.findAll().stream()
                .map(company -> {
                    long activeEmps = employeeRepository.countByCompany_IdAndStatus(
                            company.getId(), "ACTIVE");

                    Subscription sub = subscriptionRepository
                            .findTopByCompanyIdOrderByIdDesc(company.getId())
                            .orElse(null);

                    return new SuperAdminCompanyResponse(
                            company.getId(),
                            company.getCompanyName(),
                            company.getEmail(),
                            company.getPhone(),
                            company.getCity(),
                            company.getState(),
                            company.getCountry(),
                            company.getCreatedAt(),
                            activeEmps,
                            sub != null ? sub.getId() : null,
                            sub != null && sub.getPlan() != null ? sub.getPlan().getPlanName() : "NONE",
                            sub != null && sub.getPlan() != null ? sub.getPlan().getPlanCode() : "NONE",
                            sub != null ? sub.getStatus() : null,
                            sub != null ? sub.getBillingCycle() : null,
                            sub != null ? sub.getEndDate() : null
                    );
                })
                .toList();
    }

    // 3. OVERRIDE / EXTEND / SUSPEND A COMPANY SUBSCRIPTION
    @Transactional
    public SuperAdminCompanyResponse overrideCompanySubscription(
            Long companyId,
            CompanySubscriptionOverrideRequest request) {

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Company not found"));

        Plan plan = planRepository.findById(request.planId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subscription plan not found"));

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime endDate = (request.status() == Subscription.SubscriptionStatus.EXPIRED)
                ? now.minusMinutes(1)
                : now.plusDays(request.durationDays());

        Subscription sub = subscriptionRepository
                .findTopByCompanyIdOrderByIdDesc(companyId)
                .orElseGet(() -> {
                    Subscription s = new Subscription();
                    s.setCompanyId(companyId);
                    s.setAutoRenew(false);
                    return s;
                });

        sub.setPlan(plan);
        sub.setStatus(request.status());
        sub.setBillingCycle(request.billingCycle());
        sub.setStartDate(now);
        sub.setEndDate(endDate);

        if (request.status() == Subscription.SubscriptionStatus.TRIAL) {
            sub.setTrialStartDate(now);
            sub.setTrialEndDate(endDate);
        } else {
            sub.setTrialStartDate(null);
            sub.setTrialEndDate(null);
        }

        Subscription savedSub = subscriptionRepository.save(sub);
        long activeEmps = employeeRepository.countByCompany_IdAndStatus(companyId, "ACTIVE");

        return new SuperAdminCompanyResponse(
                company.getId(),
                company.getCompanyName(),
                company.getEmail(),
                company.getPhone(),
                company.getCity(),
                company.getState(),
                company.getCountry(),
                company.getCreatedAt(),
                activeEmps,
                savedSub.getId(),
                plan.getPlanName(),
                plan.getPlanCode(),
                savedSub.getStatus(),
                savedSub.getBillingCycle(),
                savedSub.getEndDate()
        );
    }

    // 4. LIST ALL SUBSCRIPTION PLANS (INCLUDING INACTIVE)
    @Transactional(readOnly = true)
    public List<Plan> getAllPlans() {
        return planRepository.findAll();
    }

    // 5. CREATE NEW SUBSCRIPTION PLAN (Uses your existing 8-field PlanRequest)
    @Transactional
    public Plan createPlan(PlanRequest request) {
        String normalizedCode = request.planCode().trim().toUpperCase(Locale.ROOT);

        boolean codeExists = planRepository.findAll().stream()
                .anyMatch(p -> normalizedCode.equalsIgnoreCase(p.getPlanCode()));
        if (codeExists) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Plan code already exists: " + normalizedCode);
        }

        Plan plan = new Plan();
        applyPlanRequest(plan, request, normalizedCode);
        plan.setAttendanceEnabled(true);
        plan.setReportsEnabled(true);
        plan.setReportExportEnabled(true);
        plan.setActive(true);
        return planRepository.save(plan);
    }

    // 6. UPDATE EXISTING SUBSCRIPTION PLAN
    @Transactional
    public Plan updatePlan(Long planId, PlanRequest request) {
        Plan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subscription plan not found"));

        String normalizedCode = request.planCode().trim().toUpperCase(Locale.ROOT);

        boolean duplicateCode = planRepository.findAll().stream()
                .anyMatch(p -> !p.getId().equals(planId)
                        && normalizedCode.equalsIgnoreCase(p.getPlanCode()));
        if (duplicateCode) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Another plan already uses code: " + normalizedCode);
        }

        applyPlanRequest(plan, request, normalizedCode);
        return planRepository.save(plan);
    }

    // 7. TOGGLE PLAN ACTIVE / INACTIVE STATUS
    @Transactional
    public Plan togglePlanStatus(Long planId, boolean active) {
        Plan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subscription plan not found"));

        plan.setActive(active);
        return planRepository.save(plan);
    }

    // 8. TOGGLE PLAN FEATURE FLAGS (Attendance, Reports, Report Exports)
    @Transactional
    public Plan updatePlanFeatures(
            Long planId,
            Boolean attendanceEnabled,
            Boolean reportsEnabled,
            Boolean reportExportEnabled) {

        Plan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subscription plan not found"));

        if (attendanceEnabled != null) {
            plan.setAttendanceEnabled(attendanceEnabled);
        }
        if (reportsEnabled != null) {
            plan.setReportsEnabled(reportsEnabled);
        }
        if (reportExportEnabled != null) {
            plan.setReportExportEnabled(reportExportEnabled);
        }

        return planRepository.save(plan);
    }

    private void applyPlanRequest(Plan plan, PlanRequest request, String normalizedCode) {
        plan.setPlanName(request.planName().trim());
        plan.setPlanCode(normalizedCode);
        plan.setDescription(request.description());
        plan.setMonthlyPrice(request.monthlyPrice());
        plan.setAnnualPrice(request.annualPrice());
        plan.setCurrency(request.currency().trim().toUpperCase(Locale.ROOT));
        plan.setEmployeeLimit(request.employeeLimit());
        plan.setTrialDays(request.trialDays());
    }
}