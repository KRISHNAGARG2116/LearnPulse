package com.learnpulse.backend.testutil;

import lombok.extern.slf4j.Slf4j;
import org.springframework.test.context.TestContext;
import org.springframework.test.context.support.AbstractTestExecutionListener;

import javax.sql.DataSource;

@Slf4j
public class TestDatabaseSafetyExecutionListener extends AbstractTestExecutionListener {

    @Override
    public int getOrder() {
        // Run before Spring test dependency injection and before test methods
        return Integer.MIN_VALUE + 100;
    }

    @Override
    public void beforeTestClass(TestContext testContext) {
        log.info("SAFETY GUARD LISTENER: Checking test class isolation for: {}", testContext.getTestClass().getSimpleName());
        if (testContext.getApplicationContext() != null && testContext.getApplicationContext().containsBean("dataSource")) {
            DataSource ds = testContext.getApplicationContext().getBean(DataSource.class);
            TestDatabaseSafetyGuard.assertSafeDatabase(ds);
        }
    }

    @Override
    public void beforeTestMethod(TestContext testContext) {
        if (testContext.getApplicationContext() != null && testContext.getApplicationContext().containsBean("dataSource")) {
            DataSource ds = testContext.getApplicationContext().getBean(DataSource.class);
            TestDatabaseSafetyGuard.assertSafeDatabase(ds);
        }
    }
}
