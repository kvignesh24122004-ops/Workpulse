package com.durozen.workpulse.config;

import com.durozen.workpulse.security.RateLimitFilter;
import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.AuditLogService;
import com.durozen.workpulse.service.CustomUserDetailsService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

import java.io.IOException;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            CustomUserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder) {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration)
            throws Exception {

        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            DaoAuthenticationProvider authenticationProvider,
            RateLimitFilter rateLimitFilter,
            AuditLogService auditLogService)
            throws Exception {

        http.authenticationProvider(authenticationProvider);

        // Enable CORS using CorsConfigurationSource bean
        http.cors(Customizer.withDefaults());

        // Rate limiting before authentication
        http.addFilterBefore(rateLimitFilter, UsernamePasswordAuthenticationFilter.class);

        // HTTP Security headers
        http.headers(headers -> headers
                .contentTypeOptions(Customizer.withDefaults())
                .frameOptions(frame -> frame.deny())
        );

        // SPA-compatible Cookie CSRF protection for React frontend
        CsrfTokenRequestAttributeHandler requestHandler = new CsrfTokenRequestAttributeHandler();
        requestHandler.setCsrfRequestAttributeName(null);

        http.csrf(csrf -> csrf
                .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                .csrfTokenRequestHandler(requestHandler)
                .ignoringRequestMatchers("/api/auth/login", "/api/auth/csrf")
        );

        // Authorization
        http.authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                .requestMatchers(
                        "/api/health",
                        "/api/auth/csrf",
                        "/api/auth/login",
                        "/api/companies/register",
                        "/api/auth/**",
                        "/api/subscriptions/company/**",
                        "/api/subscriptions/*/renew",
                        "/api/plans/**"
                ).permitAll()

                .requestMatchers("/api/super-admin/**")
                .hasRole("SUPER_ADMIN")

                .requestMatchers("/api/audit-logs/**")
                .hasAnyRole("COMPANY_ADMIN", "SUPER_ADMIN")

                .requestMatchers("/api/companies/**")
                .hasAnyRole(
                        "SUPER_ADMIN",
                        "COMPANY_ADMIN",
                        "HR_MANAGER",
                        "TEAM_LEADER"
                )

                .requestMatchers("/api/subscriptions/trials/**")
                .hasRole("SUPER_ADMIN")

                .requestMatchers("/api/employees/**")
                .hasAnyRole(
                        "COMPANY_ADMIN",
                        "HR_MANAGER",
                        "TEAM_LEADER"
                )

                .requestMatchers("/api/tasks/**")
                .hasAnyRole(
                        "COMPANY_ADMIN",
                        "HR_MANAGER",
                        "TEAM_LEADER",
                        "EMPLOYEE",
                        "SUPER_ADMIN"
                )

                .requestMatchers("/api/billing/**")
                .hasAnyRole(
                        "COMPANY_ADMIN",
                        "SUPER_ADMIN"
                )

                .requestMatchers(
                        "/api/subscriptions/upgrade",
                        "/api/subscriptions/downgrade"
                ).hasAnyRole(
                        "COMPANY_ADMIN",
                        "SUPER_ADMIN"
                )

                .requestMatchers("/api/subscriptions/**")
                .hasRole("SUPER_ADMIN")

                .anyRequest().authenticated()
        );

        // Session management
        http.sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
        );

        // Login configuration with Audit Logging
        http.formLogin(form -> form
                .loginProcessingUrl("/api/auth/login")
                .usernameParameter("email")
                .passwordParameter("password")
                .successHandler(
                        new SimpleUrlAuthenticationSuccessHandler() {
                            @Override
                            public void onAuthenticationSuccess(
                                    HttpServletRequest request,
                                    HttpServletResponse response,
                                    Authentication authentication)
                                    throws IOException {

                                Long userId = null;
                                Long companyId = null;
                                String email = authentication.getName();

                                if (authentication.getPrincipal() instanceof WorkpulseUserDetails details) {
                                    userId = details.getId();
                                    companyId = details.getCompanyId();
                                    email = details.getUsername();
                                }

                                auditLogService.log(
                                        companyId,
                                        userId,
                                        email,
                                        "LOGIN_SUCCESS",
                                        "USER",
                                        userId != null ? userId.toString() : null,
                                        "User authenticated successfully",
                                        "SUCCESS"
                                );

                                response.setStatus(200);
                                response.setContentType("application/json");
                                response.getWriter().write(
                                        "{\"message\":\"Login successful\"}"
                                );
                            }
                        }
                )
                .failureHandler(
                        new SimpleUrlAuthenticationFailureHandler() {
                            @Override
                            public void onAuthenticationFailure(
                                    HttpServletRequest request,
                                    HttpServletResponse response,
                                    AuthenticationException exception)
                                    throws IOException {

                                String attemptedEmail = request.getParameter("email");
                                System.err.println(
                                        "[LOGIN_FAILED] email=" + attemptedEmail
                                                + " exception=" + exception.getClass().getSimpleName()
                                                + " message=" + exception.getMessage()
                                );

                                auditLogService.log(
                                        null,
                                        null,
                                        attemptedEmail,
                                        "LOGIN_FAILED",
                                        "USER",
                                        null,
                                        "Failed login attempt: " + exception.getMessage(),
                                        "FAILED"
                                );

                                response.setStatus(401);
                                response.setContentType("application/json");
                                response.getWriter().write(
                                        "{\"message\":\"Invalid email or password\"}"
                                );
                            }
                        }
                )
        );

        // Logout configuration
        http.logout(logout -> logout
                .logoutUrl("/api/auth/logout")
                .invalidateHttpSession(true)
                .clearAuthentication(true)
                .deleteCookies("JSESSIONID", "XSRF-TOKEN")
                .logoutSuccessHandler(
                        new HttpStatusReturningLogoutSuccessHandler(
                                HttpStatus.OK
                        )
                )
        );

        // Return 401 instead of redirecting to login HTML
        http.exceptionHandling(exception -> exception
                .authenticationEntryPoint(
                        new HttpStatusEntryPoint(
                                HttpStatus.UNAUTHORIZED
                        )
                )
        );

        return http.build();
    }
}