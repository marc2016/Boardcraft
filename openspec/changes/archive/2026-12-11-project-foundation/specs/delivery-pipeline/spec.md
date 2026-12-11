# Spec Delta

## Purpose

Defines how every change to Boardcraft is verified automatically and how release container images are built and published to the GitHub Container Registry.

## ADDED Requirements

### Requirement: Continuous integration on every change
Every push and every pull request SHALL trigger an automated check that builds the backend and the frontend and runs all automated tests and static checks defined for them; the check SHALL fail if any step fails.

#### Scenario: Passing change
- **WHEN** a pull request is opened whose code builds and whose tests and static checks pass
- **THEN** the CI check reports success on the pull request

#### Scenario: Failing test
- **WHEN** a push contains a failing backend or frontend test
- **THEN** the CI check reports failure and names the failing step

### Requirement: Backend tests against a real database
Backend integration tests SHALL run against a real PostgreSQL instance in CI, not an in-memory substitute, so that migrations and queries are verified on the production database engine.

#### Scenario: Migrations verified in CI
- **WHEN** CI runs the backend tests
- **THEN** all database migrations are applied to a PostgreSQL instance and the tests run against it

### Requirement: Container image build is verified
CI SHALL build the container image on every pull request without publishing it, so that a broken image build is detected before merge.

#### Scenario: Broken Dockerfile
- **WHEN** a pull request breaks the container image build
- **THEN** the CI check fails and no image is published

### Requirement: Image publishing to GHCR
Images SHALL be published to `ghcr.io/marc2016/boardcraft` only from the default branch and from version tags, and only after the checks of the same run have passed.

#### Scenario: Push to default branch
- **WHEN** a commit is pushed to the default branch and CI passes
- **THEN** an image tagged `edge` and `sha-<short commit SHA>` is published

#### Scenario: Version tag
- **WHEN** a tag of the form `vX.Y.Z` is pushed and CI passes
- **THEN** images tagged `X.Y.Z`, `X.Y` and `latest` are published

#### Scenario: Pre-release tag
- **WHEN** a tag with a pre-release suffix such as `v1.2.3-rc.1` is pushed and CI passes
- **THEN** an image tagged `1.2.3-rc.1` is published
- **AND** the `latest` and `X.Y` tags are not moved

#### Scenario: Pull request
- **WHEN** CI runs for a pull request
- **THEN** no image is pushed to the registry

#### Scenario: Push to another branch
- **WHEN** a commit is pushed to a branch that is not the default branch
- **THEN** no image is pushed to the registry

#### Scenario: Failing checks
- **WHEN** a commit on the default branch fails a test or static check
- **THEN** no image is pushed to the registry

### Requirement: Image runs on common server architectures
Published images SHALL support both `linux/amd64` and `linux/arm64`.

#### Scenario: Pull on ARM server
- **WHEN** an operator pulls the image on an `arm64` host
- **THEN** a native `arm64` image is used

### Requirement: Image runs as non-root
The published image SHALL run the application as a non-root user.

#### Scenario: Process user
- **WHEN** a container is started from the published image
- **THEN** the application process does not run as root

### Requirement: Container health check
The published image SHALL declare a container health check that reflects the application's health endpoint.

#### Scenario: Healthy container
- **WHEN** a container is started from the published image with a reachable database
- **THEN** the container's health status becomes healthy

#### Scenario: Unhealthy application
- **WHEN** the application inside the container reports itself unhealthy
- **THEN** the container's health status becomes unhealthy

### Requirement: Image traceability
Published images SHALL carry metadata linking them to the source repository, the commit they were built from and their version, and the application inside SHALL report that same version.

#### Scenario: Inspect image labels
- **WHEN** an operator inspects a published image
- **THEN** its labels include the source repository URL, the commit revision and the version

#### Scenario: Image version matches application version
- **WHEN** a container is started from the image tagged `1.2.3`
- **THEN** the application reports version `1.2.3`
