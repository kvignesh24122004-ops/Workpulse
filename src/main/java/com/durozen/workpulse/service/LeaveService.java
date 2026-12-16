
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class LeaveService {

    private final LeaveRequestRepository requestRepository;
    private final LeaveBalanceRepository balanceRepository;
    private final LeaveTypeRepository typeRepository;
    private final HolidayRepository holidayRepository;
    private final NotificationService notificationService;
    private final SubscriptionAccessService subscriptionAccessService;

    public LeaveService(
            LeaveRequestRepository requestRepository,
            LeaveBalanceRepository balanceRepository,
            LeaveTypeRepository typeRepository,
            HolidayRepository holidayRepository,
            NotificationService notificationService,
            SubscriptionAccessService subscriptionAccessService) {

        this.requestRepository = requestRepository;
        this.balanceRepository = balanceRepository;
        this.typeRepository = typeRepository;
        this.holidayRepository = holidayRepository;
        this.notificationService = notificationService;
        this.subscriptionAccessService = subscriptionAccessService;
    }

    // COMMON VALIDATION

    private void validateCompany(Long companyId) {

        if (companyId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company ID is required"
            );
        }

        subscriptionAccessService.validateCompanyAccess(companyId);
    }

    private void requireManager(String role) {

        if (role == null || !List.of(
                "COMPANY_ADMIN",
                "HR_MANAGER",
                "TEAM_LEADER"
        ).contains(role)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized to manage leave"
            );
        }
    }

    private LeaveRequest getRequest(
            Long id,
            Long companyId) {

        return requestRepository.findByIdAndCompanyId(
                id,
                companyId
        ).orElseThrow(() ->
                new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Leave request not found"
                )
        );
    }

    // CALCULATE WORKING DAYS

    private int calculateLeaveDays(
            Long companyId,
            LocalDate start,
            LocalDate end) {

        List<Holiday> holidays =
                holidayRepository
                        .findAllByCompanyIdAndHolidayDateBetweenOrderByHolidayDateAsc(
                                companyId,
                                start,
                                end
                        );

        long holidayCount = holidays.stream()
                .map(Holiday::getHolidayDate)
                .distinct()
                .filter(date ->
                        date.getDayOfWeek() != DayOfWeek.SATURDAY
                                && date.getDayOfWeek() != DayOfWeek.SUNDAY
                )
                .count();

        long weekdays = 0;

        for (LocalDate date = start;
             !date.isAfter(end);
             date = date.plusDays(1)) {

            if (date.getDayOfWeek() != DayOfWeek.SATURDAY
                    && date.getDayOfWeek() != DayOfWeek.SUNDAY) {

                weekdays++;
            }
        }

        return Math.toIntExact(weekdays - holidayCount);
    }

    // 1. APPLY FOR LEAVE

    @Transactional
    public LeaveRequest applyLeave(
            Long employeeId,
            Long companyId,
            LeaveApplicationRequest request) {

        validateCompany(companyId);

        if (employeeId == null || request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Employee and leave request are required"
            );
        }

        LocalDate start = request.startDate();
        LocalDate end = request.endDate();

        if (start == null || end == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Leave start date and end date are required"
            );
        }

        if (request.leaveTypeId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Leave type is required"
            );
        }

        if (end.isBefore(start)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End date cannot be before start date"
            );
        }

        if (start.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Past leave applications are not allowed"
            );
        }

        if (start.getYear() != end.getYear()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Apply separately for different leave years"
            );
        }

        LeaveType leaveType = typeRepository
                .findByIdAndCompanyIdAndActiveTrue(
                        request.leaveTypeId(),
                        companyId
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Leave type not found"
                        )
                );

        int totalDays = calculateLeaveDays(
                companyId,
                start,
                end
        );

        if (totalDays <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected dates contain no working days"
            );
        }

        boolean overlap =
                requestRepository
                        .existsByEmployeeIdAndCompanyIdAndStatusInAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
                                employeeId,
                                companyId,
                                List.of(
                                        LeaveRequest.LeaveStatus.PENDING,
                                        LeaveRequest.LeaveStatus.APPROVED
                                ),
                                end,
                                start
                        );

        if (overlap) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Leave dates overlap an existing request"
            );
        }

        LeaveBalance balance = balanceRepository
                .findByEmployeeIdAndCompanyIdAndLeaveTypeIdAndLeaveYear(
                        employeeId,
                        companyId,
                        leaveType.getId(),
                        start.getYear()
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Leave balance has not been allocated"
                        )
                );

        if (balance.getAvailableDays() < totalDays) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient leave balance"
            );
        }

        LeaveRequest leave = new LeaveRequest();

        leave.setCompanyId(companyId);
        leave.setEmployeeId(employeeId);
        leave.setLeaveTypeId(leaveType.getId());
        leave.setStartDate(start);
        leave.setEndDate(end);
        leave.setTotalDays(totalDays);
        leave.setReason(request.reason());
        leave.setStatus(LeaveRequest.LeaveStatus.PENDING);

        return requestRepository.save(leave);
    }

    // 2. VIEW MY LEAVE HISTORY

    @Transactional(readOnly = true)
    public List<LeaveRequest> getMyHistory(
            Long employeeId,
            Long companyId) {

        validateCompany(companyId);

        if (employeeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Employee ID is required"
            );
        }

        return requestRepository
                .findAllByEmployeeIdAndCompanyIdOrderByCreatedAtDesc(
                        employeeId,
                        companyId
                );
    }

    // 3. VIEW PENDING LEAVE REQUESTS

    @Transactional(readOnly = true)
    public List<LeaveRequest> getPendingRequests(
            Long companyId,
            String role) {

        validateCompany(companyId);
        requireManager(role);

        return requestRepository
                .findAllByCompanyIdAndStatusOrderByCreatedAtDesc(
                        companyId,
                        LeaveRequest.LeaveStatus.PENDING
                );
    }

    // 4. APPROVE OR REJECT LEAVE

    @Transactional
    public LeaveRequest reviewLeave(
            Long leaveId,
            Long reviewerId,
            Long companyId,
            String role,
            LeaveReviewRequest request) {

        validateCompany(companyId);
        requireManager(role);

        if (reviewerId == null || request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reviewer and review details are required"
            );
        }

        LeaveRequest leave = getRequest(
                leaveId,
                companyId
        );

        if (leave.getStatus()
                != LeaveRequest.LeaveStatus.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only pending requests can be reviewed"
            );
        }

        leave.setReviewedBy(reviewerId);
        leave.setReviewedAt(LocalDateTime.now());
        leave.setRemarks(request.remarks());

        if (request.approved()) {

            LeaveBalance balance = balanceRepository
                    .findByEmployeeIdAndCompanyIdAndLeaveTypeIdAndLeaveYear(
                            leave.getEmployeeId(),
                            companyId,
                            leave.getLeaveTypeId(),
                            leave.getStartDate().getYear()
                    )
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Leave balance not found"
                            )
                    );

            if (balance.getAvailableDays()
                    < leave.getTotalDays()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient leave balance"
                );
            }

            balance.setUsedDays(
                    balance.getUsedDays() + leave.getTotalDays()
            );

            balanceRepository.save(balance);

            leave.setStatus(
                    LeaveRequest.LeaveStatus.APPROVED
            );

            notificationService.createNotification(
                    companyId,
                    new NotificationRequest(
                            leave.getEmployeeId(),
                            "Leave Approved",
                            "Your leave application has been approved.",
                            "LEAVE_APPROVED",
                            leave.getId(),
                            "LEAVE"
                    )
            );

        } else {

            leave.setStatus(
                    LeaveRequest.LeaveStatus.REJECTED
            );

            notificationService.createNotification(
                    companyId,
                    new NotificationRequest(
                            leave.getEmployeeId(),
                            "Leave Rejected",
                            "Your leave application has been rejected.",
                            "LEAVE_REJECTED",
                            leave.getId(),
                            "LEAVE"
                    )
            );
        }

        return requestRepository.save(leave);
    }

    // 5. VIEW MY LEAVE BALANCE

    @Transactional(readOnly = true)
    public List<LeaveBalance> getMyBalance(
            Long employeeId,
            Long companyId,
            Integer year) {

        validateCompany(companyId);

        if (employeeId == null || year == null
                || year < 2000 || year > 2100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Valid employee ID and leave year are required"
            );
        }

        return balanceRepository
                .findAllByEmployeeIdAndCompanyIdAndLeaveYear(
                        employeeId,
                        companyId,
                        year
                );
    }

    // 6. CANCEL APPROVED OR PENDING LEAVE

    @Transactional
    public LeaveRequest cancelLeave(
            Long leaveId,
            Long employeeId,
            Long companyId) {

        validateCompany(companyId);

        if (employeeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Employee ID is required"
            );
        }

        LeaveRequest leave = getRequest(
                leaveId,
                companyId
        );

        if (!leave.getEmployeeId().equals(employeeId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot cancel another employee's leave"
            );
        }

        if (leave.getStatus()
                != LeaveRequest.LeaveStatus.PENDING
                && leave.getStatus()
                != LeaveRequest.LeaveStatus.APPROVED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This leave cannot be cancelled"
            );
        }

        if (leave.getStatus()
                == LeaveRequest.LeaveStatus.APPROVED) {

            if (!leave.getStartDate().isAfter(LocalDate.now())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Approved leave that has started cannot be cancelled automatically"
                );
            }

            LeaveBalance balance = balanceRepository
                    .findByEmployeeIdAndCompanyIdAndLeaveTypeIdAndLeaveYear(
                            employeeId,
                            companyId,
                            leave.getLeaveTypeId(),
                            leave.getStartDate().getYear()
                    )
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Leave balance not found"
                            )
                    );

            if (balance.getUsedDays() < leave.getTotalDays()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Leave balance is inconsistent; cancellation requires review"
                );
            }

            balance.setUsedDays(
                    balance.getUsedDays() - leave.getTotalDays()
            );

            balanceRepository.save(balance);
        }

        leave.setStatus(
                LeaveRequest.LeaveStatus.CANCELLED
        );

        return requestRepository.save(leave);
    }
}
