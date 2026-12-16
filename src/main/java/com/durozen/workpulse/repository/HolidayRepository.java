
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface HolidayRepository
        extends JpaRepository<Holiday, Long> {

    List<Holiday> findAllByCompanyIdOrderByHolidayDateAsc(
            Long companyId);

    List<Holiday>
    findAllByCompanyIdAndHolidayDateBetweenOrderByHolidayDateAsc(
            Long companyId,
            LocalDate startDate,
            LocalDate endDate);

    Optional<Holiday> findByIdAndCompanyId(
            Long id, Long companyId);
}
