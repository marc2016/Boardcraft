## ADDED Requirements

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
