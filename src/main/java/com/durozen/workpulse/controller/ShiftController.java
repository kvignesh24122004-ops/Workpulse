package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.ShiftRequest;
import com.durozen.workpulse.entity.Shift;
import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.ShiftService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/shifts")
public class ShiftController {

    private final ShiftService shiftService;

    public ShiftController(ShiftService shiftService) {
        this.shiftService = shiftService;
    }

    private void requireHrOrAdmin(Authentication auth) {
        boolean allowed = auth.getAuthorities().stream()
                .anyMatch(a -> List.of("ROLE_COMPANY_ADMIN", "ROLE_HR_MANAGER")
                        .contains(a.getAuthority()));
        if (!allowed) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Company Admin or HR Manager can configure shifts"
            );
        }
    }

    @PostMapping
    public ResponseEntity<Shift> createShift(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication auth,
            @Valid @RequestBody ShiftRequest request) {

        requireHrOrAdmin(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(shiftService.createShift(user.getCompanyId(), request));
    }

    @GetMapping
    public ResponseEntity<List<Shift>> getCompanyShifts(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return ResponseEntity.ok(
                shiftService.getCompanyShifts(user.getCompanyId())
        );
    }

    @PutMapping("/{shiftId}")
    public ResponseEntity<Shift> updateShift(
            @PathVariable Long shiftId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication auth,
            @Valid @RequestBody ShiftRequest request) {

        requireHrOrAdmin(auth);
        return ResponseEntity.ok(
                shiftService.updateShift(user.getCompanyId(), shiftId, request)
        );
    }
}