## MODIFIED Requirements

### Requirement: Public product website
Boardcraft SHALL have a public website that says what the product is, shows what it looks like and explains how to run it, reachable without signing in.

#### Scenario: Visitor opens the website
- **WHEN** a visitor opens the website's address in a browser
- **THEN** a page is displayed that names Boardcraft, describes it as a collaborative whiteboard that teams host themselves, and links to the source repository

#### Scenario: Visitor wants to try it
- **WHEN** a visitor looks for a way to run Boardcraft
- **THEN** the page shows the commands that start the current build and where to find the instructions for a server

#### Scenario: First screen fits a laptop
- **WHEN** a visitor opens the website in a window at least 1024 pixels wide and 560 pixels tall
- **THEN** the heading, the buttons and the whole screenshot of the app are visible without scrolling
