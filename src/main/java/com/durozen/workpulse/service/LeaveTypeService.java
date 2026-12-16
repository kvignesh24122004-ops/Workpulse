
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.LeaveTypeRequest;
import com.durozen.workpulse.entity.LeaveType;
import com.durozen.workpulse.repository.LeaveTypeRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class LeaveTypeService {

    private final LeaveTypeRepository repository;

    public LeaveTypeService(LeaveTypeRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public LeaveType create(
            Long companyId,
            LeaveTypeRequest request) {

        if (repository.existsByCompanyIdAndNameIgnoreCase(
                companyId, request.name())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Leave type already exists");
        }

        LeaveType type = new LeaveType();

        type.setCompanyId(companyId);
        type.setName(request.name());
        type.setDescription(request.description());
        type.setAnnualEntitlement(
                request.annualEntitlement());
        type.setPaidLeave(request.paidLeave());
        type.setActive(true);

        return repository.save(type);
    }

    public List<LeaveType> getAll(Long companyId) {
        return repository.findAllByCompanyIdAndActiveTrue(
                companyId);
    }
}
