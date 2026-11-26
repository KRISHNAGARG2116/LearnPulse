package com.learnpulse.backend.testutil;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

/**
 * Hard Safety Guard:
 * Prevents integration test suites and destructive cleanup methods
 * from executing against the production/live database (learning_assistant_db).
 */
@Slf4j
@Component
public class TestDatabaseSafetyGuard {

    @Autowired
    private DataSource dataSource;

    @PostConstruct
    public void verifyDatabaseIsolation() {
        assertSafeDatabase(dataSource);
    }

    /**
     * Inspects the database connection URL and active catalog.
     * Throws an IllegalStateException immediately if the target is the production database.
     */
    public static void assertSafeDatabase(DataSource dataSource) {
        if (dataSource == null) {
            log.warn("SAFETY GUARD: DataSource is null, skipping isolation assertion.");
            return;
        }

        try (Connection connection = dataSource.getConnection()) {
            String url = connection.getMetaData().getURL();
            String catalog = connection.getCatalog();

            log.info("SAFETY GUARD: Verifying database isolation — URL: [{}], Catalog: [{}]", url, catalog);

            // Fail immediately if URL points to live database and not test database
            if (url != null && url.contains("learning_assistant_db") && !url.contains("learning_assistant_test_db")) {
                String errorMsg = String.format(
                        "CRITICAL SAFETY GUARD VIOLATION: Test suite attempted to connect to PRODUCTION database URL [%s]! " +
                        "Aborting test execution immediately to prevent data loss.", url);
                log.error(errorMsg);
                throw new IllegalStateException(errorMsg);
            }

            // Fail immediately if active catalog is learning_assistant_db
            if ("learning_assistant_db".equals(catalog)) {
                String errorMsg = String.format(
                        "CRITICAL SAFETY GUARD VIOLATION: Test suite connected to PRODUCTION catalog [%s]! " +
                        "Aborting test execution immediately to prevent data loss.", catalog);
                log.error(errorMsg);
                throw new IllegalStateException(errorMsg);
            }

            log.info("SAFETY GUARD: Database isolation confirmed safe. Target is test database: [{}]", catalog != null ? catalog : url);
        } catch (SQLException e) {
            throw new RuntimeException("SAFETY GUARD: Failed to inspect database connection metadata", e);
        }
    }
}
