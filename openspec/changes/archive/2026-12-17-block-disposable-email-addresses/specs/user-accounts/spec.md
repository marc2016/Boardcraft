## ADDED Requirements

### Requirement: Disposable email addresses are refused
Boardcraft SHALL refuse an address whose domain, or a domain above it, is in the pool of disposable email domains, whenever an address is set: at registration, when a person changes the own address, and when an administrator creates an account or changes its address.

#### Scenario: Registering with a throwaway address
- **WHEN** somebody registers with an address of a disposable email service
- **THEN** no account is created and the person is asked for a regular email address

#### Scenario: Subdomain of a listed domain
- **WHEN** somebody registers with an address at a subdomain of a listed domain
- **THEN** the registration is refused as well

#### Scenario: Changing to a throwaway address
- **WHEN** a signed-in person changes the own address to one of a disposable email service
- **THEN** the change is refused and the address stays as it was

#### Scenario: Pool of domains
- **WHEN** Boardcraft decides whether a domain is disposable
- **THEN** it uses the list of known disposable domains bundled with it and refreshed daily from its source, plus the domains administrators added, minus the domains they allowed

#### Scenario: Existing account
- **WHEN** an account already has an address whose domain is added to the pool later
- **THEN** the account keeps the address and its owner can still sign in

#### Scenario: Source not reachable
- **WHEN** the server cannot fetch the list from its source
- **THEN** it keeps the list it has and keeps refusing the domains on it
