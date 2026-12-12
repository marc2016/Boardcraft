## ADDED Requirements

### Requirement: Ways to register
When the browser supports passkeys, the registration page SHALL offer creating the account with a passkey as the first way, asking only for the email address and the name, and SHALL offer registering with a password as the other way. When the browser does not support passkeys, the page SHALL show only the form with a password.

#### Scenario: Browser with passkey support
- **WHEN** a person opens the registration page in a browser that supports passkeys
- **THEN** the page asks for the email address and the name and offers to create the account with a passkey
- **AND** it offers to register with a password instead

#### Scenario: Choosing a password instead
- **WHEN** the person chooses to register with a password
- **THEN** the page shows the field for the password, keeping the email address and the name already entered

#### Scenario: Browser without passkey support
- **WHEN** a person opens the registration page in a browser that does not support passkeys
- **THEN** the page shows the form with email address, name and password and does not mention passkeys

#### Scenario: Dialog cancelled
- **WHEN** the person starts creating the account with a passkey and closes the browser's dialog
- **THEN** the registration page stays open with the entered values, and says that no account was created

### Requirement: Removing the password in the settings
When the account has a password, the settings section "Password" SHALL offer to remove it, asking for the current password. After the password was removed, the section SHALL show that the account has no password and offer to set one. When the server refuses, the section SHALL show why.

#### Scenario: Offer to remove
- **WHEN** a person whose account has a password opens the settings page
- **THEN** the section "Password" offers to remove the password

#### Scenario: Password removed
- **WHEN** the person enters the current password and removes the password
- **THEN** the section says that the account has no password and offers "Set password"

#### Scenario: Removal refused
- **WHEN** the person tries to remove the password of an account without a passkey and without a connected OIDC provider
- **THEN** the section says that a passkey must be added first, and the password stays

#### Scenario: No password
- **WHEN** a person whose account has no password opens the settings page
- **THEN** the section "Password" does not offer to remove a password
