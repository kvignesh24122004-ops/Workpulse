package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.EmployeeAccountRequest;
import com.durozen.workpulse.dto.EmployeeRequest;
import com.durozen.workpulse.dto.EmployeeResponse;
import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.EmployeeService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    private Long getCompanyId(WorkpulseUserDetails user) {
        if (user == null || user.getCompanyId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Company account required"
            );
        }
        return user.getCompanyId();
    }

    private String getRole(Authentication authentication) {
        return authentication.getAuthorities()
                .stream()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("User role not found"))
                .getAuthority()
                .replace("ROLE_", "");
    }

    // 1. Add employee
    @PostMapping
    public ResponseEntity<EmployeeResponse> addEmployee(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody EmployeeRequest request) {

        EmployeeResponse response = employeeService.addEmployee(
                getCompanyId(user), request
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // 2. Get all employees
    @GetMapping
    public ResponseEntity<List<EmployeeResponse>> getAllEmployees(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return ResponseEntity.ok(
                employeeService.getAllEmployees(getCompanyId(user))
        );
    }

    // 3. Get employee by ID
    @GetMapping("/{employeeId}")
    public ResponseEntity<EmployeeResponse> getEmployeeById(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @PathVariable Long employeeId) {

        return ResponseEntity.ok(
                employeeService.getEmployeeById(getCompanyId(user), employeeId)
        );
    }

    // 4. Update employee
    @PutMapping("/{employeeId}")
    public ResponseEntity<EmployeeResponse> updateEmployee(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @PathVariable Long employeeId,
            @Valid @RequestBody EmployeeRequest request) {

        return ResponseEntity.ok(
                employeeService.updateEmployee(
                        getCompanyId(user),
                        employeeId,
                        request
                )
        );
    }

    // 5. Deactivate employee
    @PatchMapping("/{employeeId}/deactivate")
    public ResponseEntity<EmployeeResponse> deactivateEmployee(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @PathVariable Long employeeId) {

        return ResponseEntity.ok(
                employeeService.deactivateEmployee(getCompanyId(user), employeeId)
        );
    }

    // 6. Activate employee
    @PatchMapping("/{employeeId}/activate")
    public ResponseEntity<EmployeeResponse> activateEmployee(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @PathVariable Long employeeId) {

        return ResponseEntity.ok(
                employeeService.activateEmployee(getCompanyId(user), employeeId)
        );
    }

    // 7. STEP 16.3: Create & link login account for employee
    @PostMapping("/{employeeId}/create-account")
    public ResponseEntity<EmployeeResponse> createEmployeeAccount(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @PathVariable Long employeeId,
            @Valid @RequestBody EmployeeAccountRequest request) {

        EmployeeResponse response = employeeService.createEmployeeAccount(
                getCompanyId(user),
                employeeId,
                getRole(authentication),
                request
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }
}