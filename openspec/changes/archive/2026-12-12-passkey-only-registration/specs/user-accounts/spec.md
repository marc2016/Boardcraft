## ADDED Requirements

### Requirement: Registration with a passkey
Boardcraft SHALL let a person create an account with an email address, a display name and a passkey, without a password, as long as registration is open. The same rules as for registration with a password SHALL apply to the email address, the name, the first account and the confirmation of the address. The account SHALL be created only when the passkey has been accepted, and SHALL then have this passkey and no password.

#### Scenario: Successful registration with a passkey
- **WHEN** a person registers with an unused email address, a name and a passkey created in the browser's dialog, and email delivery is not configured
- **THEN** the account is created without a password, the passkey appears in its list of passkeys
- **AND** the person is signed in

#### Scenario: Signing in later
- **WHEN** a person who registered with a passkey signs out and later signs in with that passkey
- **THEN** the person is signed in as that account

#### Scenario: Passkey dialog cancelled
- **WHEN** a person starts registering with a passkey and closes the browser's dialog without creating one
- **THEN** no account is created, and the email address stays free to register

#### Scenario: Email address already in use
- **WHEN** a person starts registering with a passkey with an email address that an account already uses, in any letter case
- **THEN** the browser's dialog is not opened, no account is created and the person is told that the address is already in use

#### Scenario: Address taken in the meantime
- **WHEN** a person creates the passkey, but another account was registered with the same address after the dialog was opened
- **THEN** no account is created and the person is told that the address is already in use

#### Scenario: Registration is closed
- **WHEN** registration is closed and a person tries to register with a passkey
- **THEN** no account is created

#### Scenario: First account
- **WHEN** a person registers with a passkey and no account exists yet
- **THEN** the new account is an administrator

#### Scenario: Registration with a passkey and email delivery
- **WHEN** a person registers with a passkey and email delivery is configured
- **THEN** the account is created with the passkey, a message with a confirmation link is sent to the address, and the person is not signed in
- **AND** after the address was confirmed, the person can sign in with the passkey

### Requirement: An account keeps a way to sign in
Boardcraft SHALL NOT let a person remove the last way to sign in to the own account. Ways to sign in are a password, a passkey and a connected OIDC provider.

#### Scenario: Removing the last passkey without a password
- **WHEN** an account has one passkey, no password and no connected OIDC provider, and its owner tries to remove the passkey
- **THEN** the passkey is not removed and the person is told to set a password or add another passkey first

#### Scenario: Removing a passkey when another way remains
- **WHEN** an account has a password, or another passkey, or a connected OIDC provider, and its owner removes a passkey
- **THEN** the passkey is removed

#### Scenario: Removing the password without another way
- **WHEN** an account has a password, no passkey and no connected OIDC provider, and its owner tries to remove the password
- **THEN** the password is not removed and the person is told to add a passkey first

### Requirement: Removing the password
A signed-in person SHALL be able to remove the password of the own account when the account keeps another way to sign in: a passkey or a connected OIDC provider. Removing it SHALL require the current password and SHALL end all other sessions of the account. The account SHALL then be able to set a password again.

#### Scenario: Removing the password with a passkey
- **WHEN** a signed-in person whose account has a passkey enters the current password and removes the password
- **THEN** the account has no password, signing in with the old password is refused, and the other sessions of the account have ended while the current one continues
- **AND** signing in with the passkey still works

#### Scenario: Wrong current password
- **WHEN** a signed-in person tries to remove the password with a wrong current password
- **THEN** nothing is changed and the person is told that the current password is wrong

#### Scenario: Setting a password again
- **WHEN** a person has removed the password and later sets a new one of at least 10 characters
- **THEN** the new password is in effect

## MODIFIED Requirements

### Requirement: Passkeys
A signed-in person SHALL be able to add passkeys to the account, to see them with a name, the date they were added and the date they were last used, and to remove them. Boardcraft SHALL offer to add a passkey right after registration with a password. A person SHALL be able to sign in with a passkey without typing an email address or a password.

#### Scenario: Offer after registration
- **WHEN** a person has registered with a password and is signed in for the first time
- **THEN** Boardcraft offers to set up a passkey, and the person can accept or skip

#### Scenario: No offer after registering with a passkey
- **WHEN** a person has registered with a passkey and is signed in for the first time
- **THEN** Boardcraft does not offer to set up a passkey

#### Scenario: Adding a passkey
- **WHEN** a signed-in person adds a passkey and completes the browser's dialog
- **THEN** the passkey appears in the account's list with the name the person gave it

#### Scenario: Signing in with a passkey
- **WHEN** a person chooses to sign in with a passkey and confirms with a passkey that belongs to an account
- **THEN** the person is signed in as that account

#### Scenario: Removed passkey
- **WHEN** a person removes a passkey and later tries to sign in with it
- **THEN** the sign-in is refused

#### Scenario: Browser without passkey support
- **WHEN** the browser does not support passkeys
- **THEN** the web app does not offer them and the other ways to sign in keep working

### Requirement: Password reset
A person who forgot the password SHALL be able to set a new one through a reset link that works once. When email delivery is configured, the person SHALL be able to request the link for an email address, and the answer SHALL be the same whether or not the address belongs to an account. When email delivery is not configured, the web app SHALL tell the person to ask an administrator for a link. Setting a new password through a link SHALL end all sessions of the account.

#### Scenario: Requesting a link by email
- **WHEN** email delivery is configured and a person requests a reset for the address of an account
- **THEN** a message with a reset link is sent to that address
- **AND** the link works for 1 hour

#### Scenario: Link sent by email confirms the address
- **WHEN** a person whose email address is not confirmed yet sets a new password through a link that was sent by email
- **THEN** the email address counts as confirmed

#### Scenario: Unknown address
- **WHEN** a person requests a reset for an address that no account uses
- **THEN** no message is sent and the person sees the same confirmation as for a known address

#### Scenario: Setting a new password
- **WHEN** a person opens a valid reset link and enters a new password of at least 10 characters
- **THEN** the new password is in effect, the old one is not, and all sessions of the account have ended

#### Scenario: Account without a password
- **WHEN** the owner of an account that has no password, for example one registered with a passkey, sets a password through a valid reset link
- **THEN** the account has that password and the person can sign in with it, and its passkeys keep working

#### Scenario: Link no longer valid
- **WHEN** a person opens a reset link that was used already or has expired
- **THEN** the password is not changed and the person is told that the link is no longer valid

#### Scenario: Without email delivery
- **WHEN** email delivery is not configured and a person opens the "forgot password" page
- **THEN** the page says that an administrator can create a reset link, and offers no form to request one
