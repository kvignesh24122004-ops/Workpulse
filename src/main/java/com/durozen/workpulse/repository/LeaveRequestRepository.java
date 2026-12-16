
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.LeaveRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface LeaveRequestRepository
        extends JpaRepository<LeaveRequest, Long> {

    Optional<LeaveRequest> findByIdAndCompanyId(
            Long id, Long companyId);

    List<LeaveRequest>
    findAllByEmployeeIdAndCompanyIdOrderByCreatedAtDesc(
            Long employeeId, Long companyId);

    List<LeaveRequest>
    findAllByCompanyIdAndStatusOrderByCreatedAtDesc(
            Long companyId,
            LeaveRequest.LeaveStatus status);

    boolean existsByEmployeeIdAndCompanyIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
            Long employeeId,
            Long companyId,
            List<LeaveRequest.LeaveStatus> statuses,
            LocalDate endDate,
            LocalDate startDate);
}
