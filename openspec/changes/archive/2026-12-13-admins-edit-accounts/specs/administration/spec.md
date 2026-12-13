## ADDED Requirements

### Requirement: Editing another account
An administrator SHALL be able to change the display name and the email address of another account and to mark its email address as confirmed. An address set by an administrator SHALL count as confirmed only when the administrator marks it so. Names and addresses SHALL be checked as at registration, and an address in use by another account SHALL be refused. The own account SHALL NOT be edited here. Every change SHALL be logged.

#### Scenario: Fixing a name and an address
- **WHEN** an administrator changes the name and the address of another account and marks the address confirmed
- **THEN** the account has the new name and the new, confirmed address, and the admin log names what changed

#### Scenario: Address in use
- **WHEN** an administrator gives an account the address of another account
- **THEN** the change is refused and nothing changes

### Requirement: Removing ways to sign in of another account
An administrator SHALL be able to see the passkeys of another account, remove one of them, and disconnect its OIDC identity. A removal that would leave the account without a password, a passkey and an OIDC identity SHALL be refused. Every removal SHALL be logged.

#### Scenario: Lost passkey
- **WHEN** an administrator removes one of two passkeys of an account
- **THEN** the account keeps the other one and the admin log shows the removal

#### Scenario: Last way to sign in
- **WHEN** an administrator tries to disconnect the OIDC identity of an account that has neither password nor passkey
- **THEN** the change is refused
