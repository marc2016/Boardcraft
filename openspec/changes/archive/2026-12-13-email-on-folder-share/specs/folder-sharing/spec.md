## ADDED Requirements

### Requirement: Email to people a folder is shared with
When the owner shares a folder with a person and email delivery is configured, the system SHALL send that person one email naming the owner, the folder and the role, with a link to the folder. It SHALL send nothing for the boards that come with the folder, nothing to accounts whose address is not confirmed or that are disabled, and nothing when a role changes.

#### Scenario: Shared as a viewer
- **WHEN** Ada shares the folder "Workshops", which holds the board "Kickoff", with Grace as a viewer
- **THEN** Grace receives one email "Ada shared the folder "Workshops" with you" with a link to the folder, and no email about "Kickoff"
