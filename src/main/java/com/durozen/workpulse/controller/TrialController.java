
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.TrialRequest;
import com.durozen.workpulse.dto.TrialResponse;
import com.durozen.workpulse.service.TrialService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/subscriptions/trials")
public class TrialController {

    private final TrialService trialService;

    public TrialController(TrialService trialService) {
        this.trialService = trialService;
    }

    // START COMPANY FREE TRIAL
    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<TrialResponse> startTrial(
            @Valid @RequestBody TrialRequest request) {

        TrialResponse response =
                trialService.startTrial(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // GET COMPANY TRIAL DETAILS
    @GetMapping("/company/{companyId}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<TrialResponse> getTrialDetails(
            @PathVariable Long companyId) {

        return ResponseEntity.ok(
                trialService.getTrialDetails(companyId)
        );
    }

    // EXPIRE COMPLETED TRIALS
    @PostMapping("/expire")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<String> expireTrials() {

        int count = trialService.expireTrials();

        return ResponseEntity.ok(
                count + " expired trial(s) processed successfully"
        );
    }
}
