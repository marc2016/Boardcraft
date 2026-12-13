## ADDED Requirements

### Requirement: Creating accounts for other people
An administrator SHALL be able to create an account for somebody with a name, an email address and a language, whether registration is open or closed. The account SHALL have no password; its owner SHALL choose one through a link that works once and for 7 days. The admin log SHALL record the creation.

#### Scenario: Registration closed
- **WHEN** registration is closed and an administrator adds an account for "Grace Hopper", grace@example.com
- **THEN** the account exists without a password and the admin log says the administrator created it

#### Scenario: Address in use
- **WHEN** an administrator adds an account with an address that already has one
- **THEN** nothing is created and the dialog says the address is in use

### Requirement: Delivering the invitation
When the instance sends email, the link to choose a password SHALL be sent to the new account's address in its language, and using it SHALL confirm the address. When it does not, the dialog SHALL show the link once to be passed on, and the address SHALL count as confirmed.

#### Scenario: With email
- **WHEN** an administrator adds an account on an instance that sends email
- **THEN** the person gets an email with the link and the dialog says so without showing the link

#### Scenario: Without email
- **WHEN** an administrator adds an account on an instance without email
- **THEN** the dialog shows the link with the time until which it works, and a button to copy it

#### Scenario: Choosing the first password
- **WHEN** the person opens the link
- **THEN** the page reads "Choose your password", and afterwards they can sign in with it
