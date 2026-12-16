
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.CompanyRequest;
import com.durozen.workpulse.dto.CompanyResponse;

import com.durozen.workpulse.entity.Company;
import com.durozen.workpulse.entity.User;
import com.durozen.workpulse.entity.Role;

import com.durozen.workpulse.repository.CompanyRepository;
import com.durozen.workpulse.repository.UserRepository;
import com.durozen.workpulse.repository.RoleRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.HashSet;
import java.util.Locale;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public CompanyService(
            CompanyRepository companyRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {

        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public CompanyResponse registerCompany(
            CompanyRequest request) {

        // Normalize email addresses
        String companyEmail =
                request.getEmail().trim().toLowerCase(Locale.ROOT);

        String adminEmail =
                request.getAdminEmail().trim().toLowerCase(Locale.ROOT);

        // Check duplicate company email
        if (companyRepository.existsByEmail(companyEmail)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Company email already registered"
            );
        }

        // Check duplicate admin email
        if (userRepository.existsByEmail(adminEmail)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Admin email already registered"
            );
        }

        // Create company
        Company company = new Company();

        company.setCompanyName(
                request.getCompanyName().trim()
        );

        company.setEmail(companyEmail);
        company.setPhone(request.getPhone());
        company.setAddress(request.getAddress());
        company.setCity(request.getCity());
        company.setState(request.getState());
        company.setCountry(request.getCountry());
        company.setWebsite(request.getWebsite());

        // Save company and generate ID
        Company savedCompany =
                companyRepository.save(company);

        // Find or create Company Admin role
        Role adminRole = roleRepository
                .findByName("COMPANY_ADMIN")
                .orElseGet(() -> roleRepository.save(
                        new Role(
                                "COMPANY_ADMIN",
                                "Company administrator"
                        )
                ));

        // Create administrator user
        User admin = new User();

        admin.setEmail(adminEmail);

        // Hash password
        admin.setPassword(
                passwordEncoder.encode(
                        request.getAdminPassword()
                )
        );

        admin.setEnabled(true);

        // Connect user with company
        admin.setCompany(savedCompany);

        // Assign role
        admin.setRoles(
                new HashSet<>(
                        java.util.Set.of(adminRole)
                )
        );

        // Save administrator
        userRepository.save(admin);

        // Return response
        return new CompanyResponse(
                savedCompany.getId(),
                savedCompany.getCompanyName(),
                savedCompany.getEmail(),
                adminEmail,
                "Company registered successfully"
        );
    }
}
