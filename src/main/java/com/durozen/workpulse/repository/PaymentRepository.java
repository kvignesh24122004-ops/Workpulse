
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    List<Payment> findByCompanyIdOrderByCreatedAtDesc(
            Long companyId
    );

    List<Payment> findBySubscriptionId(Long subscriptionId);

    Optional<Payment> findByGatewayPaymentId(
            String gatewayPaymentId
    );

    Optional<Payment> findByGatewayOrderId(
            String gatewayOrderId
    );
}
