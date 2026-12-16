
package com.durozen.workpulse.service;

import com.durozen.workpulse.entity.Subscription;
import com.durozen.workpulse.repository.SubscriptionRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class SubscriptionReminderScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    SubscriptionReminderScheduler.class
            );

    private final SubscriptionRepository subscriptionRepository;

    @Value("${workpulse.subscription.reminders.enabled:true}")
    private boolean remindersEnabled;

    public SubscriptionReminderScheduler(
            SubscriptionRepository subscriptionRepository) {

        this.subscriptionRepository = subscriptionRepository;
    }

    // RUN EVERY DAY AT 9 AM
    @Scheduled(cron = "0 0 9 * * *")
    public void processRenewalReminders() {

        if (!remindersEnabled) {
            return;
        }

        sendReminderCandidates(7);
        sendReminderCandidates(3);
        sendReminderCandidates(0);
    }

    private void sendReminderCandidates(int daysBeforeExpiry) {

        LocalDate targetDate =
                LocalDate.now().plusDays(daysBeforeExpiry);

        LocalDateTime start =
                targetDate.atStartOfDay();

        LocalDateTime end =
                targetDate.plusDays(1).atStartOfDay();

        List<Subscription> subscriptions =
                subscriptionRepository
                        .findByStatusAndEndDateBetween(
                                Subscription.SubscriptionStatus.ACTIVE,
                                start,
                                end
                        );

        for (Subscription subscription : subscriptions) {

            logger.info(
                    "Renewal reminder candidate: " +
                            "Company ID={}, Subscription ID={}, Days remaining={}",
                    subscription.getCompanyId(),
                    subscription.getId(),
                    daysBeforeExpiry
            );

            // NotificationService integration goes here.
        }
    }
}
