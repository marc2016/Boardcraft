## ADDED Requirements

### Requirement: Managing disposable email domains
Administrators SHALL see how many domains the list of disposable email domains holds, and SHALL be able to add own domains to the pool and to allow domains that are wrongly listed, one domain per line. The more specific entry SHALL win. Invalid domains SHALL be refused without changing anything, and every change SHALL be recorded in the log of administrator actions.

#### Scenario: Adding a domain
- **WHEN** an administrator adds a domain to the blocked domains
- **THEN** new addresses at that domain and its subdomains are refused

#### Scenario: Allowing a listed domain
- **WHEN** an administrator allows a domain that is on the list
- **THEN** people can register with addresses at that domain again

#### Scenario: Invalid entry
- **WHEN** an administrator saves an entry that is not a domain
- **THEN** the change is refused with a hint and the domains stay as they were

#### Scenario: Creating an account with a throwaway address
- **WHEN** an administrator creates an account or changes the address of one to an address in the pool
- **THEN** the change is refused
