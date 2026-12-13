## ADDED Requirements

### Requirement: Acting on several accounts
The account list SHALL let an administrator select accounts on the shown page, all but their own, and disable, enable or delete the selected accounts together. Every account changed SHALL get its own entry in the admin log. Changing the page, the search, the filter or the order SHALL clear the selection.

#### Scenario: Disabling several
- **WHEN** an administrator selects Grace and Linus and activates "Disable"
- **THEN** both accounts are disabled and the admin log has an entry for each

### Requirement: Deleting several accounts
Deleting selected accounts SHALL ask once, naming the accounts, and, when they own boards, SHALL ask once whether the administrator takes them over or they are deleted. When some accounts cannot be changed or deleted, the others SHALL still be, and the failures SHALL be named.

#### Scenario: Deleting several
- **WHEN** an administrator selects Grace, who owns 3 boards, and Linus, chooses "Delete…", "Delete the boards" and confirms
- **THEN** both accounts and Grace's boards are deleted

#### Scenario: Not the own account
- **WHEN** an administrator looks at their own account in the list
- **THEN** it has no checkbox
