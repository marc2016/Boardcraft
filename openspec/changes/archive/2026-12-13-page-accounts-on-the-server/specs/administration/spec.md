## MODIFIED Requirements

### Requirement: Finding accounts
The administration SHALL offer a search over display names and email addresses, a filter and an order for the list of accounts, and SHALL say how many of all accounts match. The filter SHALL offer administrators, disabled accounts, unconfirmed email addresses, accounts that never signed in, accounts signed in now, and each way to sign in. The order SHALL offer name, last sign-in, creation and number of owned boards.

#### Scenario: Searching
- **WHEN** an administrator types "linus" into the search
- **THEN** only accounts whose name or email address contains it are listed, and the list says "1 of 3 accounts"

#### Scenario: Filtering
- **WHEN** an administrator chooses "Never signed in"
- **THEN** only accounts without a sign-in are listed

#### Scenario: Ordering
- **WHEN** an administrator chooses "Boards, most first"
- **THEN** the account that owns the most boards is listed first

## ADDED Requirements

### Requirement: Paging accounts on the server
The server SHALL search, filter, sort and page the accounts of the administration, and the list SHALL show 50 at a time with a way to the previous and the next page.

#### Scenario: Paging
- **WHEN** an instance has 63 accounts and an administrator opens the list
- **THEN** it shows the first 50 with "1–50 of 63", and "Next" shows the other 13

#### Scenario: New search starts over
- **WHEN** an administrator on the second page types into the search
- **THEN** the list shows the first page of the accounts that match
