## MODIFIED Requirements

### Requirement: List of accounts
The administration SHALL list all accounts with their display name, email address, whether they are an administrator, whether they are disabled, the ways they can sign in (password, passkeys, OIDC provider), whether the email address is confirmed, how many boards they own, when they were created and when they last signed in.

#### Scenario: Accounts are listed
- **WHEN** an administrator opens the administration page
- **THEN** every account is listed with these details

#### Scenario: Disabled account
- **WHEN** an administrator opens the administration page and an account is disabled
- **THEN** that account is marked "Disabled"

## ADDED Requirements

### Requirement: Disabling and enabling an account
An administrator SHALL be able to disable another account and to enable it again. Disabling SHALL end all sessions of the account at once and close the boards the person has open. A disabled account SHALL keep its boards, memberships and ways to sign in, and SHALL stay listed as a member of its boards.

#### Scenario: Disabling
- **WHEN** an administrator disables an account whose person is signed in
- **THEN** the person's next request is treated as not signed in

#### Scenario: Open board
- **WHEN** an administrator disables an account whose person has a board open
- **THEN** the live connection of that board is ended

#### Scenario: Enabling
- **WHEN** an administrator enables a disabled account
- **THEN** the person can sign in again and finds the boards as they were

### Requirement: Granting and revoking the administrator role
An administrator SHALL be able to make another account an administrator and to take the role away from another administrator. The change SHALL take effect with the next request of that account.

#### Scenario: Granting
- **WHEN** an administrator makes an account an administrator
- **THEN** that account can open the administration and use its API

#### Scenario: Revoking
- **WHEN** an administrator takes the role away from another administrator
- **THEN** that account's requests to the administration API are refused with status 403

### Requirement: Deleting an account
An administrator SHALL be able to delete another account. The account, its ways to sign in, its sessions, its folders and its memberships SHALL be removed. When the account owns boards, the administrator SHALL choose whether to become the owner of these boards or to delete them for good; without that choice nothing SHALL be deleted. What the person drew on other people's boards SHALL stay.

#### Scenario: Account without boards
- **WHEN** an administrator deletes an account that owns no board
- **THEN** the account is gone from the list, and nobody can sign in with it

#### Scenario: Taking over the boards
- **WHEN** an administrator deletes an account and chooses to take over its boards
- **THEN** the administrator is the owner of every board the account owned, the other members keep their roles, and boards that were in the account's trash are in the administrator's trash

#### Scenario: Deleting the boards
- **WHEN** an administrator deletes an account and chooses to delete its boards
- **THEN** these boards no longer exist for any of their members

#### Scenario: No choice made
- **WHEN** a request deletes an account that owns boards without saying what happens to them
- **THEN** the request is refused and nothing changes

#### Scenario: Member of other boards
- **WHEN** an administrator deletes an account that is a member of somebody else's board
- **THEN** the person is no longer listed as a member, and the elements the person made are still on the board

#### Scenario: Dialog
- **WHEN** an administrator chooses "Delete account…" for an account that owns boards
- **THEN** a dialog names the account and the number of its boards and offers "Take over the boards" and "Delete the boards", with "Take over the boards" chosen

### Requirement: An administrator cannot lock the instance
An administrator SHALL NOT be able to disable or delete the own account or to take the administrator role away from it. The web app SHALL NOT offer these actions for the own account.

#### Scenario: Own account through the API
- **WHEN** an administrator requests to disable, to delete or to remove the role of the own account
- **THEN** the request is refused and nothing changes

#### Scenario: Own account in the web app
- **WHEN** an administrator opens the actions of the own account
- **THEN** only the password reset link is offered
