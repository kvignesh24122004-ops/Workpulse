
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.TrialRequest;
import com.durozen.workpulse.dto.TrialResponse;

import com.durozen.workpulse.entity.Plan;
import com.durozen.workpulse.entity.Subscription;

import com.durozen.workpulse.repository.PlanRepository;
import com.durozen.workpulse.repository.SubscriptionRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class TrialService {

    private final PlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;

    public TrialService(
            PlanRepository planRepository,
            SubscriptionRepository subscriptionRepository) {

        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
    }

    // START FREE TRIAL
    @Transactional
    public TrialResponse startTrial(TrialRequest request) {

        Long companyId = request.companyId();

        // 1. Check previous trial
        boolean alreadyUsedTrial =
                subscriptionRepository
                        .existsByCompanyIdAndTrialStartDateIsNotNull(
                                companyId
                        );

        if (alreadyUsedTrial) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Company has already used its free trial"
            );
        }

        // 2. Check existing active or trial subscription
        boolean hasCurrentSubscription =
                subscriptionRepository.existsByCompanyIdAndStatusIn(
                        companyId,
                        List.of(
                                Subscription.SubscriptionStatus.ACTIVE,
                                Subscription.SubscriptionStatus.TRIAL
                        )
                );

        if (hasCurrentSubscription) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Company already has an active subscription"
            );
        }

        // 3. Find selected plan
        Plan plan = planRepository.findById(request.planId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Subscription plan not found"
                        )
                );

        // 4. Check plan availability
        if (!Boolean.TRUE.equals(plan.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected subscription plan is inactive"
            );
        }

        // 5. Check trial duration
        if (plan.getTrialDays() == null ||
                plan.getTrialDays() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Free trial is not available for this plan"
            );
        }

        // 6. Calculate trial dates
        LocalDateTime startDate = LocalDateTime.now();

        LocalDateTime endDate =
                startDate.plusDays(plan.getTrialDays());

        // 7. Create subscription
        Subscription subscription = new Subscription();

        subscription.setCompanyId(companyId);

        subscription.setPlan(plan);

        subscription.setStatus(
                Subscription.SubscriptionStatus.TRIAL
        );

        subscription.setBillingCycle(request.billingCycle());

        subscription.setStartDate(startDate);

        subscription.setEndDate(endDate);

        subscription.setTrialStartDate(startDate);

        subscription.setTrialEndDate(endDate);

        subscription.setAutoRenew(false);

        // 8. Save to MySQL
        Subscription savedSubscription =
                subscriptionRepository.save(subscription);

        // 9. Return response
        return mapToResponse(savedSubscription);
    }


    // EXPIRE COMPLETED TRIALS
    @Transactional
    public int expireTrials() {

        List<Subscription> expiredTrials =
                subscriptionRepository
                        .findByStatusAndTrialEndDateLessThanEqual(
                                Subscription.SubscriptionStatus.TRIAL,
                                LocalDateTime.now()
                        );

        for (Subscription subscription : expiredTrials) {

            subscription.setStatus(
                    Subscription.SubscriptionStatus.EXPIRED
            );
        }

        subscriptionRepository.saveAll(expiredTrials);

        return expiredTrials.size();
    }


    // GET TRIAL DETAILS
    @Transactional(readOnly = true)
    public TrialResponse getTrialDetails(Long companyId) {

        Subscription subscription =
                subscriptionRepository
                        .findFirstByCompanyIdAndStatusInOrderByCreatedAtDesc(
                                companyId,
                                List.of(
                                        Subscription.SubscriptionStatus.TRIAL,
                                        Subscription.SubscriptionStatus.ACTIVE,
                                        Subscription.SubscriptionStatus.EXPIRED
                                )
                        )
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "No subscription found for company"
                                )
                        );

        return mapToResponse(subscription);
    }

    // MAP RESPONSE
    private TrialResponse mapToResponse(
            Subscription subscription) {

        LocalDateTime now = LocalDateTime.now();

        long remainingDays = 0;

        if (subscription.getTrialEndDate() != null &&
                subscription.getTrialEndDate().isAfter(now)) {

            remainingDays = Math.max(
                    0,
                    ChronoUnit.DAYS.between(
                            now,
                            subscription.getTrialEndDate()
                    )
            );
        }

        return new TrialResponse(

                subscription.getId(),

                subscription.getCompanyId(),

                subscription.getPlan().getId(),

                subscription.getPlan().getPlanName(),

                subscription.getStatus(),

                subscription.getBillingCycle(),

                subscription.getTrialStartDate(),

                subscription.getTrialEndDate(),

                remainingDays,

                subscription.getStatus() ==
                        Subscription.SubscriptionStatus.TRIAL
                        ? "Free trial created successfully"
                        : "Subscription details retrieved successfully"
        );


    }
}
