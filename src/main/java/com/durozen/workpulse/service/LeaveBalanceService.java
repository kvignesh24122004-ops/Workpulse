
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.LeaveBalanceRequest;
import com.durozen.workpulse.entity.LeaveBalance;
import com.durozen.workpulse.entity.LeaveType;
import com.durozen.workpulse.repository.LeaveBalanceRepository;
import com.durozen.workpulse.repository.LeaveTypeRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LeaveBalanceService {

    private final LeaveBalanceRepository balanceRepository;
    private final LeaveTypeRepository typeRepository;

    public LeaveBalanceService(
            LeaveBalanceRepository balanceRepository,
            LeaveTypeRepository typeRepository) {
        this.balanceRepository = balanceRepository;
        this.typeRepository = typeRepository;
    }

    @Transactional
    public LeaveBalance allocate(
            Long companyId,
            LeaveBalanceRequest request) {

        LeaveType type = typeRepository
                .findByIdAndCompanyIdAndActiveTrue(
                        request.leaveTypeId(), companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Leave type not found"));

        if (balanceRepository
                .findByEmployeeIdAndCompanyIdAndLeaveTypeIdAndLeaveYear(
                        request.employeeId(),
                        companyId,
                        request.leaveTypeId(),
                        request.leaveYear()
                ).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Leave balance already allocated");
        }

        LeaveBalance balance = new LeaveBalance();

        balance.setCompanyId(companyId);
        balance.setEmployeeId(request.employeeId());
        balance.setLeaveTypeId(type.getId());
        balance.setLeaveYear(request.leaveYear());
        balance.setAllocatedDays(request.allocatedDays());
        balance.setUsedDays(0);

        return balanceRepository.save(balance);
    }
}
