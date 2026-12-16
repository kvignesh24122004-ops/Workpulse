
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.LeaveBalance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LeaveBalanceRepository
        extends JpaRepository<LeaveBalance, Long> {

    List<LeaveBalance>
    findAllByEmployeeIdAndCompanyIdAndLeaveYear(
            Long employeeId,
            Long companyId,
            Integer leaveYear);

    Optional<LeaveBalance>
    findByEmployeeIdAndCompanyIdAndLeaveTypeIdAndLeaveYear(
            Long employeeId,
            Long companyId,
            Long leaveTypeId,
            Integer leaveYear);
}
