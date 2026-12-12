# Spec Delta

## ADDED Requirements

### Requirement: Settings page on phones and tablets
The settings page SHALL fit a phone and a tablet in portrait and in landscape without the page scrolling sideways, its fields and buttons SHALL take at least 44 px in height on a device whose main pointer is coarse, and a focused field SHALL stay visible above the on-screen keyboard.

#### Scenario: Phone in portrait
- **WHEN** a user opens the settings page on a phone held upright
- **THEN** every section is shown in one column and nothing reaches beyond the window

#### Scenario: Typing a new password
- **WHEN** a user taps a password field near the bottom of the page on a phone
- **THEN** the page scrolls so that the field stays visible above the on-screen keyboard
