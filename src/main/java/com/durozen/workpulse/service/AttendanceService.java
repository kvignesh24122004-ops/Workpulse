package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.List;

@Service
public class AttendanceService {

    private static final ZoneId APP_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final ShiftRepository shiftRepository;
    private final BreakRecordRepository breakRepository;
    private final AttendanceCorrectionRepository correctionRepository;
    private final SubscriptionAccessService subscriptionAccessService;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            EmployeeRepository employeeRepository,
            ShiftRepository shiftRepository,
            BreakRecordRepository breakRepository,
            AttendanceCorrectionRepository correctionRepository,
            SubscriptionAccessService subscriptionAccessService) {

        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.shiftRepository = shiftRepository;
        this.breakRepository = breakRepository;
        this.correctionRepository = correctionRepository;
        this.subscriptionAccessService = subscriptionAccessService;
    }

    private LocalDateTime now() {
        return LocalDateTime.now(APP_ZONE);
    }

    private Employee getEmployee(Long userId) {

        return employeeRepository.findByUser_Id(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Employee profile not linked to this account"
                        )
                );
    }

    // STEP 14.8.4: Validate Attendance Management access
    private void validateSubscription(Employee employee) {

        if (employee.getCompany() == null
                || employee.getCompany().getId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Employee is not linked to a company"
            );
        }

        Long companyId = employee.getCompany().getId();

        subscriptionAccessService.validateAttendanceAccess(companyId);
    }

    private Attendance getTodayAttendance(Long employeeId) {

        LocalDate today = LocalDate.now(APP_ZONE);

        return attendanceRepository
                .findByEmployee_IdAndAttendanceDate(
                        employeeId, today
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Today's attendance not found"
                        )
                );
    }

    private AttendanceResponse response(Attendance a) {

        return new AttendanceResponse(
                a.getId(),
                a.getEmployee().getId(),
                a.getAttendanceDate(),
                a.getClockIn(),
                a.getClockOut(),
                a.getBreakMinutes(),
                a.getWorkingMinutes(),
                a.getOvertimeMinutes(),
                a.getLateMinutes(),
                a.getEarlyDepartureMinutes(),
                a.getStatus()
        );
    }

    // 1. CLOCK IN
    @Transactional
    public AttendanceResponse clockIn(
            Long userId,
            Long shiftId) {

        Employee employee = getEmployee(userId);
        validateSubscription(employee);

        if (!"ACTIVE".equals(employee.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Inactive employees cannot clock in"
            );
        }

        LocalDate today = LocalDate.now(APP_ZONE);
        LocalDateTime currentTime = now();

        if (attendanceRepository
                .findByEmployee_IdAndAttendanceDate(
                        employee.getId(), today
                ).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Attendance already recorded for today"
            );
        }

        Long companyId = employee.getCompany().getId();

        Shift shift = shiftRepository
                .findByIdAndCompanyId(shiftId, companyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Shift not found for this company"
                        )
                );

        if (!shift.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected shift is inactive"
            );
        }

        LocalDateTime scheduledStart =
                LocalDateTime.of(today, shift.getStartTime());

        long lateMinutes = Math.max(
                0,
                Duration.between(
                        scheduledStart.plusMinutes(
                                shift.getGracePeriodMinutes()
                        ),
                        currentTime
                ).toMinutes()
        );

        Attendance attendance = new Attendance();

        attendance.setEmployee(employee);
        attendance.setShift(shift);
        attendance.setAttendanceDate(today);
        attendance.setClockIn(currentTime);
        attendance.setBreakMinutes(0L);
        attendance.setWorkingMinutes(0L);
        attendance.setOvertimeMinutes(0L);
        attendance.setLateMinutes(lateMinutes);
        attendance.setEarlyDepartureMinutes(0L);
        attendance.setStatus("PRESENT");

        return response(attendanceRepository.save(attendance));
    }

    // 2. BREAK START
    @Transactional
    public String breakStart(
            Long userId,
            String breakType) {

        Employee employee = getEmployee(userId);
        validateSubscription(employee);

        Attendance attendance =
                getTodayAttendance(employee.getId());

        if (attendance.getClockOut() != null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Attendance already closed"
            );
        }

        if (breakRepository
                .findFirstByAttendance_IdAndStatus(
                        attendance.getId(), "IN_PROGRESS"
                ).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A break is already in progress"
            );
        }

        BreakRecord record = new BreakRecord();

        record.setAttendance(attendance);
        record.setBreakStart(now());
        record.setBreakType(breakType);
        record.setStatus("IN_PROGRESS");

        breakRepository.save(record);

        return "Break started successfully";
    }

    // 3. BREAK END
    @Transactional
    public String breakEnd(Long userId) {

        Employee employee = getEmployee(userId);
        validateSubscription(employee);

        Attendance attendance =
                getTodayAttendance(employee.getId());

        BreakRecord record = breakRepository
                .findFirstByAttendance_IdAndStatus(
                        attendance.getId(), "IN_PROGRESS"
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "No active break found"
                        )
                );

        LocalDateTime currentTime = now();

        if (!currentTime.isAfter(record.getBreakStart())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid break end time"
            );
        }

        long duration = Duration.between(
                record.getBreakStart(),
                currentTime
        ).toMinutes();

        record.setBreakEnd(currentTime);
        record.setDurationMinutes(duration);
        record.setStatus("COMPLETED");

        breakRepository.save(record);

        long totalBreak = breakRepository
                .findAll()
                .stream()
                .filter(b ->
                        b.getAttendance().getId()
                                .equals(attendance.getId())
                )
                .filter(b -> "COMPLETED".equals(b.getStatus()))
                .mapToLong(b ->
                        b.getDurationMinutes() == null
                                ? 0L : b.getDurationMinutes()
                )
                .sum();

        attendance.setBreakMinutes(totalBreak);

        attendanceRepository.save(attendance);

        return "Break ended successfully. Duration: "
                + duration + " minutes";
    }

    // 4. CLOCK OUT
    @Transactional
    public AttendanceResponse clockOut(Long userId) {

        Employee employee = getEmployee(userId);
        validateSubscription(employee);

        Attendance attendance =
                getTodayAttendance(employee.getId());

        if (attendance.getClockOut() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Already clocked out"
            );
        }

        if (breakRepository
                .findFirstByAttendance_IdAndStatus(
                        attendance.getId(), "IN_PROGRESS"
                ).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End your break before clocking out"
            );
        }

        LocalDateTime currentTime = now();

        if (!currentTime.isAfter(attendance.getClockIn())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid clock-out time"
            );
        }

        long totalMinutes = Duration.between(
                attendance.getClockIn(),
                currentTime
        ).toMinutes();

        long breakMinutes =
                attendance.getBreakMinutes() == null
                        ? 0L
                        : attendance.getBreakMinutes();

        long workingMinutes =
                Math.max(0L, totalMinutes - breakMinutes);

        long requiredMinutes =
                attendance.getShift().getRequiredWorkMinutes();

        long overtime = Math.max(
                0L, workingMinutes - requiredMinutes
        );

        LocalDateTime scheduledEnd =
                LocalDateTime.of(
                        attendance.getAttendanceDate(),
                        attendance.getShift().getEndTime()
                );

        long earlyDeparture = Math.max(
                0L,
                Duration.between(
                        currentTime, scheduledEnd
                ).toMinutes()
        );

        attendance.setClockOut(currentTime);
        attendance.setWorkingMinutes(workingMinutes);
        attendance.setOvertimeMinutes(overtime);
        attendance.setEarlyDepartureMinutes(earlyDeparture);

        return response(attendanceRepository.save(attendance));
    }

    // 5. GET TODAY'S ATTENDANCE (Personal read access preserved per SRS Sec 14)
    @Transactional(readOnly = true)
    public AttendanceResponse getToday(Long userId) {

        Employee employee = getEmployee(userId);

        return response(
                getTodayAttendance(employee.getId())
        );
    }

    // 6. MONTHLY ATTENDANCE (Personal read access preserved per SRS Sec 14)
    @Transactional(readOnly = true)
    public List<AttendanceResponse> getMonthlyAttendance(
            Long userId,
            int year,
            int month) {

        if (month < 1 || month > 12) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid month"
            );
        }

        Employee employee = getEmployee(userId);

        LocalDate start = LocalDate.of(year, month, 1);

        LocalDate end = start.withDayOfMonth(
                start.lengthOfMonth()
        );

        return attendanceRepository
                .findAllByEmployee_IdAndAttendanceDateBetween(
                        employee.getId(), start, end
                )
                .stream()
                .map(this::response)
                .toList();
    }

    // 7. REQUEST ATTENDANCE CORRECTION
    @Transactional
    public String requestCorrection(
            Long userId,
            AttendanceCorrectionRequest request) {

        Employee employee = getEmployee(userId);
        validateSubscription(employee);

        Attendance attendance =
                getTodayAttendance(employee.getId());

        if (attendance.getClockOut() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Clock out before requesting a correction"
            );
        }

        if (request.getRequestedClockIn() == null
                && request.getRequestedClockOut() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provide at least one corrected time"
            );
        }

        if (request.getRequestedClockIn() != null
                && request.getRequestedClockIn()
                .isAfter(attendance.getClockOut())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Corrected clock-in must be before clock-out"
            );
        }

        if (request.getRequestedClockOut() != null
                && request.getRequestedClockOut()
                .isBefore(attendance.getClockIn())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Corrected clock-out must be after clock-in"
            );
        }

        AttendanceCorrection correction =
                new AttendanceCorrection();

        correction.setAttendance(attendance);
        correction.setRequestedClockIn(
                request.getRequestedClockIn()
        );
        correction.setRequestedClockOut(
                request.getRequestedClockOut()
        );
        correction.setReason(request.getReason());
        correction.setStatus("PENDING");

        correctionRepository.save(correction);

        return "Attendance correction request submitted";
    }

    // 8. GET PENDING ATTENDANCE CORRECTIONS (Company-scoped for HR/Admin)
    @Transactional(readOnly = true)
    public List<AttendanceCorrection> getPendingCorrections(Long companyId) {
        subscriptionAccessService.validateAttendanceAccess(companyId);
        return correctionRepository
                .findAllByAttendance_Employee_Company_IdAndStatus(companyId, "PENDING");
    }

    // 9. APPROVE OR REJECT ATTENDANCE CORRECTION & RECALCULATE METRICS
    @Transactional
    public AttendanceResponse reviewCorrection(
            Long correctionId,
            Long reviewerUserId,
            Long companyId,
            CorrectionReviewRequest request) {

        subscriptionAccessService.validateAttendanceAccess(companyId);

        AttendanceCorrection correction = correctionRepository
                .findByIdAndAttendance_Employee_Company_Id(correctionId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Attendance correction request not found"
                ));

        if (!"PENDING".equalsIgnoreCase(correction.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PENDING correction requests can be reviewed"
            );
        }

        Attendance attendance = correction.getAttendance();
        correction.setReviewedBy(reviewerUserId);
        correction.setReviewedAt(now());
        correction.setReviewComment(request.reviewComment().trim());

        if (!request.approved()) {
            correction.setStatus("REJECTED");
            correctionRepository.save(correction);
            return response(attendance);
        }

        // Apply corrected timestamps
        LocalDateTime effectiveClockIn = correction.getRequestedClockIn() != null
                ? correction.getRequestedClockIn()
                : attendance.getClockIn();

        LocalDateTime effectiveClockOut = correction.getRequestedClockOut() != null
                ? correction.getRequestedClockOut()
                : attendance.getClockOut();

        if (effectiveClockIn == null || effectiveClockOut == null
                || !effectiveClockOut.isAfter(effectiveClockIn)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Corrected clock-out must be after clock-in"
            );
        }

        Shift shift = attendance.getShift();
        LocalDate attendanceDate = attendance.getAttendanceDate();

        LocalDateTime scheduledStart = LocalDateTime.of(attendanceDate, shift.getStartTime());
        long lateMinutes = Math.max(
                0L,
                Duration.between(
                        scheduledStart.plusMinutes(shift.getGracePeriodMinutes()),
                        effectiveClockIn
                ).toMinutes()
        );

        long totalMinutes = Duration.between(effectiveClockIn, effectiveClockOut).toMinutes();
        long breakMinutes = attendance.getBreakMinutes() == null ? 0L : attendance.getBreakMinutes();
        long workingMinutes = Math.max(0L, totalMinutes - breakMinutes);
        long overtimeMinutes = Math.max(0L, workingMinutes - shift.getRequiredWorkMinutes());

        LocalDateTime scheduledEnd = LocalDateTime.of(attendanceDate, shift.getEndTime());
        long earlyDepartureMinutes = Math.max(
                0L,
                Duration.between(effectiveClockOut, scheduledEnd).toMinutes()
        );

        attendance.setClockIn(effectiveClockIn);
        attendance.setClockOut(effectiveClockOut);
        attendance.setLateMinutes(lateMinutes);
        attendance.setWorkingMinutes(workingMinutes);
        attendance.setOvertimeMinutes(overtimeMinutes);
        attendance.setEarlyDepartureMinutes(earlyDepartureMinutes);
        attendanceRepository.save(attendance);

        correction.setStatus("APPROVED");
        correctionRepository.save(correction);

        return response(attendance);
    }

}