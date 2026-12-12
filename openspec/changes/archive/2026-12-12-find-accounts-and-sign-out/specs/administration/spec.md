## ADDED Requirements

### Requirement: Finding accounts
The administration SHALL offer a search over display names and email addresses, a filter and an order for the list of accounts, and SHALL say how many of all accounts it shows. The filter SHALL offer administrators, disabled accounts, unconfirmed email addresses, accounts that never signed in, accounts signed in now, and each way to sign in. The order SHALL offer name, last sign-in, creation and number of owned boards.

#### Scenario: Searching
- **WHEN** an administrator types "linus" into the search
- **THEN** only accounts whose name or email address contains it are listed, and the list says "1 of 3 accounts"

#### Scenario: Filtering
- **WHEN** an administrator chooses "Never signed in"
- **THEN** only accounts without a sign-in are listed

#### Scenario: Ordering
- **WHEN** an administrator chooses "Boards, most first"
- **THEN** the account that owns the most boards is listed first

### Requirement: Signing an account out everywhere
The administration SHALL list how many sessions each account has, and an administrator SHALL be able to end every session of another account without disabling it. Open boards of that account SHALL close. The action SHALL be written to the admin log. The own account SHALL NOT be signed out this way.

#### Scenario: Signing someone out
- **WHEN** an administrator chooses "Sign out everywhere" for an account with two sessions
- **THEN** both sessions end, the account can sign in again, and the log reads that the administrator signed the account out everywhere

#### Scenario: Own account
- **WHEN** an administrator asks the server to sign out their own account everywhere
- **THEN** the request is refused
