## ADDED Requirements

### Requirement: Email to people added to a board

When the owner adds a person to a board by their email address and email delivery is
configured, the system SHALL send that person an email naming the owner, the board and
the role, with a link to the board. It SHALL send nothing to accounts whose address is
not confirmed or that are disabled, and nothing when someone joins through an invite
link.

#### Scenario: Added as an editor

- **WHEN** Ada adds Grace to the board "Design review" as an editor
- **THEN** Grace receives an email "Ada added you to the board "Design review"" with a link to the board

#### Scenario: Address not confirmed

- **WHEN** the owner adds a person whose address is not confirmed yet
- **THEN** no email is sent

#### Scenario: No email delivery

- **WHEN** email delivery is not configured
- **THEN** adding a member works as before and no email is sent
