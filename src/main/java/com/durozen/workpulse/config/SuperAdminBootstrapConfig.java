package com.durozen.workpulse.config;

import com.durozen.workpulse.entity.Role;
import com.durozen.workpulse.entity.User;
import com.durozen.workpulse.repository.RoleRepository;
import com.durozen.workpulse.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

@Configuration
public class SuperAdminBootstrapConfig {

    @Value("${workpulse.super-admin.email:superadmin@durozen.com}")
    private String superAdminEmail;

    @Value("${workpulse.super-admin.password:SuperAdmin@12345}")
    private String superAdminPassword;

    @Bean
    @Order(2)
    CommandLineRunner bootstrapSuperAdmin(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {
            String normalizedEmail = superAdminEmail.trim().toLowerCase(Locale.ROOT);

            Role superAdminRole = roleRepository.findByName("SUPER_ADMIN")
                    .orElseGet(() -> roleRepository.save(
                            new Role("SUPER_ADMIN", "Platform administrator")
                    ));

            userRepository.findByEmail(normalizedEmail).ifPresentOrElse(
                    existingUser -> {
                        boolean hasRole = existingUser.getRoles().stream()
                                .anyMatch(r -> "SUPER_ADMIN".equals(r.getName()));
                        if (!hasRole) {
                            existingUser.getRoles().add(superAdminRole);
                            userRepository.save(existingUser);
                        }
                    },
                    () -> {
                        User admin = new User();
                        admin.setEmail(normalizedEmail);
                        admin.setPassword(passwordEncoder.encode(superAdminPassword));
                        admin.setEnabled(true);
                        admin.setCompany(null); // Platform-level user, not bound to one tenant
                        admin.setRoles(new HashSet<>(Set.of(superAdminRole)));
                        userRepository.save(admin);
                    }
            );
        };
    }
}