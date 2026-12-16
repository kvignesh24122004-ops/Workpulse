
package com.durozen.workpulse.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class SubscriptionRenewalScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    SubscriptionRenewalScheduler.class
            );

    private final SubscriptionGracePeriodService gracePeriodService;
    private final TrialService trialService;

    public SubscriptionRenewalScheduler(
            SubscriptionGracePeriodService gracePeriodService,
            TrialService trialService) {

        this.gracePeriodService = gracePeriodService;
        this.trialService = trialService;
    }

    // RUN EVERY HOUR
    @Scheduled(cron = "0 0 * * * *")
    public void processSubscriptionStatus() {

        int expiredTrials =
                trialService.expireTrials();

        int pastDue =
                gracePeriodService.markPastDueSubscriptions();

        int expired =
                gracePeriodService.expirePastDueSubscriptions();

        logger.info(
                "Subscription processing completed. " +
                        "Trials expired: {}, Past due: {}, Fully expired: {}",
                expiredTrials,
                pastDue,
                expired
        );
    }
}
