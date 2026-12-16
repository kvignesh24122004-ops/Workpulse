
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository
        extends JpaRepository<Subscription, Long> {

    List<Subscription> findByCompanyId(Long companyId);

    Optional<Subscription>
    findFirstByCompanyIdAndStatusInOrderByCreatedAtDesc(
            Long companyId,
            List<Subscription.SubscriptionStatus> statuses
    );

    List<Subscription> findByStatus(
            Subscription.SubscriptionStatus status
    );


    boolean existsByCompanyIdAndTrialStartDateIsNotNull(
            Long companyId
    );

    boolean existsByCompanyIdAndStatusIn(
            Long companyId,
            List<Subscription.SubscriptionStatus> statuses
    );

    List<Subscription> findByStatusAndTrialEndDateLessThanEqual(
            Subscription.SubscriptionStatus status,
            java.time.LocalDateTime dateTime
    );


    List<Subscription> findByCompanyIdOrderByCreatedAtDesc(
            Long companyId
    );

    Optional<Subscription>
    findFirstByCompanyIdOrderByCreatedAtDesc(
            Long companyId
    );


    List<Subscription> findByStatusAndEndDateLessThanEqual(
            Subscription.SubscriptionStatus status,
            LocalDateTime dateTime
    );


    List<Subscription> findByStatusAndEndDateBetween(
            Subscription.SubscriptionStatus status,
            LocalDateTime startDate,
            LocalDateTime endDate
    );

    Optional<Subscription> findTopByCompanyIdOrderByIdDesc(
            Long companyId
    );

}
