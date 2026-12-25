# Course Management API

[![CI](https://github.com/nishant-dd-24/course-management-api/actions/workflows/ci.yml/badge.svg)](https://github.com/nishant-dd-24/course-management-api/actions/workflows/ci.yml)
[![Java 21](https://img.shields.io/badge/Java-21-orange.svg)](https://openjdk.org/projects/jdk/21/)
[![Spring Boot 4.0.5](https://img.shields.io/badge/Spring%20Boot-4.0.5-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL 15](https://img.shields.io/badge/PostgreSQL-15-336791.svg)](https://www.postgresql.org/)
[![Redis 7](https://img.shields.io/badge/Redis-7-DC382D.svg)](https://redis.io/)
[![Flyway 11](https://img.shields.io/badge/Flyway-11.14.1-CC0200.svg)](https://documentation.red-gate.com/flyway)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

REST API for courses, users and enrollments with three roles (`ADMIN`, `INSTRUCTOR`, `STUDENT`), plus a React single-page frontend in `frontend/`. Spring Boot 4 on Java 21; PostgreSQL with a Flyway-managed schema; Redis for refresh tokens, the access-token blacklist, rate-limit buckets and the second cache level.

> [!NOTE]
> **Status.** Not hosted at the moment. The repository includes a self-hosted blue-green deployment: `docker-compose.yml`, `nginx.conf`, `scripts/deploy.sh` and a [deploy workflow](docs/deploy-workflow.yml) that is kept but not active. The hostnames in the configuration and docs (`api.nishantdd.dev`, `app.nishantdd.dev`) are not live.

---

## Key behaviours

- **Seats cannot be oversold.** Enrolling locks the course row with `SELECT ... FOR UPDATE`, then checks and increments the seat count in the same transaction. `EnrollmentFlowIT` sends 5 simultaneous requests to a 2-seat course and expects exactly 2 to succeed.
- **Every instance drops stale cache entries.** After a change commits, the instance that made it evicts both cache levels and publishes the eviction over Redis Pub/Sub, and the others clear their local copy. A missed message leaves a local entry stale for at most its 10-minute lifetime.
- **Another instructor's course looks missing.** Acting on it returns `404`, not `403`, the same answer as for a course that does not exist.
- **Logout takes effect at once.** The access token goes on a Redis blacklist for the rest of its lifetime, and the refresh token is deleted.

```mermaid
flowchart TB
    client["Client"] --> trace["TraceFilter"] --> rate["RateLimitFilter"] --> jwt["JwtFilter"] --> ctrl["Controller<br/>role checks, validation"] --> svc["Service<br/>transaction"]
    svc -->|"writes, row locks"| pg[("PostgreSQL")]
    svc -->|"reads"| l1["Caffeine L1"]
    l1 -->|"miss"| l2[("Redis L2")]
    l2 -->|"miss"| pg
    rate -.->|"token buckets"| l2
    jwt -.->|"blacklist"| l2
    svc -->|"after commit: evict and publish"| l2
    l2 -.->|"Pub/Sub eviction"| other["Caffeine L1<br/>on every instance"]
```

---

## Contents

- [Key behaviours](#key-behaviours)
- [Stack](#stack)
- [Domain and roles](#domain-and-roles)
- [Endpoints](#endpoints)
- [Request pipeline](#request-pipeline)
- [Mechanisms](#mechanisms)
- [Database schema and migrations](#database-schema-and-migrations)
- [Running locally](#running-locally)
- [Configuration](#configuration)
- [Testing](#testing)
- [Project layout](#project-layout)
- [Documentation](#documentation)
- [Roadmap](#roadmap)
- [License](#license)

---

## Stack

| Layer | Technology |
|---|---|
| Runtime | Java 21, Spring Boot 4.0.5 (Web MVC, Security, Data JPA, Validation, Cache, Actuator) |
| Persistence | PostgreSQL 15, Hibernate (`ddl-auto=validate`), Flyway 11.14.1 |
| Cache and shared state | Caffeine (L1); Redis 7 via Lettuce (L2, Pub/Sub, tokens, rate-limit buckets) |
| Auth | JJWT 0.12.7 (HMAC-signed access and refresh tokens), BCrypt password hashing |
| Rate limiting | Bucket4j 8.10.1 with the Lettuce-based Redis proxy manager |
| API docs | springdoc-openapi 3.0.3 (Swagger UI) |
| Logging | Logback with logstash-logback-encoder 8.1 (JSON), MDC trace IDs |
| Tests | JUnit 5, Mockito, Spring MockMvc, Testcontainers 1.21.4 |
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| Deployment | Docker, Docker Compose, Nginx, Certbot |

---

## Domain and roles

Three entities, each soft-deleted through an `isActive` flag:

| Entity | Table | Key fields |
|---|---|---|
| `User` | `users` | `name`, unique `email`, BCrypt `password`, `role` (`ADMIN`, `STUDENT`, `INSTRUCTOR`) |
| `Course` | `courses` | `title`, `description`, `maxSeats`, `enrolledStudents`, `instructor` → `users` |
| `Enrollment` | `enrollments` | `student` → `users`, `course` → `courses`, unique per (student, course), `enrolledAt`, `completedAt` |

| Role | Permissions |
|---|---|
| `ADMIN` | List, read, update, patch and deactivate any user; list and read any course, active or not |
| `INSTRUCTOR` | Create courses; update, patch, deactivate and reactivate own courses; list enrollments of own active courses |
| `STUDENT` | Enroll in and unenroll from active courses; list own active enrollments |
| Any authenticated user | Browse active courses; read, update, patch and deactivate own profile; change password; log out |

- Registration always creates a `STUDENT`; only an `ADMIN` can change a role. Registering with the email of a deactivated user reactivates that user.
- On startup, `AdminInitializer` creates an `ADMIN` from `app.admin.*` if no user with that email exists. The password has no default: without `APP_ADMIN_PASSWORD` (at least 8 characters) no admin is created and a warning is logged.
- An instructor acting on a course owned by someone else gets `404 Not Found`, not `403`, so foreign courses are indistinguishable from missing ones.

---

## Endpoints

Base URL `http://localhost:8080`. Request and response schemas: [docs/api.md](docs/api.md), or Swagger UI at `/swagger-ui/index.html` (`/` and `/docs` redirect there).

| Method | Path | Access |
|---|---|---|
| `POST` | `/users/register`, `/users/login`, `/users/refresh` | public |
| `POST` | `/users/logout` | authenticated |
| `GET` `PUT` `PATCH` `DELETE` | `/users/my` | authenticated |
| `POST` | `/users/my/change-password` | authenticated |
| `GET` | `/users` | ADMIN |
| `GET` `PUT` `PATCH` `DELETE` | `/users/{id}` | ADMIN |
| `POST` | `/courses` | INSTRUCTOR |
| `GET` | `/courses`, `/courses/{id}` | ADMIN |
| `GET` | `/courses/active`, `/courses/active/{id}` | authenticated |
| `GET` | `/courses/my` | INSTRUCTOR |
| `PUT` `PATCH` `DELETE` | `/courses/{id}` | INSTRUCTOR, owner |
| `POST` | `/courses/{id}/activate` | INSTRUCTOR, owner |
| `POST` `DELETE` | `/enrollments/{courseId}` | STUDENT |
| `GET` | `/enrollments/my` | STUDENT |
| `GET` | `/enrollments/{courseId}` | INSTRUCTOR, owner |
| `GET` | `/actuator/health/**` | public |

List endpoints accept `page` (≥ 0, default 0), `size` (1–50, default 5), `sortBy` (per-resource enum) and `direction` (`ASC`, `DESC`), and return a `PageResponse`.

`POST` on `/users/register`, `/courses` and `/enrollments/{courseId}` returns `201 Created`; `DELETE` returns `204 No Content`.

All errors share one JSON body: `traceId`, `path`, `method`, `status`, `message`, `errorCode`, `timestamp`, `errors`. See [docs/error-handling.md](docs/error-handling.md).

---

## Request pipeline

```text
TraceFilter       traceId from X-Trace-Id or generated; put in MDC and echoed in the response header
RateLimitFilter   Bucket4j token bucket in Redis; 429 when empty
JwtFilter         validates the access token; rejects tokens on the Redis blacklist
Spring Security   URL rules, @PreAuthorize role checks
Controller        @Valid request DTOs
Service           business rules, @Transactional, @Loggable audit logging
Repository        Spring Data JPA
```

Details: [docs/request-flow.md](docs/request-flow.md).

---

## Mechanisms

| Concern | Implementation | Reference |
|---|---|---|
| Seat allocation under concurrency | `CourseRepository.findByIdForUpdate` takes a `PESSIMISTIC_WRITE` lock (`SELECT … FOR UPDATE`) on the course row; the seat check and the `enrolledStudents` increment run in the same transaction | [concurrency.md](docs/concurrency.md) |
| Seat invariants | `maxSeats` ≥ 1; `PUT` and `PATCH /courses/{id}` reject a `maxSeats` below the current `enrolledStudents` with `400` | [api.md](docs/api.md) |
| Caching | `CompositeCacheManager`: Caffeine L1 (10 min TTL, max 10,000 entries) in front of Redis L2. Domain events evict after commit and publish the eviction over Redis Pub/Sub so every instance clears its L1 | [caching.md](docs/caching.md) |
| Sessions | Stateless JWT. Access token TTL 3600 s, refresh token TTL 604800 s, both configurable. Refresh tokens are stored in Redis under `refresh:`. Logout stores the access token under `blacklist:` for its remaining lifetime and deletes the refresh token | [session-management.md](docs/session-management.md) |
| Rate limiting | One-minute buckets keyed by user ID (client IP when anonymous), normalised path and method. Limit = min(role limit, endpoint limit). Role limits: ADMIN 100, INSTRUCTOR 50, STUDENT 20, anonymous 10. Endpoint limits: `POST /users/login` 5, `POST /enrollments/**` 10, `GET /courses/**` 100, everything else 20. Register, login, refresh, health and docs paths are keyed by IP with the endpoint limit only | [rate-limiting.md](docs/rate-limiting.md) |
| Observability | JSON logs carrying `traceId`, path, method and client IP; the `@Loggable` aspect logs action, current user and selected arguments | [observability.md](docs/observability.md) |

---

## Database schema and migrations

Flyway owns the schema. Migrations live in `src/main/resources/db/migration` and run on startup; Hibernate runs with `ddl-auto=validate` and stops startup if entities and schema disagree.

| Migration | Change |
|---|---|
| `V1__baseline_schema.sql` | `users`, `courses`, `enrollments`; primary, unique and foreign keys; role check constraint |
| `V2__add_foreign_key_indexes.sql` | Indexes on `courses.instructor_id` and `enrollments.course_id` |
| `V3__widen_course_description.sql` | `courses.description` from `VARCHAR(255)` to `VARCHAR(2000)` |

A database created earlier by `ddl-auto=update`, such as the existing `postgres_data` Compose volume, is baselined at version 1 on first start (`spring.flyway.baseline-on-migrate=true`) and then receives V2 and V3. Blue-green deploys run the old and new application against the same database, so every migration must work with the previous application version.

Startup behaviour per database state, and how to add a migration: [docs/database-migrations.md](docs/database-migrations.md).

---

## Running locally

### Backend with Docker Compose

Requires Docker with Compose v2.

```bash
git clone https://github.com/nishant-dd-24/course-management-api.git
cd course-management-api
cp .env.example .env
# set SPRING_DATASOURCE_PASSWORD and JWT_SECRET (openssl rand -base64 32) in .env

docker compose -f docker-compose.dev.yml up --build -d
```

`docker-compose.dev.yml` starts `postgres:15`, `redis:7` and the application image from `Dockerfile.dev`, which runs `mvn spring-boot:run` with the source tree mounted at `/app`. The API listens on `http://localhost:8080`. Flyway creates the schema on first start.

### Backend with Maven

Requires Java 21 and a reachable PostgreSQL 15 and Redis 7. Database user, database and variables: [docs/local-development.md](docs/local-development.md).

```bash
set -a && source .env && set +a
./mvnw spring-boot:run
```

### Frontend

Requires Node.js 20.19+ or 22.12+ (the minimum for Vite 8).

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173; API base URL from frontend/.env.development
```

Pages, auth flow and build: [frontend/README.md](frontend/README.md).

---

## Configuration

Environment variables; template in [.env.example](.env.example).

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `SPRING_DATASOURCE_PASSWORD` | yes | — | PostgreSQL password |
| `JWT_SECRET` | yes | — | Base64 HMAC key, at least 32 raw bytes |
| `SPRING_DATASOURCE_URL` | no | `jdbc:postgresql://localhost:5432/course_db` | JDBC URL |
| `SPRING_DATASOURCE_USERNAME` | no | `course_user` | PostgreSQL user |
| `SPRING_DATA_REDIS_HOST` | no | `localhost` | Redis host |
| `SPRING_DATA_REDIS_PORT` | no | `6379` | Redis port |
| `JWT_EXPIRATION_SECONDS` | no | `3600` | Access token lifetime |
| `JWT_REFRESH_EXPIRATION_SECONDS` | no | `604800` | Refresh token lifetime |
| `APP_ADMIN_EMAIL` | no | `admin@example.com` | Bootstrap admin email |
| `APP_ADMIN_PASSWORD` | for the admin account | — | Bootstrap admin password, at least 8 characters. Unset or shorter: no admin is created. `scripts/bootstrap.sh` and `scripts/deploy.sh` prompt for it, or generate it with `--auto`; see [deployment.md](docs/deployment.md#admin-password-at-deploy-time) |
| `APP_ADMIN_NAME` | no | `Admin` | Bootstrap admin name |
| `SPRING_JPA_SHOW_SQL` | no | `false` | Log every SQL statement |
| `IMAGE_TAG_BLUE`, `IMAGE_TAG_GREEN` | no | `latest` | Image tags for the blue and green services in `docker-compose.yml` |

CORS allows `http://localhost:5173` and `https://app.nishantdd.dev` (`SecurityConfig.corsConfigurationSource`).

---

## Testing

```bash
./mvnw test      # unit tests (Surefire)
./mvnw verify    # unit + integration tests (Failsafe, *IT classes); requires a running Docker daemon
```

| Layer | Location | Infrastructure |
|---|---|---|
| Unit | `src/test/java/.../unit/service` | Mockito; no Spring context |
| Integration | `src/test/java/.../integration` | `@SpringBootTest` + MockMvc against PostgreSQL 15 and Redis 7 Testcontainers |

- Integration tests build the schema with the production Flyway migrations: `FlywayTestConfig` runs `clean()` and `migrate()` per application context, and `FlywayMigrationIT` asserts the applied versions.
- `EnrollmentFlowIT` sends 5 simultaneous enrollments to a 2-seat course and asserts that exactly 2 succeed.
- CI runs the full suite on every push ([`ci.yml`](.github/workflows/ci.yml)).

Details: [docs/testing.md](docs/testing.md).

---

## Project layout

```text
src/main/java/com/nishant/coursemanagement/
  bootstrap/      AdminInitializer
  cache/          composite L1/L2 cache, Redis Pub/Sub eviction
  config/         security, cache, Redis, Bucket4j, OpenAPI
  controller/     users, courses, enrollments, root redirects
  dto/            request/response records, search and sort types
  entity/         JPA entities
  event/          domain events, cache listeners
  exception/      error codes, global handler, security handlers
  filter/         TraceFilter, RateLimitFilter, JwtFilter
  log/            @Loggable aspect, LogUtil
  mapper/         entity ↔ DTO, page and pageable mapping
  repository/     Spring Data repositories
  security/       JWT utilities, current-user lookup
  service/        command services (*ServiceImpl), query services
  util/           input sanitising, string helpers
src/main/resources/
  db/migration/   Flyway migrations
frontend/         React SPA
scripts/          bootstrap.sh, deploy.sh (blue-green switch), lib/admin-password.sh
docs/             reference documentation
```

---

## Documentation

| Area | File |
|---|---|
| Architecture, packages, service boundaries | [docs/architecture.md](docs/architecture.md) |
| Request flow and filter chain | [docs/request-flow.md](docs/request-flow.md) |
| Design decisions | [docs/design-decisions.md](docs/design-decisions.md) |
| Database migrations | [docs/database-migrations.md](docs/database-migrations.md) |
| Caching | [docs/caching.md](docs/caching.md) |
| Concurrency | [docs/concurrency.md](docs/concurrency.md) |
| Rate limiting | [docs/rate-limiting.md](docs/rate-limiting.md) |
| Sessions and JWT | [docs/session-management.md](docs/session-management.md) |
| Error handling | [docs/error-handling.md](docs/error-handling.md) |
| Observability | [docs/observability.md](docs/observability.md) |
| API reference | [docs/api.md](docs/api.md) |
| Testing | [docs/testing.md](docs/testing.md) |
| Local development | [docs/local-development.md](docs/local-development.md) |
| Deployment: Nginx, TLS, bootstrap | [docs/deployment.md](docs/deployment.md) |
| CI/CD: tests, deploy workflow and script | [docs/cicd.md](docs/cicd.md) |
| Troubleshooting | [docs/troubleshooting.md](docs/troubleshooting.md) |
| Frontend | [frontend/README.md](frontend/README.md) |

---

## Roadmap

- Enrollment state machine (for example `PENDING_PAYMENT → ACTIVE`); enrollments currently carry only an `isActive` flag.
- Asynchronous event pipeline for post-mutation side effects such as email.
- OpenTelemetry tracing and Prometheus metrics.
- End-to-end tests for the frontend (Cypress or Playwright).

---

## License

MIT. See [LICENSE](LICENSE).
