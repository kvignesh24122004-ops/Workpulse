package com.durozen.workpulse.dto;

import java.time.LocalDate;

public class EmployeeResponse {

    private Long id;
    private String employeeCode;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private String department;
    private String designation;
    private LocalDate joiningDate;
    private String status;
    private Long companyId;
    private Long userId;
    private boolean hasLoginAccount;

    public EmployeeResponse() {
    }

    // Backward-compatible 11-argument constructor
    public EmployeeResponse(
            Long id,
            String employeeCode,
            String firstName,
            String lastName,
            String email,
            String phone,
            String department,
            String designation,
            LocalDate joiningDate,
            String status,
            Long companyId) {
        this(id, employeeCode, firstName, lastName, email, phone,
                department, designation, joiningDate, status, companyId, null);
    }

    // Complete 12-argument constructor including userId
    public EmployeeResponse(
            Long id,
            String employeeCode,
            String firstName,
            String lastName,
            String email,
            String phone,
            String department,
            String designation,
            LocalDate joiningDate,
            String status,
            Long companyId,
            Long userId) {
        this.id = id;
        this.employeeCode = employeeCode;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.phone = phone;
        this.department = department;
        this.designation = designation;
        this.joiningDate = joiningDate;
        this.status = status;
        this.companyId = companyId;
        this.userId = userId;
        this.hasLoginAccount = (userId != null);
    }

    public Long getId() {
        return id;
    }

    public String getEmployeeCode() {
        return employeeCode;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getDepartment() {
        return department;
    }

    public String getDesignation() {
        return designation;
    }

    public LocalDate getJoiningDate() {
        return joiningDate;
    }

    public String getStatus() {
        return status;
    }

    public Long getCompanyId() {
        return companyId;
    }

    public Long getUserId() {
        return userId;
    }

    public boolean isHasLoginAccount() {
        return hasLoginAccount;
    }
}