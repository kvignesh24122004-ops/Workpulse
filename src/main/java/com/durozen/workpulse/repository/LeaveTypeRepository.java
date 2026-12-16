
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.LeaveType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LeaveTypeRepository
        extends JpaRepository<LeaveType, Long> {

    List<LeaveType> findAllByCompanyIdAndActiveTrue(
            Long companyId);

    Optional<LeaveType> findByIdAndCompanyIdAndActiveTrue(
            Long id, Long companyId);

    boolean existsByCompanyIdAndNameIgnoreCase(
            Long companyId, String name);
}
