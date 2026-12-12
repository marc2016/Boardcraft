# Spec Delta

## MODIFIED Requirements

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
