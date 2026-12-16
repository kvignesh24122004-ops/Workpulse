
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Attendance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository
        extends JpaRepository<Attendance, Long> {

    Optional<Attendance> findByEmployee_IdAndAttendanceDate(
            Long employeeId,
            LocalDate attendanceDate
    );

    List<Attendance> findAllByEmployee_IdAndAttendanceDateBetween(
            Long employeeId,
            LocalDate startDate,
            LocalDate endDate
    );

    List<Attendance> findAllByEmployee_Company_IdAndAttendanceDateBetween(
            Long companyId,
            LocalDate startDate,
            LocalDate endDate
    );
}
