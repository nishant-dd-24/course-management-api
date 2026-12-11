package com.nishant.coursemanagement.integration.migration;

import com.nishant.coursemanagement.integration.BaseIntegrationTest;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class FlywayMigrationIT extends BaseIntegrationTest {

    @Autowired
    private Flyway flyway;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    @DisplayName("All migrations are applied and none are pending")
    void allMigrationsApplied() {
        List<String> applied = Arrays.stream(flyway.info().applied())
                .map(MigrationInfo::getVersion)
                .map(Object::toString)
                .toList();

        assertThat(applied).containsExactly("1", "2", "3");
        assertThat(flyway.info().pending()).isEmpty();
    }

    @Test
    @DisplayName("Foreign-key indexes from V2 exist")
    void foreignKeyIndexesExist() {
        List<String> indexes = jdbcTemplate.queryForList(
                "SELECT indexname FROM pg_indexes WHERE schemaname = 'public'", String.class);

        assertThat(indexes).contains("idx_courses_instructor_id", "idx_enrollments_course_id");
    }

    @Test
    @DisplayName("Role check constraint from V1 exists")
    void roleCheckConstraintExists() {
        Integer constraintCount = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM pg_constraint
                WHERE conname = 'users_role_check' AND contype = 'c'
                """, Integer.class);

        assertThat(constraintCount).isEqualTo(1);
    }

    @Test
    @DisplayName("V3 widens courses.description to 2000 characters")
    void courseDescriptionIsWidened() {
        Integer maxLength = jdbcTemplate.queryForObject("""
                SELECT character_maximum_length FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'courses' AND column_name = 'description'
                """, Integer.class);

        assertThat(maxLength).isEqualTo(2000);
    }
}
