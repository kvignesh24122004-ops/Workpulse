
package com.durozen.workpulse.service;

import com.durozen.workpulse.entity.Subscription;
import com.durozen.workpulse.repository.SubscriptionRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class SubscriptionExpiryScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    SubscriptionExpiryScheduler.class
            );

    private final SubscriptionRepository subscriptionRepository;
    private final TrialService trialService;

    public SubscriptionExpiryScheduler(
            SubscriptionRepository subscriptionRepository,
            TrialService trialService) {

        this.subscriptionRepository = subscriptionRepository;
        this.trialService = trialService;
    }

    // Run every day at 1:00 AM
    @Scheduled(cron = "0 0 1 * * *")
    public void processSubscriptionExpiry() {

        int expiredTrials = trialService.expireTrials();

        int expiredSubscriptions = expirePaidSubscriptions();

        logger.info(
                "Expiry job completed. Trials: {}, Paid subscriptions: {}",
                expiredTrials,
                expiredSubscriptions
        );
    }



    @Transactional
    public int expirePaidSubscriptions() {

        LocalDateTime now = LocalDateTime.now();

        List<Subscription> expiredSubscriptions =
                subscriptionRepository
                        .findByStatusAndEndDateLessThanEqual(
                                Subscription.SubscriptionStatus.ACTIVE,
                                now
                        );

        for (Subscription subscription : expiredSubscriptions) {

            subscription.setStatus(
                    Subscription.SubscriptionStatus.EXPIRED
            );

            subscription.setAutoRenew(false);
        }

        subscriptionRepository.saveAll(expiredSubscriptions);

        return expiredSubscriptions.size();
    }
}
