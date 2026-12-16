
package com.durozen.workpulse.dto;

public class CompanyResponse {

    private Long companyId;

    private String companyName;

    private String email;

    private String adminEmail;

    private String message;

    public CompanyResponse() {
    }

    public CompanyResponse(
            Long companyId,
            String companyName,
            String email,
            String adminEmail,
            String message) {

        this.companyId = companyId;
        this.companyName = companyName;
        this.email = email;
        this.adminEmail = adminEmail;
        this.message = message;
    }

    public Long getCompanyId() {
        return companyId;
    }

    public String getCompanyName() {
        return companyName;
    }

    public String getEmail() {
        return email;
    }

    public String getAdminEmail() {
        return adminEmail;
    }

    public String getMessage() {
        return message;
    }
}
