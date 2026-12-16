package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.EmployeeAccountRequest;
import com.durozen.workpulse.dto.EmployeeRequest;
import com.durozen.workpulse.dto.EmployeeResponse;
import com.durozen.workpulse.entity.Company;
import com.durozen.workpulse.entity.Employee;
import com.durozen.workpulse.entity.Role;
import com.durozen.workpulse.entity.User;
import com.durozen.workpulse.repository.CompanyRepository;
import com.durozen.workpulse.repository.EmployeeRepository;
import com.durozen.workpulse.repository.RoleRepository;
import com.durozen.workpulse.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final SubscriptionAccessService subscriptionAccessService;

    public EmployeeService(
            EmployeeRepository employeeRepository,
            CompanyRepository companyRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            SubscriptionAccessService subscriptionAccessService) {

        this.employeeRepository = employeeRepository;
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.subscriptionAccessService = subscriptionAccessService;
    }

    private Company getCompany(Long companyId) {
        return companyRepository.findById(companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Company not found"
                        )
                );
    }

    private EmployeeResponse convertToResponse(Employee employee) {
        Long linkedUserId = employee.getUser() != null ? employee.getUser().getId() : null;
        return new EmployeeResponse(
                employee.getId(),
                employee.getEmployeeCode(),
                employee.getFirstName(),
                employee.getLastName(),
                employee.getEmail(),
                employee.getPhone(),
                employee.getDepartment(),
                employee.getDesignation(),
                employee.getJoiningDate(),
                employee.getStatus(),
                employee.getCompany().getId(),
                linkedUserId
        );
    }

    // 1. ADD EMPLOYEE (Enforces Step 14.8.1 subscription employee limit)
    @Transactional
    public EmployeeResponse addEmployee(
            Long companyId,
            EmployeeRequest request) {

        Company company = getCompany(companyId);

        long activeEmployeeCount = employeeRepository
                .countByCompany_IdAndStatus(companyId, "ACTIVE");
        subscriptionAccessService.validateEmployeeLimit(companyId, activeEmployeeCount);

        String employeeCode = request.getEmployeeCode().trim().toUpperCase(Locale.ROOT);

        if (employeeRepository.existsByCompany_IdAndEmployeeCode(
                companyId, employeeCode)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Employee code already exists"
            );
        }

        Employee employee = new Employee();
        employee.setEmployeeCode(employeeCode);
        employee.setFirstName(request.getFirstName().trim());
        employee.setLastName(request.getLastName());
        employee.setEmail(request.getEmail().trim().toLowerCase(Locale.ROOT));
        employee.setPhone(request.getPhone());
        employee.setDepartment(request.getDepartment());
        employee.setDesignation(request.getDesignation());
        employee.setJoiningDate(request.getJoiningDate());
        employee.setStatus("ACTIVE");
        employee.setCompany(company);

        Employee savedEmployee = employeeRepository.save(employee);
        return convertToResponse(savedEmployee);
    }

    // 2. GET ALL EMPLOYEES OF A COMPANY
    @Transactional(readOnly = true)
    public List<EmployeeResponse> getAllEmployees(Long companyId) {
        getCompany(companyId);
        return employeeRepository
                .findAllByCompany_Id(companyId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // 3. GET EMPLOYEE BY ID
    @Transactional(readOnly = true)
    public EmployeeResponse getEmployeeById(
            Long companyId,
            Long employeeId) {

        Employee employee = employeeRepository
                .findByIdAndCompany_Id(employeeId, companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Employee not found in this company"
                        )
                );

        return convertToResponse(employee);
    }

    // 4. UPDATE EMPLOYEE
    @Transactional
    public EmployeeResponse updateEmployee(
            Long companyId,
            Long employeeId,
            EmployeeRequest request) {

        Employee employee = employeeRepository
                .findByIdAndCompany_Id(employeeId, companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Employee not found"
                        )
                );

        String employeeCode = request.getEmployeeCode().trim().toUpperCase(Locale.ROOT);

        employeeRepository
                .findByCompany_IdAndEmployeeCode(companyId, employeeCode)
                .filter(existing -> !existing.getId().equals(employeeId))
                .ifPresent(existing -> {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Employee code already exists"
                    );
                });

        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (employee.getUser() != null
                && !employee.getUser().getEmail().equalsIgnoreCase(normalizedEmail)) {
            if (userRepository.existsByEmail(normalizedEmail)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Another login account already uses this email"
                );
            }
            employee.getUser().setEmail(normalizedEmail);
            userRepository.save(employee.getUser());
        }

        employee.setEmployeeCode(employeeCode);
        employee.setFirstName(request.getFirstName().trim());
        employee.setLastName(request.getLastName());
        employee.setEmail(normalizedEmail);
        employee.setPhone(request.getPhone());
        employee.setDepartment(request.getDepartment());
        employee.setDesignation(request.getDesignation());
        employee.setJoiningDate(request.getJoiningDate());

        return convertToResponse(employeeRepository.save(employee));
    }

    // 5. DEACTIVATE EMPLOYEE (Also disables linked login account)
    @Transactional
    public EmployeeResponse deactivateEmployee(
            Long companyId,
            Long employeeId) {

        Employee employee = employeeRepository
                .findByIdAndCompany_Id(employeeId, companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Employee not found"
                        )
                );

        employee.setStatus("INACTIVE");
        if (employee.getUser() != null) {
            employee.getUser().setEnabled(false);
            userRepository.save(employee.getUser());
        }

        return convertToResponse(employeeRepository.save(employee));
    }

    // 6. ACTIVATE EMPLOYEE (Checks employee limit & re-enables linked login account)
    @Transactional
    public EmployeeResponse activateEmployee(
            Long companyId,
            Long employeeId) {

        Employee employee = employeeRepository
                .findByIdAndCompany_Id(employeeId, companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Employee not found"
                        )
                );

        if (!"ACTIVE".equalsIgnoreCase(employee.getStatus())) {
            long activeEmployeeCount = employeeRepository
                    .countByCompany_IdAndStatus(companyId, "ACTIVE");
            subscriptionAccessService.validateEmployeeLimit(companyId, activeEmployeeCount);
        }

        employee.setStatus("ACTIVE");
        if (employee.getUser() != null) {
            employee.getUser().setEnabled(true);
            userRepository.save(employee.getUser());
        }

        return convertToResponse(employeeRepository.save(employee));
    }

    // 7. STEP 16.3: CREATE & LINK LOGIN ACCOUNT FOR EMPLOYEE
    @Transactional
    public EmployeeResponse createEmployeeAccount(
            Long companyId,
            Long employeeId,
            String callerRole,
            EmployeeAccountRequest request) {

        subscriptionAccessService.validateCompanyAccess(companyId);

        if (!List.of("COMPANY_ADMIN", "HR_MANAGER").contains(callerRole)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Company Admin or HR Manager can create employee login accounts"
            );
        }

        String requestedRole = request.role().trim().toUpperCase(Locale.ROOT);
        if ("HR_MANAGER".equals(requestedRole) && !"COMPANY_ADMIN".equals(callerRole)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Company Admin can assign the HR_MANAGER role"
            );
        }

        Employee employee = employeeRepository
                .findByIdAndCompany_Id(employeeId, companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Employee not found in this company"
                        )
                );

        if (!"ACTIVE".equalsIgnoreCase(employee.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot create a login account for an inactive employee"
            );
        }

        if (employee.getUser() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This employee already has a linked login account"
            );
        }

        String normalizedEmail = employee.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A user account with email " + normalizedEmail + " already exists"
            );
        }

        Role role = roleRepository.findByName(requestedRole)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.INTERNAL_SERVER_ERROR,
                                "Configured role not found: " + requestedRole
                        )
                );

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setEnabled(true);
        user.setCompany(employee.getCompany());
        user.setRoles(new HashSet<>(Set.of(role)));

        User savedUser = userRepository.save(user);
        employee.setUser(savedUser);
        Employee savedEmployee = employeeRepository.save(employee);

        return convertToResponse(savedEmployee);
    }
}