# delivery-pipeline Specification

## Purpose

Defines how every change to Boardcraft is verified automatically and how release container images are built and published to the GitHub Container Registry.

## Requirements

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
CI SHALL build both container images, the frontend image and the server image, on every pull request without publishing them, so that a broken image build is detected before merge.

#### Scenario: Broken Dockerfile
- **WHEN** a pull request breaks the build of either container image
- **THEN** the CI check fails and no image is published

### Requirement: Image publishing to GHCR
Images SHALL be published to `ghcr.io/marc2016/boardcraft-frontend` and `ghcr.io/marc2016/boardcraft-server` only from the default branch and from version tags, and only after the checks of the same run have passed. Both images SHALL be published together and with the same tags.

#### Scenario: Push to default branch
- **WHEN** a commit is pushed to the default branch and CI passes
- **THEN** both images are published, each tagged `edge` and `sha-<short commit SHA>`

#### Scenario: Version tag
- **WHEN** a tag of the form `vX.Y.Z` is pushed and CI passes
- **THEN** both images are published, each tagged `X.Y.Z`, `X.Y` and `latest`

#### Scenario: Pre-release tag
- **WHEN** a tag with a pre-release suffix such as `v1.2.3-rc.1` is pushed and CI passes
- **THEN** both images are published, each tagged `1.2.3-rc.1`
- **AND** the `latest` and `X.Y` tags of neither image are moved

#### Scenario: Pull request
- **WHEN** CI runs for a pull request
- **THEN** no image is pushed to the registry

#### Scenario: Push to another branch
- **WHEN** a commit is pushed to a branch that is not the default branch
- **THEN** no image is pushed to the registry

#### Scenario: Failing checks
- **WHEN** a commit on the default branch fails a test or static check
- **THEN** no image is pushed to the registry

#### Scenario: One image cannot be built
- **WHEN** a commit on the default branch breaks the build of one of the two images
- **THEN** neither image is pushed to the registry

### Requirement: Image runs on common server architectures
Each published image SHALL support both `linux/amd64` and `linux/arm64`.

#### Scenario: Pull on ARM server
- **WHEN** an operator pulls the frontend image or the server image on an `arm64` host
- **THEN** a native `arm64` image is used

### Requirement: Image runs as non-root
Each published image SHALL run its process as a non-root user.

#### Scenario: Process user
- **WHEN** a container is started from the published frontend image or the published server image
- **THEN** its process does not run as root

### Requirement: Container health check
Each published image SHALL declare a container health check. The check of the server image SHALL reflect the application's health endpoint; the check of the frontend image SHALL reflect whether it is able to deliver the web app.

#### Scenario: Healthy container
- **WHEN** a container is started from the published server image with a reachable database
- **THEN** the container's health status becomes healthy

#### Scenario: Unhealthy application
- **WHEN** the application inside the server container reports itself unhealthy
- **THEN** the container's health status becomes unhealthy

#### Scenario: Healthy frontend container
- **WHEN** a container is started from the published frontend image with a server address configured
- **THEN** the container's health status becomes healthy, whether or not the server part is reachable

### Requirement: Image traceability
Each published image SHALL carry metadata linking it to the source repository, the commit it was built from and its version. The application inside the server image SHALL report that same version, and both images published from one commit SHALL carry the same version.

#### Scenario: Inspect image labels
- **WHEN** an operator inspects a published frontend image or server image
- **THEN** its labels include the source repository URL, the commit revision and the version

#### Scenario: Image version matches application version
- **WHEN** a container is started from the server image tagged `1.2.3`
- **THEN** the application reports version `1.2.3`

#### Scenario: Same version on both images
- **WHEN** an operator inspects the frontend image and the server image tagged `1.2.3`
- **THEN** both report version `1.2.3` and the same commit revision in their labels

### Requirement: Composed product is verified before publishing
CI SHALL start the frontend image and the server image built from the change together with a PostgreSQL database and verify from the outside, through the frontend part only, that the product works as a whole. The check SHALL run on every pull request and every push, and no image SHALL be published from a run in which it fails.

#### Scenario: Working composition
- **WHEN** CI runs for a change whose two images work together
- **THEN** the check confirms that the start page is delivered, that a deep link returns the entry page, that an API request is answered by the server part, that a missing file and an unknown API path return 404, and that both containers report themselves healthy
- **AND** the check passes

#### Scenario: Broken forwarding
- **WHEN** a change breaks the forwarding of API requests from the frontend part to the server part
- **THEN** the check fails and no image is published

#### Scenario: Web app delivery rules are verified
- **WHEN** the check runs
- **THEN** it confirms that the entry page must be revalidated and that a content-hashed asset may be cached for at least one year as immutable
