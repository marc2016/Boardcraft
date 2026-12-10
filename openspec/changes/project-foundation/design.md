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
- No authentication, users, boards or WebSocket endpoints yet; those belong to later changes. Spring Security is not added in this change.
- No public base URL setting yet. It is introduced by `user-auth`, its first consumer (passkey relying party, OIDC redirect, links in emails).
- No choice of persistence style beyond migrations (JPA vs. plain JDBC for JSONB elements is decided in the change that first stores data).
- No deployment to a concrete hosting environment (Kubernetes manifests, Helm, etc.).

## Decisions

### Repository layout: `backend/` + `frontend/` side by side
```
boardcraft/
  backend/             Spring Boot (Maven)
  frontend/            Vite + React + TypeScript + shadcn/ui
  Dockerfile           multi-stage, builds both
  compose.yaml         local PostgreSQL (+ full app behind a profile)
  .github/workflows/   ci.yml
  openspec/
```
Each side keeps its native toolchain and can be built in parallel in CI. *Alternative*: driving the frontend build from Maven (frontend-maven-plugin). Rejected: it couples the two builds, slows Java iterations and hides Node errors inside Maven output.

### Backend: Java 25 + Spring Boot 4.1.x, built with Maven
Java 25 is the current LTS; Spring Boot 4.1.x is the current stable line and supports it. Spring Security (needed for passkeys in user-auth) ships built-in WebAuthn support. Maven is chosen over Gradle for its declarative, widely known build and lower maintenance for a single-module app; the Maven wrapper (`mvnw`) pins the Maven version. *Alternative*: Gradle (Kotlin DSL), equally viable; switching later is cheap while the build is small.

Initial dependencies: Spring Web, Spring Boot Actuator, Spring JDBC, Flyway (with PostgreSQL module), PostgreSQL driver, Spring Boot Docker Compose support (development only), Testcontainers (test scope).

### Frontend: Vite + React + TypeScript + Tailwind CSS + shadcn/ui
shadcn/ui components are copied into `frontend/src/components/ui` and owned by the project. Routing via React Router; tests via Vitest + Testing Library; linting via Oxlint (the linter the current Vite React template ships with, replacing ESLint there); formatting via Prettier. Package manager: npm with a committed lockfile. Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `format:check`.

In development, the Vite dev server (port 5173) proxies `/api`, `/actuator` and later `/ws` to the backend (port 8080), so the browser always sees one origin, matching production.

### One image: backend serves the built frontend
The image build copies the frontend's `dist/` into the backend's static resources. The static resource handler falls back to `index.html` for every GET request that matches no file, is not under `/api/`, `/actuator/` or `/ws` and does not look like a file (no dot in the last path segment); everything else that is not found stays a 404. A resource resolver is used instead of a catch-all controller because a controller would take precedence over the static files themselves. *Alternative*: separate frontend image (nginx) + backend image behind a reverse proxy. Rejected for now: it needs CORS or an extra proxy, complicates cookie and WebSocket auth and doubles what operators deploy.

Cache headers: `index.html` (and the fallback forward) is served with `Cache-Control: no-cache`; files under `/assets/` (content-hashed by Vite) with `public, max-age=31536000, immutable`. Without this, browsers can keep a stale entry page that references assets a new deployment no longer contains.

### Configuration through standard Spring environment variables
Use Spring Boot's relaxed binding: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SERVER_PORT`. No Boardcraft-specific settings are needed yet; when the first one appears it goes into a typed `@ConfigurationProperties` class under the `boardcraft.*` prefix (`BOARDCRAFT_*`). No profile-specific config files and no default credentials in the image.

### Local development database via Spring Boot Docker Compose support
`compose.yaml` at the repository root defines the PostgreSQL service. The backend includes `spring-boot-docker-compose` as an optional, development-only dependency (it is not packaged into the jar) and points it at `../compose.yaml`, so `./mvnw spring-boot:run` starts PostgreSQL and wires the connection without any environment variables. The same file has an `app` service behind the compose profile `app` that runs the full image (`docker compose --profile app up`); the profile keeps it from starting during backend development. *Alternative*: default datasource credentials in `application.yaml`. Rejected: it would ship working default credentials in the production image.

### Database migrations with Flyway on startup
Migrations live in `backend/src/main/resources/db/migration` (`V1__baseline.sql` initially empty apart from a comment, so the history table exists). Startup fails if migration fails, which satisfies the spec without extra code. A small failure analyzer turns a failed database connection at startup into a short message naming the connection and the environment variables to check, instead of a long stack trace.

### Health via Actuator, details hidden
Only the `health` endpoint is exposed over HTTP; `show-details: never`. The database health indicator drives `UP`/`DOWN` and HTTP 200/503. The connection pool's connection timeout is lowered from 30 to 5 seconds so that the health endpoint answers quickly when the database is down.

