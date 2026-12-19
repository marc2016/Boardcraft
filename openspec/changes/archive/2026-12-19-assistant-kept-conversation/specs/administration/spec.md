## ADDED Requirements

### Requirement: Keeping assistant conversations
The section "AI assistant" SHALL offer a switch "Keep assistant conversations", on for a new instance, with a hint that conversations are kept encrypted for 30 days and are visible only to their person. Switching it off SHALL, after a confirmation, delete every stored conversation and stop storing new ones.

#### Scenario: Switching it off
- **WHEN** an administrator switches keeping off and confirms
- **THEN** no conversation is stored on the server any more, and panels keep their conversation in the tab
