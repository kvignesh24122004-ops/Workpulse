
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.HolidayRequest;
import com.durozen.workpulse.entity.Holiday;
import com.durozen.workpulse.service.HolidayService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/holidays")
public class HolidayController {

    private final HolidayService service;

    public HolidayController(HolidayService service) {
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
                    "Only Admin or HR can add holidays");
        }
    }

    // ADD COMPANY HOLIDAY
    @PostMapping
    public Holiday create(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication auth,
            @Valid @RequestBody HolidayRequest request) {

        checkManager(auth);

        return service.create(user.getCompanyId(), request);
    }

    // VIEW COMPANY HOLIDAYS
    @GetMapping
    public List<Holiday> getAll(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return service.getAll(user.getCompanyId());
    }
}
