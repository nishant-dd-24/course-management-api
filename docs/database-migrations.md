# Database Migrations

> Related: [local-development.md](local-development.md) | [testing.md](testing.md) | [deployment.md](deployment.md)

---

## Overview

The PostgreSQL schema is owned by **Flyway**. Migrations live in `src/main/resources/db/migration` and run automatically on application startup, before the JPA `EntityManagerFactory` is built. Hibernate does not create or alter tables: `spring.jpa.hibernate.ddl-auto=validate` makes it check the entities against the migrated schema and fail startup on a mismatch.

| Component | Artifact | Version source |
|---|---|---|
| Spring Boot integration | `spring-boot-starter-flyway` | Spring Boot parent (`4.0.5`) |
| PostgreSQL support | `org.flywaydb:flyway-database-postgresql` | Spring Boot BOM (`flyway.version` = `11.14.1`) |

---

## Migrations

| Version | File | Content |
|---|---|---|
| 1 | `V1__baseline_schema.sql` | `users`, `courses`, `enrollments` with primary keys, `users.email` unique, `(student_id, course_id)` unique, `users_role_check`, and foreign keys `courses.instructor_id → users.id`, `enrollments.student_id → users.id`, `enrollments.course_id → courses.id` |
| 2 | `V2__add_foreign_key_indexes.sql` | `idx_courses_instructor_id`, `idx_enrollments_course_id` |
| 3 | `V3__widen_course_description.sql` | `courses.description` `VARCHAR(255)` → `VARCHAR(2000)` |

V1 reproduces the schema that Hibernate generated from the entities under `ddl-auto=update` before Flyway was introduced (derived from a `pg_dump --schema-only` of that schema on PostgreSQL 15). Foreign-key constraint names in V1 are explicit (`fk_courses_instructor`, `fk_enrollments_student`, `fk_enrollments_course`); databases created by Hibernate keep its generated names.

V2 adds indexes on the two foreign-key columns used as query filters. `enrollments.student_id` is not indexed separately because it is the leading column of `enrollments_student_id_course_id_key`.

V3 widens `courses.description` to `VARCHAR(2000)`, matching `@Column(length = 2000)` on `Course.description` and `@Size(max = 2000)` on the course request DTOs. Widening a `VARCHAR` is a catalog-only change in PostgreSQL (no table rewrite). The column stays `VARCHAR` rather than `TEXT` so that an instance of the previous application version, which still maps the field as `VARCHAR(255)`, passes `ddl-auto=validate` during a blue-green switch; Hibernate validation does not compare lengths.

---

## Configuration

`application.properties`:

| Property | Value | Effect |
|---|---|---|
| `spring.jpa.hibernate.ddl-auto` | `validate` | Hibernate validates, never writes DDL |
| `spring.flyway.enabled` | `true` | Run migrations on startup |
| `spring.flyway.locations` | `classpath:db/migration` | Migration location |
| `spring.flyway.baseline-on-migrate` | `true` | Baseline a non-empty schema that has no `flyway_schema_history` table |
| `spring.flyway.baseline-version` | `1` | Version recorded for that baseline |

`application-test.properties` sets `spring.flyway.clean-disabled=false` and `spring.flyway.baseline-on-migrate=false`; see [Tests](#tests).

---

## Startup behaviour by database state

| Database state | Result |
|---|---|
| Empty schema | V1, V2 and V3 are applied |
| Schema created by the former `ddl-auto=update` setup, no `flyway_schema_history` | Flyway records a baseline at version 1 (V1 is **not** executed), then applies V2 and V3 |
| Already migrated | Pending migrations only; none if up to date |
| Schema that does not match the entities | Startup fails in Hibernate schema validation |

The baseline path assumes the existing schema matches V1. A database created from an older revision of the entities (missing or differently typed columns) is baselined anyway and then fails Hibernate validation; fix such a database by hand or recreate it.

The Docker Compose files keep PostgreSQL data in the `postgres_data` volume, so an existing local stack takes the baseline path on first start after this change.

---

## Adding a migration

1. Create `src/main/resources/db/migration/V<n>__<description>.sql`, with `<n>` one higher than the latest version. Never edit a migration that has been applied anywhere: Flyway validates checksums and refuses to start on a changed file.
2. Change the JPA entity in the same commit, so `ddl-auto=validate` passes.
3. Run `./mvnw verify`. `FlywayMigrationIT` asserts the exact list of applied versions; add the new version to its expected list.

### Blue-green deployments

`app-blue` and `app-green` in `docker-compose.yml` use the same database. The container started by a deploy migrates the schema while the previous container is still serving traffic with the previous code. Migrations therefore have to be backward compatible with the running version:

- Add columns as nullable or with a default; drop or rename a column only after no running version reads it.
- Concurrent starts are safe: Flyway takes a PostgreSQL advisory lock while migrating.

---

## Tests

Integration tests run against the PostgreSQL 15 Testcontainer with the same migrations:

- `application-test.properties` sets `ddl-auto=validate` (previously `create-drop`).
- `FlywayTestConfig` (imported by `BaseIntegrationTest`) registers a `FlywayMigrationStrategy` that runs `clean()` then `migrate()`. Each application context therefore starts from a schema built only by the migrations, including when Testcontainers reuses a container from an earlier run.
- `FlywayMigrationIT` checks that versions `1`, `2` and `3` are applied with none pending, that the V2 indexes exist, that `users_role_check` exists, and that `courses.description` has a maximum length of 2000.

`clean()` drops every object in the schema. It is enabled only through `application-test.properties`; production configuration keeps Flyway's default `clean-disabled=true`.
