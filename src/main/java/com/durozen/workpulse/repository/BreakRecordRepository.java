
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.BreakRecord;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BreakRecordRepository
        extends JpaRepository<BreakRecord, Long> {

    Optional<BreakRecord> findFirstByAttendance_IdAndStatus(
            Long attendanceId,
            String status
    );
}
