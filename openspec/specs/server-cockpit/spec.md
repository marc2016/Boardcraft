# server-cockpit Specification

## Purpose

Defines how each server instance reports its load and what administrators see of it in the cockpit of the administration.

## Requirements

### Requirement: Server instances report their load
Every running server instance SHALL write a heartbeat to the database every 5 seconds with its name, version, start time, the number of live connections, people connected, guests among them, open boards, JVM heap use and database pool use. An instance that stops cleanly SHALL remove its heartbeat.

#### Scenario: A running instance reports
- **WHEN** an instance has been running for a few seconds
- **THEN** the database holds its heartbeat with the time of the last report

#### Scenario: People open boards
- **WHEN** two people have the same board open and one of them a second tab
- **THEN** the next heartbeat counts three connections, two people and one open board

### Requirement: History of the load
Every instance SHALL keep one sample of its connections, people, open boards and heap use per minute, and samples older than two hours SHALL be deleted.

#### Scenario: Samples are kept
- **WHEN** an instance has run for ten minutes
- **THEN** the cockpit shows a history of about ten points

### Requirement: Cockpit for administrators
The administration SHALL offer a cockpit with one entry per server instance: its name, version, running since, last report, whether it is reachable, connections, people, guests, open boards, heap and database pool use. It SHALL show totals across the reachable instances (people online, guests, connections, open boards) together with the number of registered accounts, and the people online of the last hour summed per minute.

#### Scenario: One instance
- **WHEN** an administrator opens the administration page of an installation with one server
- **THEN** the cockpit shows that one instance as reachable, marked as the one that answered

#### Scenario: Other users
- **WHEN** a signed-in user who is not an administrator requests the cockpit
- **THEN** the response has status 403

#### Scenario: No personal data
- **WHEN** the cockpit is shown
- **THEN** it holds counts only, and no names, accounts or boards

### Requirement: Unreachable instances
An instance whose last heartbeat is older than 30 seconds SHALL be shown as unreachable and left out of the totals. An instance without a heartbeat for a day SHALL be removed.

#### Scenario: An instance stops reporting
- **WHEN** an instance last reported a minute ago
- **THEN** the cockpit shows it as unreachable with the time of its last report

### Requirement: Cockpit refreshes by itself
While the administration page is open and visible, the cockpit SHALL refresh its figures every 5 seconds without reloading the page.

#### Scenario: Load changes
- **WHEN** more people open boards while an administrator watches the cockpit
- **THEN** the figures change within a few seconds
