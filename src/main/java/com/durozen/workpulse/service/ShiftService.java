package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.ShiftRequest;
import com.durozen.workpulse.entity.Shift;
import com.durozen.workpulse.repository.ShiftRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ShiftService {

    private final ShiftRepository shiftRepository;
    private final SubscriptionAccessService subscriptionAccessService;

    public ShiftService(
            ShiftRepository shiftRepository,
            SubscriptionAccessService subscriptionAccessService) {

        this.shiftRepository = shiftRepository;
        this.subscriptionAccessService = subscriptionAccessService;
    }

    @Transactional
    public Shift createShift(Long companyId, ShiftRequest request) {
        subscriptionAccessService.validateAttendanceAccess(companyId);

        String normalizedName = request.shiftName().trim();
        boolean duplicate = shiftRepository.findAllByCompanyId(companyId).stream()
                .anyMatch(s -> s.getShiftName().equalsIgnoreCase(normalizedName));

        if (duplicate) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A shift with this name already exists in your company"
            );
        }

        Shift shift = new Shift();
        shift.setCompanyId(companyId);
        shift.setShiftName(normalizedName);
        shift.setStartTime(request.startTime());
        shift.setEndTime(request.endTime());
        shift.setGracePeriodMinutes(request.gracePeriodMinutes());
        shift.setRequiredWorkMinutes(request.requiredWorkMinutes());
        shift.setActive(request.active() != null ? request.active() : true);

        return shiftRepository.save(shift);
    }

    @Transactional(readOnly = true)
    public List<Shift> getCompanyShifts(Long companyId) {
        return shiftRepository.findAllByCompanyId(companyId);
    }

    @Transactional
    public Shift updateShift(Long companyId, Long shiftId, ShiftRequest request) {
        subscriptionAccessService.validateAttendanceAccess(companyId);

        Shift shift = shiftRepository.findByIdAndCompanyId(shiftId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Shift not found for this company"
                ));

        String normalizedName = request.shiftName().trim();
        boolean duplicate = shiftRepository.findAllByCompanyId(companyId).stream()
                .anyMatch(s -> !s.getId().equals(shiftId)
                        && s.getShiftName().equalsIgnoreCase(normalizedName));

        if (duplicate) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Another shift already uses this name"
            );
        }

        shift.setShiftName(normalizedName);
        shift.setStartTime(request.startTime());
        shift.setEndTime(request.endTime());
        shift.setGracePeriodMinutes(request.gracePeriodMinutes());
        shift.setRequiredWorkMinutes(request.requiredWorkMinutes());
        if (request.active() != null) {
            shift.setActive(request.active());
        }

        return shiftRepository.save(shift);
    }
}