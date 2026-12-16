
package com.durozen.workpulse.service;

import com.durozen.workpulse.entity.Subscription;
import com.durozen.workpulse.repository.SubscriptionRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SubscriptionGracePeriodService {

    private final SubscriptionRepository subscriptionRepository;

    @Value("${workpulse.subscription.grace-period-days:7}")
    private int gracePeriodDays;

    public SubscriptionGracePeriodService(
            SubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    // STEP 1: MOVE EXPIRED ACTIVE SUBSCRIPTIONS TO PAST_DUE
    @Transactional
    public int markPastDueSubscriptions() {

        LocalDateTime now = LocalDateTime.now();

        List<Subscription> subscriptions =
                subscriptionRepository
                        .findByStatusAndEndDateLessThanEqual(
                                Subscription.SubscriptionStatus.ACTIVE,
                                now
                        );

        for (Subscription subscription : subscriptions) {

            subscription.setStatus(
                    Subscription.SubscriptionStatus.PAST_DUE
            );

            subscription.setAutoRenew(false);
        }

        subscriptionRepository.saveAll(subscriptions);

        return subscriptions.size();
    }

    // STEP 2: EXPIRE SUBSCRIPTIONS AFTER GRACE PERIOD
    @Transactional
    public int expirePastDueSubscriptions() {

        if (gracePeriodDays < 0) {
            throw new IllegalStateException(
                    "Grace period cannot be negative"
            );
        }

        LocalDateTime cutoff =
                LocalDateTime.now().minusDays(gracePeriodDays);

        List<Subscription> subscriptions =
                subscriptionRepository
                        .findByStatusAndEndDateLessThanEqual(
                                Subscription.SubscriptionStatus.PAST_DUE,
                                cutoff
                        );

        for (Subscription subscription : subscriptions) {

            subscription.setStatus(
                    Subscription.SubscriptionStatus.EXPIRED
            );

            subscription.setAutoRenew(false);
        }

        subscriptionRepository.saveAll(subscriptions);

        return subscriptions.size();
    }

    // STEP 3: CHECK GRACE PERIOD
    public long getRemainingGraceDays(
            Subscription subscription) {

        if (subscription.getEndDate() == null) {
            return 0;
        }

        LocalDateTime graceEnd =
                subscription.getEndDate()
                        .plusDays(gracePeriodDays);

        if (!graceEnd.isAfter(LocalDateTime.now())) {
            return 0;
        }

        return java.time.temporal.ChronoUnit.DAYS.between(
                LocalDateTime.now(),
                graceEnd
        );
    }
}
