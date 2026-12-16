
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.LeaveTypeRequest;
import com.durozen.workpulse.entity.LeaveType;
import com.durozen.workpulse.service.LeaveTypeService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leave-types")
public class LeaveTypeController {

    private final LeaveTypeService service;

    public LeaveTypeController(LeaveTypeService service) {
        this.service = service;
    }

    private void checkManager(Authentication auth) {
        boolean allowed = auth.getAuthorities().stream()
                .anyMatch(a -> List.of(
                        "ROLE_COMPANY_ADMIN",
                        "ROLE_HR_MANAGER"
                ).contains(a.getAuthority()));

        if (!allowed) {
            throw new org.springframework.web.server
                    .ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Only Admin or HR can manage leave types");
        }
    }

    @PostMapping
    public LeaveType create(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication auth,
            @Valid @RequestBody LeaveTypeRequest request) {

        checkManager(auth);

        return service.create(user.getCompanyId(), request);
    }

    @GetMapping
    public List<LeaveType> getAll(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return service.getAll(user.getCompanyId());
    }
}
