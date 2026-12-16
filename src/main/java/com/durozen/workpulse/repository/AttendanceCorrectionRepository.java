package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.AttendanceCorrection;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AttendanceCorrectionRepository
        extends JpaRepository<AttendanceCorrection, Long> {

    List<AttendanceCorrection> findAllByAttendance_Employee_Id(
            Long employeeId
    );

    List<AttendanceCorrection> findAllByAttendance_Employee_Company_IdAndStatus(
            Long companyId,
            String status
    );

    Optional<AttendanceCorrection> findByIdAndAttendance_Employee_Company_Id(
            Long id,
            Long companyId
    );
}