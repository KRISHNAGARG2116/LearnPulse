package com.learnpulse.backend.config;

import com.learnpulse.backend.entity.Role;
import com.learnpulse.backend.entity.TeacherVerificationStatus;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.entity.UserProfile;
import com.learnpulse.backend.repository.UserProfileRepository;
import com.learnpulse.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Idempotent Admin Account Initializer.
 * Ensures a baseline system administrator account exists upon application startup.
 * If an administrator account already exists, it is preserved completely without modification.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class AdminAccountInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${admin.email:admin@learnpulse.ai}")
    private String adminEmail;

    @Value("${admin.password:}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        long adminCount = userRepository.countByRole(Role.ADMIN);
        if (adminCount > 0) {
            log.info("AdminAccountInitializer: {} administrator account(s) already exist. Preserving existing admin credentials without modification.", adminCount);
            return;
        }

        // If no administrator exists, a secure password must be explicitly provided
        if (adminPassword == null || adminPassword.trim().isEmpty()) {
            String errorMsg = "CRITICAL CONFIGURATION ERROR: No administrator account exists in the database, and ADMIN_PASSWORD is missing or blank. " +
                    "Please set the ADMIN_PASSWORD environment variable with a secure password to initialize the primary administrator account.";
            log.error(errorMsg);
            throw new IllegalStateException(errorMsg);
        }

        String normalizedEmail = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            log.warn("AdminAccountInitializer: User with email {} already exists with non-ADMIN role. Skipping automatic initialization to prevent overwrite.", normalizedEmail);
            return;
        }

        log.info("AdminAccountInitializer: No administrator account detected. Initializing default system administrator with email: {}", normalizedEmail);

        User adminUser = User.builder()
                .email(normalizedEmail)
                .password(passwordEncoder.encode(adminPassword.trim()))
                .role(Role.ADMIN)
                .enabled(true)
                .accountNonExpired(true)
                .credentialsNonExpired(true)
                .accountNonLocked(true)
                .build();

        adminUser = userRepository.save(adminUser);

        UserProfile adminProfile = UserProfile.builder()
                .user(adminUser)
                .firstName("System")
                .lastName("Administrator")
                .department("Information Technology")
                .teacherVerificationStatus(TeacherVerificationStatus.APPROVED)
                .build();

        userProfileRepository.save(adminProfile);

        log.info("AdminAccountInitializer: System administrator account successfully created with ID: {} and email: {}.", adminUser.getId(), normalizedEmail);
    }
}