### Version comes from Git, injected at build time
The Maven project version is the CI-friendly `${revision}` property with the default `0.0.0-dev`. The Dockerfile takes build arguments `APP_VERSION` and `GIT_COMMIT` and passes them to Maven (`-Drevision=...`); the Spring Boot Maven plugin's `build-info` goal records them, and `GET /api/info` returns name, version and commit from `BuildProperties`. CI sets `APP_VERSION` from the same `docker/metadata-action` output that produces the image tags (`1.2.3` for tag `v1.2.3`, `edge` on the default branch), so image tag, image label and reported version cannot drift apart. *Alternative*: maintaining the version by hand in `pom.xml`. Rejected: it needs a commit per release and can disagree with the tag.

`/api/info` is public. That is acceptable for a self-hosted tool at this stage; `user-auth` can restrict it if wanted.

### Tests against real PostgreSQL with Testcontainers
Integration tests use Testcontainers' PostgreSQL module with Spring Boot's `@ServiceConnection`. GitHub-hosted runners provide Docker, so the same tests run locally and in CI. *Alternative*: H2. Rejected: it does not support PostgreSQL features (JSONB) that the whiteboard will rely on.

### Container image
Multi-stage `Dockerfile`:
1. Node stage (on `$BUILDPLATFORM`): `npm ci && npm run build`.
2. JDK 25 stage (on `$BUILDPLATFORM`): copy frontend `dist/` into static resources, `./mvnw package -DskipTests -Drevision=$APP_VERSION`, extract the Spring Boot layered jar. Tests are skipped here because the `backend` CI job already ran them in the same workflow run.
3. Runtime stage: Eclipse Temurin 25 JRE, layers copied in for better caching, dedicated non-root user, `HEALTHCHECK` that requests `/actuator/health` on the configured port. The Temurin JRE image contains neither curl nor wget, so the check is a small Java class (`docker/HealthCheck.java`) compiled in the build stage, instead of installing an HTTP client only for this purpose.

Build stages run on the build platform because their output (static files, jar) is architecture-independent; only the thin runtime stage is per-architecture, which keeps `arm64` builds under QEMU fast.

### CI/CD: one workflow, publish gated on checks
`.github/workflows/ci.yml`, triggered on every push (branches and `v*` tags) and on pull requests:
- `backend`: set up JDK 25 with Maven cache, `./mvnw verify` (includes Testcontainers tests).
- `frontend`: set up Node with npm cache, `npm ci`, lint, typecheck, test, build.
- `image`: needs both; Buildx with QEMU builds `linux/amd64,linux/arm64` on every run, so a broken image is caught on pull requests. `docker/metadata-action` derives tags and OCI labels: `edge` + `sha-<short>` on the default branch; `X.Y.Z`, `X.Y` and `latest` on `vX.Y.Z` tags; only the full version on pre-release tags. GitHub Actions cache backs Buildx layers.

The image is **pushed only when the ref is the default branch or a `v*` tag**; pull requests and other branches build without pushing.

Details:
- The image name is the literal lowercase `ghcr.io/marc2016/boardcraft`. The repository is named `Boardcraft`, and registry references must be lowercase, so `${{ github.repository }}` is not used for it.
- Permissions follow least privilege: `contents: read` for the workflow, `packages: write` only on the `image` job, authenticating with `GITHUB_TOKEN`.
- A concurrency group per ref cancels superseded runs on branches and pull requests, but never on the default branch or tags.

Keeping publishing in the same workflow, as a dependent job, guarantees an image is only published when the checks of that same run passed. *Alternative*: separate release workflow, rejected because it would need extra wiring to depend on CI results.

## Risks / Trade-offs

- [The jar built locally without the frontend has no UI] → Documented: local development uses the Vite dev server; the full app is run via the image or `docker compose --profile app up`.
- [SPA fallback could swallow API or asset 404s] → Fallback excludes `/api/`, `/actuator/`, `/ws` and file-like paths; covered by tests for both spec scenarios.
- [Multi-arch builds under QEMU are slow] → Only the runtime stage is built per architecture; build stages run natively.
- [A branch with an open pull request runs CI twice, once for the push and once for the pull request] → Accepted for now so that branches without a pull request are verified too; the concurrency group limits waste.
- [GHCR packages are private on first publish] → README notes that the package visibility must be set once in the GitHub package settings if the image should be public.
- [Testcontainers needs Docker in CI] → Available on GitHub-hosted Ubuntu runners; self-hosted runners would need Docker.
- [The shadcn CLI downloads components from its registry] → If the registry is not reachable from the build environment, the same component sources are added by hand.

## Migration Plan

1. Make `main` the default branch on GitHub. The repository currently has only the `claude/setup-openspec` branch, and `edge` images are built from the default branch.
2. Delete the Node.js scaffold (`package.json`, `server/`, `client/`) and replace `.gitignore`/`.dockerignore` contents for Java + Node.
3. Add backend, frontend, Dockerfile, compose file, workflow and README.

Rollback: nothing is deployed yet; reverting the change's commits restores the previous state.
