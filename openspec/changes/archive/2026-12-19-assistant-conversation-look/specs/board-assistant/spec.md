## ADDED Requirements

### Requirement: Times in the conversation
The panel SHALL show requests and answers as distinct bubbles, show the time of every turn that has one, and mark where a new day starts with "Today", "Yesterday" or the date. The server SHALL store the time with every kept turn.

#### Scenario: A kept conversation from yesterday
- **WHEN** the person opens the panel and the kept conversation started yesterday
- **THEN** a separator "Yesterday" stands above those turns and each turn shows its time

#### Scenario: A new request today
- **WHEN** the person sends a request after that
- **THEN** a separator "Today" stands above the new request, and the request and its answer show their times
