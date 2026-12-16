package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.PlanChangeRequest;
import com.durozen.workpulse.dto.SubscriptionRequest;
import com.durozen.workpulse.dto.SubscriptionResponse;

import com.durozen.workpulse.entity.Plan;
import com.durozen.workpulse.entity.Subscription;

import com.durozen.workpulse.repository.EmployeeRepository;
import com.durozen.workpulse.repository.PlanRepository;
import com.durozen.workpulse.repository.SubscriptionRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;
    private final PlanRepository planRepository;
    private final EmployeeRepository employeeRepository;

    public SubscriptionService(
            SubscriptionRepository subscriptionRepository,
            PlanRepository planRepository,
            EmployeeRepository employeeRepository) {

        this.subscriptionRepository = subscriptionRepository;
        this.planRepository = planRepository;
        this.employeeRepository = employeeRepository;
    }

    // 1. ASSIGN SUBSCRIPTION
    @Transactional
    public SubscriptionResponse assignSubscription(
            SubscriptionRequest request) {

        Long companyId = request.companyId();

        boolean alreadySubscribed =
                subscriptionRepository.existsByCompanyIdAndStatusIn(
                        companyId,
                        List.of(
                                Subscription.SubscriptionStatus.ACTIVE,
                                Subscription.SubscriptionStatus.TRIAL
                        )
                );

        if (alreadySubscribed) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Company already has an active subscription"
            );
        }

        Plan plan = planRepository.findById(request.planId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Subscription plan not found"
                        )
                );

        if (!Boolean.TRUE.equals(plan.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected plan is inactive"
            );
        }

        LocalDateTime startDate = LocalDateTime.now();
        LocalDateTime endDate = calculateEndDate(startDate, request.billingCycle());

        Subscription subscription = new Subscription();

        subscription.setCompanyId(companyId);
        subscription.setPlan(plan);
        subscription.setBillingCycle(request.billingCycle());
        subscription.setStatus(Subscription.SubscriptionStatus.ACTIVE);
        subscription.setStartDate(startDate);
        subscription.setEndDate(endDate);
        subscription.setTrialStartDate(null);
        subscription.setTrialEndDate(null);
        subscription.setAutoRenew(false);

        Subscription saved = subscriptionRepository.save(subscription);

        return mapToResponse(saved);
    }

    // 2. GET CURRENT SUBSCRIPTION
    @Transactional(readOnly = true)
    public SubscriptionResponse getCurrentSubscription(
            Long companyId) {

        Subscription subscription =
                subscriptionRepository
                        .findFirstByCompanyIdAndStatusInOrderByCreatedAtDesc(
                                companyId,
                                List.of(
                                        Subscription.SubscriptionStatus.ACTIVE,
                                        Subscription.SubscriptionStatus.TRIAL
                                )
                        )
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "No active subscription found"
                                )
                        );

        return mapToResponse(subscription);
    }

    // 3. GET SUBSCRIPTION HISTORY
    @Transactional(readOnly = true)
    public List<SubscriptionResponse> getSubscriptionHistory(
            Long companyId) {

        return subscriptionRepository
                .findByCompanyId(companyId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // 4. CANCEL SUBSCRIPTION
    @Transactional
    public SubscriptionResponse cancelSubscription(
            Long subscriptionId) {

        Subscription subscription =
                subscriptionRepository.findById(subscriptionId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Subscription not found"
                                )
                        );

        if (subscription.getStatus() !=
                Subscription.SubscriptionStatus.ACTIVE &&
                subscription.getStatus() !=
                        Subscription.SubscriptionStatus.TRIAL) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Subscription cannot be cancelled"
            );
        }

        subscription.setStatus(
                Subscription.SubscriptionStatus.CANCELLED
        );

        subscription.setAutoRenew(false);

        return mapToResponse(
                subscriptionRepository.save(subscription)
        );
    }

    // 5. RENEW SUBSCRIPTION
    @Transactional
    public SubscriptionResponse renewSubscription(
            Long subscriptionId) {

        Subscription subscription =
                subscriptionRepository.findById(subscriptionId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Subscription not found"
                                )
                        );

        if (subscription.getStatus() !=
                Subscription.SubscriptionStatus.EXPIRED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only expired subscriptions can be renewed"
            );
        }

        LocalDateTime newStartDate = LocalDateTime.now();
        LocalDateTime newEndDate = calculateEndDate(
                newStartDate,
                subscription.getBillingCycle()
        );

        subscription.setStartDate(newStartDate);
        subscription.setEndDate(newEndDate);
        subscription.setStatus(Subscription.SubscriptionStatus.ACTIVE);
        subscription.setAutoRenew(false);

        return mapToResponse(
                subscriptionRepository.save(subscription)
        );
    }

    // 6. STEP 14.8.6A: UPGRADE PLAN
    @Transactional
    public SubscriptionResponse upgradePlan(
            Long companyId,
            PlanChangeRequest request) {

        Subscription currentSubscription = getActiveSubscriptionForChange(companyId);
        Plan currentPlan = currentSubscription.getPlan();

        Plan targetPlan = getValidTargetPlan(request.targetPlanId());

        if (currentPlan.getId().equals(targetPlan.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company is already subscribed to the " + targetPlan.getPlanName() + " plan"
            );
        }

        boolean isHigherTier =
                targetPlan.getMonthlyPrice().compareTo(currentPlan.getMonthlyPrice()) > 0
                        || targetPlan.getEmployeeLimit() > currentPlan.getEmployeeLimit();

        if (!isHigherTier) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected plan is not an upgrade from " + currentPlan.getPlanName()
                            + ". Use the downgrade endpoint instead."
            );
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime newEndDate = calculateEndDate(now, request.billingCycle());

        currentSubscription.setPlan(targetPlan);
        currentSubscription.setBillingCycle(request.billingCycle());
        currentSubscription.setStatus(Subscription.SubscriptionStatus.ACTIVE);
        currentSubscription.setStartDate(now);
        currentSubscription.setEndDate(newEndDate);
        currentSubscription.setTrialStartDate(null);
        currentSubscription.setTrialEndDate(null);

        return mapToResponse(subscriptionRepository.save(currentSubscription));
    }

    // 7. STEP 14.8.6B: DOWNGRADE PLAN WITH RESOURCE RESTRICTIONS
    @Transactional
    public SubscriptionResponse downgradePlan(
            Long companyId,
            PlanChangeRequest request) {

        Subscription currentSubscription = getActiveSubscriptionForChange(companyId);
        Plan currentPlan = currentSubscription.getPlan();

        Plan targetPlan = getValidTargetPlan(request.targetPlanId());

        if (currentPlan.getId().equals(targetPlan.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company is already subscribed to the " + targetPlan.getPlanName() + " plan"
            );
        }

        boolean isLowerTier =
                targetPlan.getMonthlyPrice().compareTo(currentPlan.getMonthlyPrice()) < 0
                        || targetPlan.getEmployeeLimit() < currentPlan.getEmployeeLimit();

        if (!isLowerTier) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected plan is not a downgrade from " + currentPlan.getPlanName()
                            + ". Use the upgrade endpoint instead."
            );
        }

        // Enforce active employee limit restriction before allowing downgrade
        long activeEmployees = employeeRepository.countByCompany_IdAndStatus(
                companyId,
                "ACTIVE"
        );

        if (activeEmployees > targetPlan.getEmployeeLimit()) {
            long excessCount = activeEmployees - targetPlan.getEmployeeLimit();
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot downgrade to " + targetPlan.getPlanName()
                            + " (limit: " + targetPlan.getEmployeeLimit()
                            + " employees). You currently have " + activeEmployees
                            + " active employees. Please deactivate at least "
                            + excessCount + " employee(s) first."
            );
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime newEndDate = calculateEndDate(now, request.billingCycle());

        currentSubscription.setPlan(targetPlan);
        currentSubscription.setBillingCycle(request.billingCycle());
        currentSubscription.setStatus(Subscription.SubscriptionStatus.ACTIVE);
        currentSubscription.setStartDate(now);
        currentSubscription.setEndDate(newEndDate);
        currentSubscription.setTrialStartDate(null);
        currentSubscription.setTrialEndDate(null);

        return mapToResponse(subscriptionRepository.save(currentSubscription));
    }

    // HELPER: Fetch active/trial subscription for plan change
    private Subscription getActiveSubscriptionForChange(Long companyId) {
        if (companyId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company ID is required"
            );
        }

        return subscriptionRepository
                .findFirstByCompanyIdAndStatusInOrderByCreatedAtDesc(
                        companyId,
                        List.of(
                                Subscription.SubscriptionStatus.ACTIVE,
                                Subscription.SubscriptionStatus.TRIAL,
                                Subscription.SubscriptionStatus.PAST_DUE
                        )
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "No active subscription found to change plan"
                        )
                );
    }

    // HELPER: Validate target plan exists and is active
    private Plan getValidTargetPlan(Long planId) {
        Plan plan = planRepository.findById(planId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Target subscription plan not found"
                        )
                );

        if (!Boolean.TRUE.equals(plan.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Target plan is currently inactive"
            );
        }

        return plan;
    }

    // HELPER: Calculate billing end date
    private LocalDateTime calculateEndDate(
            LocalDateTime startDate,
            Subscription.BillingCycle billingCycle) {

        if (billingCycle == Subscription.BillingCycle.MONTHLY) {
            return startDate.plusMonths(1);
        } else if (billingCycle == Subscription.BillingCycle.YEARLY) {
            return startDate.plusYears(1);
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid billing cycle"
            );
        }
    }

    // 8. RESPONSE MAPPING
    private SubscriptionResponse mapToResponse(
            Subscription subscription) {

        Plan plan = subscription.getPlan();

        return new SubscriptionResponse(
                subscription.getId(),
                subscription.getCompanyId(),
                plan.getId(),
                plan.getPlanName(),
                subscription.getStatus(),
                subscription.getBillingCycle(),
                plan.getMonthlyPrice(),
                plan.getAnnualPrice(),
                plan.getCurrency(),
                subscription.getStartDate(),
                subscription.getEndDate(),
                subscription.getTrialStartDate(),
                subscription.getTrialEndDate(),
                subscription.getAutoRenew()
        );
    }
}