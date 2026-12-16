
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Team;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamRepository
        extends JpaRepository<Team, Long> {
}
