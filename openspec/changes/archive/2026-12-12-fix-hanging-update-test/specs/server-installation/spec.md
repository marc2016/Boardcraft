# Spec Delta

## ADDED Requirements

### Requirement: New optional settings that belong together are asked about once
When one paragraph of the settings template brings several optional settings that `.env` does not mention, the update script SHALL name them and ask once whether to set them up, defaulting to no. On no, all of them SHALL be left out without further questions; on yes, each SHALL be asked for as a single new optional setting.

#### Scenario: Group declined
- **WHEN** the S3 paragraph of the template has several settings that `.env` does not mention and the person answers the question whether to set them up with nothing
- **THEN** the script asks no value for them and adds all of them to `.env` commented out

#### Scenario: Group set up
- **WHEN** the person answers yes to setting up the mail server paragraph
- **THEN** the script asks for each of its settings, and an empty answer leaves that one out

#### Scenario: Single new optional setting
- **WHEN** a paragraph brings only one new optional setting
- **THEN** the script asks for its value directly, as for any new optional setting
