
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Shift;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;

public interface ShiftRepository
        extends JpaRepository<Shift, Long> {

    Optional<Shift> findByIdAndCompanyId(
            Long id,
            Long companyId
    );

    List<Shift> findAllByCompanyId(Long companyId);
}
