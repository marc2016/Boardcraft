## ADDED Requirements

### Requirement: A disabled account cannot be used
Boardcraft SHALL NOT sign a person in to a disabled account, whichever way the person uses: password, passkey or OIDC provider. The person SHALL be told that the account is disabled. A wrong password SHALL still give the same answer as for an unknown address. A session of a disabled account SHALL be treated as not signed in.

#### Scenario: Password
- **WHEN** a person submits the email address and the correct password of a disabled account
- **THEN** the person is not signed in and is told that the account is disabled

#### Scenario: Wrong password
- **WHEN** a person submits the email address of a disabled account with a wrong password
- **THEN** the answer is the same as for an unknown address

#### Scenario: Passkey
- **WHEN** a person uses a passkey of a disabled account
- **THEN** the person is not signed in and is told that the account is disabled

#### Scenario: OIDC provider
- **WHEN** a person whose account is disabled signs in at the OIDC provider
- **THEN** the sign-in page is shown with the message that the account is disabled

#### Scenario: Password reset
- **WHEN** a person sets a new password for a disabled account through a reset link
- **THEN** the account stays disabled
