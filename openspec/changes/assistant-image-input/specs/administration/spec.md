## ADDED Requirements

### Requirement: Whether an own model reads images
For a server key with an own address, the section "AI assistant" SHALL offer a switch "The model reads images", off for a new key, that decides whether people can attach pictures and whether the assistant looks at images of a board.

#### Scenario: Switching it on
- **WHEN** an administrator switches "The model reads images" on for an own server
- **THEN** boards that use the server's key show the attach button in the assistant panel
