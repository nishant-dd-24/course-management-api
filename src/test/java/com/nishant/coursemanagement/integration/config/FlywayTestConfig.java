package com.nishant.coursemanagement.integration.config;

import org.springframework.boot.flyway.autoconfigure.FlywayMigrationStrategy;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

/**
 * Rebuilds the schema from the Flyway migrations for every integration-test application context.
 * <p>
 * The PostgreSQL Testcontainer is declared with {@code withReuse(true)}, so a container may carry a
 * schema from an earlier run. Cleaning before migrating gives each context a schema built only by
 * the migrations under {@code db/migration}, and Hibernate then validates the entities against it.
 * Requires {@code spring.flyway.clean-disabled=false}, which is set in {@code application-test.properties}.
 */
@TestConfiguration(proxyBeanMethods = false)
public class FlywayTestConfig {

    @Bean
    public FlywayMigrationStrategy cleanMigrateStrategy() {
        return flyway -> {
            flyway.clean();
            flyway.migrate();
        };
    }
}
