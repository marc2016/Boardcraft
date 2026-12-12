## ADDED Requirements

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
