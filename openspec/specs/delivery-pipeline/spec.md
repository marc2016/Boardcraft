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
Each published image SHALL carry metadata linking it to the source repository, the commit it was built from and its version. The application inside the server image and the web app inside the frontend image SHALL each report that same version and commit, and both images published from one commit SHALL carry the same version.

#### Scenario: Inspect image labels
- **WHEN** an operator inspects a published frontend image or server image
- **THEN** its labels include the source repository URL, the commit revision and the version

#### Scenario: Image version matches application version
- **WHEN** a container is started from the server image tagged `1.2.3`
- **THEN** the application reports version `1.2.3`

#### Scenario: Frontend image version matches web app version
- **WHEN** a container is started from the frontend image tagged `1.2.3` and built from commit A
- **THEN** its `/version.json` reports version `1.2.3` and commit A
- **AND** the web app it delivers reports the same version and commit as its own build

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

### Requirement: Every OpenSpec change names its issue
CI SHALL check on every push and pull request that each active change under `openspec/changes/` names at least one GitHub issue as `Issue: #<n>` (several as `Issue: #<n>, #<m>`) near the top of its `proposal.md`, and that each number is an issue of the repository and not a pull request. The check SHALL fail and name the change when this does not hold.

#### Scenario: Change with its issue
- **WHEN** a push contains an active change whose proposal starts with `Issue: #32` and issue 32 exists
- **THEN** the OpenSpec check passes

#### Scenario: Change without an issue
- **WHEN** a push contains an active change whose proposal names no issue
- **THEN** the OpenSpec check fails and names the change

#### Scenario: Unknown number
- **WHEN** an active change names a number that is no issue of the repository, or that is a pull request
- **THEN** the OpenSpec check fails and names the change and the number

#### Scenario: Older archived changes
- **WHEN** CI runs on a commit that contains archived changes from before this rule, without an issue
- **THEN** the OpenSpec check does not fail because of them

### Requirement: A pull request closes the issues of the changes it archives
For a pull request, CI SHALL check that each change the pull request moves into `openspec/changes/archive/` names its issue, and that the pull request description closes that issue with `Closes #<n>`, `Fixes #<n>` or `Resolves #<n>`. The check SHALL run again when the description is edited.

#### Scenario: Pull request closes the issue
- **WHEN** a pull request archives a change of issue 32 and its description says `Closes #32`
- **THEN** the OpenSpec check passes

#### Scenario: Pull request forgets the issue
- **WHEN** a pull request archives a change of issue 32 and its description does not close issue 32
- **THEN** the OpenSpec check fails and names the missing `Closes #32`

#### Scenario: Description fixed
- **WHEN** the description of that pull request is edited to add `Closes #32`
- **THEN** the OpenSpec check runs again and passes

#### Scenario: Change still in progress
- **WHEN** a pull request adds or edits an active change without archiving it
- **THEN** the OpenSpec check does not require `Closes #<n>` in the description

### Requirement: End-to-end tests on emulated phones and tablets
The automated check SHALL run the frontend's end-to-end tests also on an emulated phone and an emulated tablet with touch input and their screen sizes, in portrait and in landscape, and SHALL fail when one of them fails.

#### Scenario: Touch gesture broken
- **WHEN** a pull request breaks the double tap that starts editing a note
- **THEN** the CI check fails on the phone or tablet tests and names the failing test

#### Scenario: Layout reaches beyond the window
- **WHEN** a change makes an island reach beyond the window of a phone in landscape
- **THEN** the CI check fails

### Requirement: Script tests cannot hang
The test of the setup and update scripts SHALL stop a run that still waits for input after one minute and count it as failed, and the CI job that runs it SHALL be stopped after ten minutes, so that a waiting test fails the check instead of holding up the runs that follow it on main.

#### Scenario: Script asks more than the test answers
- **WHEN** the update script asks more questions in the test's terminal than the test types answers for
- **THEN** that run is stopped after a minute, the test names the command and fails, and the CI check reports failure

### Requirement: Release notes come from the changelog
The repository SHALL keep a `CHANGELOG.md` with one section per released version, and CI SHALL refuse to publish images for a version tag whose version has no section with content in it.

#### Scenario: Tag with notes
- **WHEN** the tag `v1.2.3` is pushed and `CHANGELOG.md` has a section `## [1.2.3]` with text
- **THEN** the checks pass and both images are published

#### Scenario: Tag without notes
- **WHEN** the tag `v1.2.3` is pushed and `CHANGELOG.md` has no section `## [1.2.3]`, or an empty one
- **THEN** the CI check fails naming the missing section
- **AND** neither image is pushed to the registry

### Requirement: A GitHub release for every version tag
After both images of a version tag are published, CI SHALL create a GitHub release for that tag, titled with the version, whose notes are the changelog section of that version followed by the commands to pull both images. A tag with a pre-release suffix SHALL produce a pre-release.

#### Scenario: Release
- **WHEN** CI passes for the tag `v1.2.3`
- **THEN** a GitHub release `Boardcraft 1.2.3` exists for that tag with the notes of `1.2.3` and the pull commands for `ghcr.io/marc2016/boardcraft-server:1.2.3` and `ghcr.io/marc2016/boardcraft-frontend:1.2.3`
- **AND** it is marked as the latest release

#### Scenario: Pre-release
- **WHEN** CI passes for the tag `v1.2.3-rc.1`
- **THEN** the GitHub release for that tag is marked as a pre-release

#### Scenario: Images not published
- **WHEN** CI fails for a version tag
- **THEN** no GitHub release is created for it

#### Scenario: Run repeated
- **WHEN** the release job runs again for a tag whose release exists already
- **THEN** the notes of that release are replaced and no second release is created

### Requirement: Browser tests against the composed product
CI SHALL run browser tests against the frontend image and the server image built from the change, started together with a PostgreSQL database, without mocking any request. They SHALL register accounts, create a board, store a sticky note and see a change of another person live. No image SHALL be published from a run in which they fail. The same tests SHALL be runnable locally against any instance.

#### Scenario: Working product
- **WHEN** CI runs for a change whose web app and server agree
- **THEN** the browser tests create a board with a note, find the note after a reload, and a second account that joins through an invite link sees a change of the first one live

#### Scenario: Web app and server disagree
- **WHEN** a change makes the web app send what the server does not accept
- **THEN** the browser tests fail and no image is published

#### Scenario: Locally against a running instance
- **WHEN** a developer sets `BOARDCRAFT_REAL_URL` to a running instance and runs `npm run test:e2e:real`
- **THEN** the same tests run against that instance

### Requirement: Browser tests in Chromium, Firefox and WebKit
CI SHALL run the end-to-end browser tests of the web app in Chromium, Firefox and WebKit, the engine of Safari, and SHALL fail when they fail in any of the three. A test that needs what only one browser offers MAY be skipped in the others, and SHALL name the reason.

#### Scenario: A test fails only in WebKit
- **WHEN** a change makes an end-to-end test fail in WebKit but pass in Chromium and Firefox
- **THEN** the CI check fails and no image is published

#### Scenario: A test that needs DevTools
- **WHEN** a test drives the browser through a Chromium DevTools session
- **THEN** it runs in Chromium and is skipped in Firefox and WebKit with the reason
