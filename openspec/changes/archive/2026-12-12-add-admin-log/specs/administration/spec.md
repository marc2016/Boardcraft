## ADDED Requirements

### Requirement: Log of administrator actions
The server SHALL record every successful administrator action with its time, the administrator, the action and the account acted on: disabling and enabling an account, granting and revoking the administrator role, creating a password reset link, deleting an account with the number of its boards and what became of them, and changing a setting of the instance with the new values of the settings that changed. Names SHALL be kept as they were at the time. Refused actions SHALL NOT be recorded.

#### Scenario: Disabling is logged
- **WHEN** Ada, an administrator, disables the account of Grace
- **THEN** the log has an entry that Ada disabled Grace, with the time

#### Scenario: A deleted account stays readable
- **WHEN** Ada deletes Grace's account and takes over her two boards
- **THEN** the entry still names Grace and says that two boards were taken over

#### Scenario: Only changes of settings
- **WHEN** an administrator saves the settings and only registration was changed
- **THEN** the entry names only that registration was closed

#### Scenario: Refused
- **WHEN** an administrator tries to disable the own account and is refused
- **THEN** nothing is logged

### Requirement: Reading the log
The administration page SHALL show the log newest first, 50 entries at a time, with a way to show older entries. Only administrators SHALL be able to read the log.

#### Scenario: Reading
- **WHEN** an administrator opens the administration
- **THEN** a section "Log" lists the latest entries, each with who did what to whom and when

#### Scenario: Not an administrator
- **WHEN** a person who is not an administrator requests the log
- **THEN** the request is refused
