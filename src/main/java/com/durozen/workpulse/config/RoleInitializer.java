
package com.durozen.workpulse.config;

import com.durozen.workpulse.entity.Role;
import com.durozen.workpulse.repository.RoleRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RoleInitializer {

    @Bean
    CommandLineRunner initializeRoles(
            RoleRepository roleRepository) {

        return args -> {

            createRole(
                    roleRepository,
                    "SUPER_ADMIN",
                    "Platform administrator"
            );

            createRole(
                    roleRepository,
                    "COMPANY_ADMIN",
                    "Company administrator"
            );

            createRole(
                    roleRepository,
                    "HR_MANAGER",
                    "Human resources manager"
            );

            createRole(
                    roleRepository,
                    "TEAM_LEADER",
                    "Team leader"
            );

            createRole(
                    roleRepository,
                    "EMPLOYEE",
                    "Regular employee"
            );
        };
    }

    private void createRole(
            RoleRepository repository,
            String name,
            String description) {

        if (repository.findByName(name).isEmpty()) {

            repository.save(
                    new Role(name, description)
            );
        }
    }
}
