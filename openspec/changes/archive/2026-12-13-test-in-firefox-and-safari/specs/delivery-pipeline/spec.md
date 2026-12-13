## ADDED Requirements

### Requirement: Browser tests in Chromium, Firefox and WebKit
CI SHALL run the end-to-end browser tests of the web app in Chromium, Firefox and WebKit, the engine of Safari, and SHALL fail when they fail in any of the three. A test that needs what only one browser offers MAY be skipped in the others, and SHALL name the reason.

#### Scenario: A test fails only in WebKit
- **WHEN** a change makes an end-to-end test fail in WebKit but pass in Chromium and Firefox
- **THEN** the CI check fails and no image is published

#### Scenario: A test that needs DevTools
- **WHEN** a test drives the browser through a Chromium DevTools session
- **THEN** it runs in Chromium and is skipped in Firefox and WebKit with the reason
