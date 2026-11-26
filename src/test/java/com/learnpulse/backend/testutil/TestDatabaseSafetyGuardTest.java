package com.learnpulse.backend.testutil;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

class TestDatabaseSafetyGuardTest {

    @Test
    @DisplayName("Safety Guard: Aborts if connected to production URL")
    void shouldAbortIfConnectedToProductionUrl() throws SQLException {
        DataSource mockDs = Mockito.mock(DataSource.class);
        Connection mockConn = Mockito.mock(Connection.class);
        DatabaseMetaData mockMeta = Mockito.mock(DatabaseMetaData.class);

        when(mockDs.getConnection()).thenReturn(mockConn);
        when(mockConn.getMetaData()).thenReturn(mockMeta);
        when(mockMeta.getURL()).thenReturn("jdbc:postgresql://localhost:5432/learning_assistant_db");
        when(mockConn.getCatalog()).thenReturn("learning_assistant_db");

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            TestDatabaseSafetyGuard.assertSafeDatabase(mockDs);
        });

        assertTrue(ex.getMessage().contains("CRITICAL SAFETY GUARD VIOLATION"));
    }

    @Test
    @DisplayName("Safety Guard: Passes if connected to test database")
    void shouldPassIfConnectedToTestDatabase() throws SQLException {
        DataSource mockDs = Mockito.mock(DataSource.class);
        Connection mockConn = Mockito.mock(Connection.class);
        DatabaseMetaData mockMeta = Mockito.mock(DatabaseMetaData.class);

        when(mockDs.getConnection()).thenReturn(mockConn);
        when(mockConn.getMetaData()).thenReturn(mockMeta);
        when(mockMeta.getURL()).thenReturn("jdbc:postgresql://localhost:5432/learning_assistant_test_db");
        when(mockConn.getCatalog()).thenReturn("learning_assistant_test_db");

        // Should not throw
        TestDatabaseSafetyGuard.assertSafeDatabase(mockDs);
    }
}
