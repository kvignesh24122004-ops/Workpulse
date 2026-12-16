package com.durozen.workpulse.service;

import com.durozen.workpulse.entity.Plan;
import com.durozen.workpulse.entity.Subscription;
import com.durozen.workpulse.repository.SubscriptionRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
public class SubscriptionAccessService {

    private final SubscriptionRepository subscriptionRepository;

    @Value("${workpulse.subscription.grace-period-days:7}")
    private int gracePeriodDays;

    public SubscriptionAccessService(
            SubscriptionRepository subscriptionRepository) {

        this.subscriptionRepository = subscriptionRepository;
    }

    // Get latest company subscription
    private Subscription getLatestSubscription(Long companyId) {

        if (companyId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company ID is required"
            );
        }

        return subscriptionRepository
                .findTopByCompanyIdOrderByIdDesc(companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "No subscription found for this company"
                        )
                );
    }

    // STEP 14.7: Validate subscription access
    private void checkSubscriptionStatus(Subscription subscription) {

        LocalDateTime now = LocalDateTime.now();

        LocalDateTime endDate = subscription.getEndDate();

        if (endDate == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Subscription end date is not configured"
            );
        }

        switch (subscription.getStatus()) {

            case ACTIVE:
                if (endDate.isAfter(now)) {
                    return;
                }
                break;

            case TRIAL:
                if (endDate.isAfter(now)) {
                    return;
                }
                break;

            case PAST_DUE:
                LocalDateTime graceEnd = endDate.plusDays(gracePeriodDays);
                if (graceEnd.isAfter(now)) {
                    return;
                }
                break;

            case CANCELLED:
                if (endDate.isAfter(now)) {
                    return;
                }
                break;

            case EXPIRED:
                break;
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Your subscription has expired. Please renew your plan."
        );
    }

    // Public subscription validation
    @Transactional(readOnly = true)
    public void validateCompanyAccess(Long companyId) {

        Subscription subscription =
                getLatestSubscription(companyId);

        checkSubscriptionStatus(subscription);
    }

    // STEP 14.8.1: Validate employee plan limit
    @Transactional(readOnly = true)
    public void validateEmployeeLimit(
            Long companyId,
            long activeEmployeeCount) {

        Subscription subscription =
                getLatestSubscription(companyId);

        checkSubscriptionStatus(subscription);

        Plan plan = subscription.getPlan();

        if (plan == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No plan is associated with your subscription"
            );
        }

        Integer employeeLimit = plan.getEmployeeLimit();

        if (employeeLimit == null || employeeLimit < 0) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Invalid employee limit configured for this plan"
            );
        }

        if (activeEmployeeCount >= employeeLimit) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Employee limit reached for your "
                            + plan.getPlanName()
                            + " plan. Your limit is "
                            + employeeLimit
                            + " active employees. Please upgrade your plan."
            );
        }
    }

    // STEP 14.8.2: Project Management access
    @Transactional(readOnly = true)
    public void validateProjectAccess(Long companyId) {

        validateCompanyAccess(companyId);
    }

    // STEP 14.8.3: Task Management access
    @Transactional(readOnly = true)
    public void validateTaskAccess(Long companyId) {

        validateCompanyAccess(companyId);
    }

    // STEP 14.8.4: Attendance Management access
    @Transactional(readOnly = true)
    public void validateAttendanceAccess(Long companyId) {

        Subscription subscription = getLatestSubscription(companyId);
        checkSubscriptionStatus(subscription);

        Plan plan = subscription.getPlan();
        if (plan == null || !Boolean.TRUE.equals(plan.getAttendanceEnabled())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Attendance management is not enabled on your current subscription plan"
            );
        }
    }

    // STEP 14.8.5A: Reports & Analytics viewing access
    @Transactional(readOnly = true)
    public void validateReportsAccess(Long companyId) {

        Subscription subscription = getLatestSubscription(companyId);
        checkSubscriptionStatus(subscription);

        Plan plan = subscription.getPlan();
        if (plan == null || !Boolean.TRUE.equals(plan.getReportsEnabled())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Reports and analytics are not enabled on your current subscription plan"
            );
        }
    }

    // STEP 14.8.5B: PDF / Excel Report Export access
    @Transactional(readOnly = true)
    public void validateReportExportAccess(Long companyId) {

        Subscription subscription = getLatestSubscription(companyId);
        checkSubscriptionStatus(subscription);

        Plan plan = subscription.getPlan();
        if (plan == null || !Boolean.TRUE.equals(plan.getReportExportEnabled())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "PDF and Excel report exports are not enabled on your current subscription plan. Please upgrade your plan."
            );
        }
    }
}