
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Plan;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PlanRepository
        extends JpaRepository<Plan, Long> {

    Optional<Plan> findByPlanCode(String planCode);

    List<Plan> findByActiveTrue();

    List<Plan> findByActiveFalse();

    boolean existsByPlanCode(String planCode);

    boolean existsByPlanCodeAndIdNot(
            String planCode,
            Long id
    );
}
