
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.CompanyRequest;
import com.durozen.workpulse.dto.CompanyResponse;

import com.durozen.workpulse.service.CompanyService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(
            CompanyService companyService) {

        this.companyService = companyService;
    }

    @PostMapping("/register")
    public ResponseEntity<CompanyResponse> registerCompany(

            @Valid @RequestBody CompanyRequest request) {

        CompanyResponse response =
                companyService.registerCompany(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }
}
