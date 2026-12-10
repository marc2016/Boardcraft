# Design

## Context

The repository holds an early Node.js workspace scaffold (`package.json`, `server/`, `client/`) and the OpenSpec setup. No product code exists yet. See proposal.md for motivation and the agreed roadmap. Requirements are in `specs/platform-runtime` and `specs/delivery-pipeline`.

Constraints that shape this design:
- Later changes need same-origin session cookies for both REST and WebSocket traffic (user-auth, realtime-whiteboard).
- Boardcraft must be self-hostable with only a container and a PostgreSQL database; optional features (OIDC, SMTP) are switched on by configuration.

## Goals / Non-Goals

**Goals:**
- A backend and a frontend that build, test and run locally with one command each.
- One multi-arch container image, published automatically and reproducibly.
- A layout and toolchain that the next three changes can extend without restructuring.

**Non-Goals:**
- No authentication, users, boards or WebSocket endpoints yet; those belong to later changes.
- No choice of persistence style beyond migrations (JPA vs. plain JDBC for JSONB elements is decided in the change that first stores data).
- No deployment to a concrete hosting environment (Kubernetes manifests, Helm, etc.).

## Decisions

### Repository layout: `backend/` + `frontend/` side by side
```
boardcraft/
  backend/             Spring Boot (Maven)
  frontend/            Vite + React + TypeScript + shadcn/ui
  Dockerfile           multi-stage, builds both
  compose.yaml         local PostgreSQL (+ optional full app)
  .github/workflows/   ci.yml
  openspec/
```
Each side keeps its native toolchain and can be built in parallel in CI. *Alternative*: driving the frontend build from Maven (frontend-maven-plugin). Rejected: it couples the two builds, slows Java iterations and hides Node errors inside Maven output.

### Backend: Java 25 + Spring Boot 4.1.x, built with Maven
Java 25 is the current LTS; Spring Boot 4.1.x is the current stable line and supports it. Spring Security (needed for passkeys in user-auth) ships built-in WebAuthn support. Maven is chosen over Gradle for its declarative, widely known build and lower maintenance for a single-module app; the Maven wrapper (`mvnw`) pins the Maven version. *Alternative*: Gradle (Kotlin DSL), equally viable; switching later is cheap while the build is small.

Initial dependencies: Spring Web, Spring Boot Actuator, Spring JDBC, Flyway (with PostgreSQL module), PostgreSQL driver, Testcontainers (test scope).

### Frontend: Vite + React + TypeScript + Tailwind CSS + shadcn/ui
shadcn/ui components are copied into `frontend/src/components/ui` and owned by the project. Routing via React Router; tests via Vitest + Testing Library; linting via ESLint; formatting via Prettier. Package manager: npm with a committed lockfile.

In development, the Vite dev server (port 5173) proxies `/api`, `/actuator` and later `/ws` to the backend (port 8080), so the browser always sees one origin, matching production.

### One image: backend serves the built frontend
The image build copies the frontend's `dist/` into the backend's static resources. A small controller forwards every GET request that is not under `/api/`, `/actuator/`, `/ws` and does not look like a file (no dot in the last segment) to `index.html`. *Alternative*: separate frontend image (nginx) + backend image behind a reverse proxy. Rejected for now: it needs CORS or an extra proxy, complicates cookie and WebSocket auth and doubles what operators deploy.

### Configuration through standard Spring environment variables
Use Spring Boot's relaxed binding (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SERVER_PORT`) plus Boardcraft-specific `BOARDCRAFT_*` variables (starting with `BOARDCRAFT_BASE_URL`), bound to a typed `@ConfigurationProperties` class. No profile-specific config files in the image.

### Database migrations with Flyway on startup
Migrations live in `backend/src/main/resources/db/migration` (`V1__baseline.sql` initially empty apart from a comment, so the history table exists). Startup fails if migration fails, which satisfies the spec without extra code.

### Health via Actuator, details hidden
Only the `health` endpoint is exposed over HTTP; `show-details: never`. The database health indicator drives `UP`/`DOWN` and HTTP 200/503.

### Tests against real PostgreSQL with Testcontainers
Integration tests use Testcontainers' PostgreSQL module with Spring Boot's `@ServiceConnection`. GitHub-hosted runners provide Docker, so the same tests run locally and in CI. *Alternative*: H2. Rejected: it does not support PostgreSQL features (JSONB) that the whiteboard will rely on.

### Container image
Multi-stage `Dockerfile`:
1. `node` stage (on `$BUILDPLATFORM`): `npm ci && npm run build`.
2. `maven` stage with JDK 25 (on `$BUILDPLATFORM`): copy frontend `dist/` into static resources, `./mvnw package -DskipTests`, extract Spring Boot layered jar.
3. Runtime stage: Eclipse Temurin 25 JRE, layered jar copied in for better layer caching, dedicated non-root user, `HEALTHCHECK` calling `/actuator/health` with `curl`.

Build stages run on the build platform because their output (static files, jar) is architecture-independent; only the thin runtime stage is per-architecture, which keeps `arm64` builds under QEMU fast.

### CI/CD: one workflow, publish gated on checks
`.github/workflows/ci.yml`, triggered on push, pull request and `v*.*.*` tags:
- `backend`: set up JDK 25 with Maven cache, `./mvnw verify` (includes Testcontainers tests).
- `frontend`: set up Node with npm cache, `npm ci`, lint, typecheck, test, build.
- `image`: needs both; Buildx with QEMU builds `linux/amd64,linux/arm64`; `docker/metadata-action` derives tags (`edge` + `sha-<short>` on the default branch; `X.Y.Z`, `X.Y`, `latest` on version tags) and OCI labels; pushes only when the event is not a pull request, authenticating with `GITHUB_TOKEN` (`packages: write`). GitHub Actions cache backs Buildx layers.

Keeping publishing in the same workflow, as a dependent job, guarantees an image is only published when the checks of that same run passed. *Alternative*: separate release workflow, rejected because it would need extra wiring to depend on CI results.

## Risks / Trade-offs

- [The jar built locally without the frontend has no UI] → Documented: local development uses the Vite dev server; the full app is run via the image or `compose.yaml`.
- [SPA fallback could swallow API 404s] → Fallback explicitly excludes `/api/`, `/actuator/` and `/ws`; covered by a test (spec scenario "Unknown API path is not masked").
- [Multi-arch builds under QEMU are slow] → Only the runtime stage is built per architecture; build stages run natively.
- [GHCR packages are private on first publish] → README notes that the package visibility must be set once in the GitHub package settings if the image should be public.
- [Testcontainers needs Docker in CI] → Available on GitHub-hosted Ubuntu runners; self-hosted runners would need Docker.

## Migration Plan

1. Delete the Node.js scaffold (`package.json`, `server/`, `client/`) and replace `.gitignore`/`.dockerignore` contents for Java + Node.
2. Add backend, frontend, Dockerfile, compose file, workflow and README.
3. Make `main` the default branch on GitHub (the repository currently has only the `claude/setup-openspec` branch) so that `edge` images are built from `main`.

Rollback: nothing is deployed yet; reverting the change's commits restores the previous state.
