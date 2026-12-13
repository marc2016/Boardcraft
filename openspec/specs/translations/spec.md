# translations Specification

## Purpose

Defines the languages Boardcraft speaks: which texts are translated, how the language is chosen and kept, and how emails follow the recipient's language.

## Requirements

### Requirement: Languages of the app

The web app SHALL be available in English, German, French, Spanish, Italian, Dutch, Polish and Portuguese. All texts the web app shows or gives to screen readers SHALL be in the chosen language, including pages, the board screen, dialogs, menus, error messages and accessible names. Content people write, such as names of boards and text on notes, SHALL NOT be translated.

#### Scenario: German chosen

- **WHEN** a person has chosen German and opens the boards page
- **THEN** headings, buttons and menus are in German

#### Scenario: Accessible names follow the language

- **WHEN** a screen reader reads a toolbar button while German is chosen
- **THEN** it reads the German name of the tool

### Requirement: Choosing the language

The settings page SHALL have a language section that offers every language, each named in its own language, and "Match the browser". A choice SHALL be stored with the account and apply on every device the person signs in to. It SHALL take effect at once, without reloading the page.

#### Scenario: Choice follows to another device

- **WHEN** a person chooses German on one device and signs in on another
- **THEN** the app is in German on the other device

#### Scenario: Back to the browser's language

- **WHEN** a person chooses "Match the browser"
- **THEN** the stored choice is removed and the browser's language decides

### Requirement: Language without a choice

When no language is chosen, for example before sign-in, for guests and for accounts without a choice, the first of the browser's preferred languages that the app supports SHALL decide. If none is supported, English SHALL be used. The last language shown in a browser SHALL be kept there, so that pages before sign-in keep it.

#### Scenario: Browser prefers German

- **WHEN** a person who has not chosen a language opens the app in a browser that prefers German
- **THEN** the app is in German

#### Scenario: Unsupported browser language

- **WHEN** the browser prefers only Japanese
- **THEN** the app is in English

#### Scenario: After signing out

- **WHEN** a person with German chosen signs out
- **THEN** the sign-in page is in German

### Requirement: Dates, numbers and the page language

Dates, times and numbers SHALL be formatted for the chosen language, and the `lang` attribute of the page SHALL name it.

#### Scenario: Date in German

- **WHEN** German is chosen and a comment shows when it was written
- **THEN** the date is written the German way, for example "13.12.2026, 09:30"

### Requirement: Emails in the recipient's language

Emails the server sends SHALL be in the recipient's chosen language, and in English without one. Registering through the web app SHALL keep the language it showed as the new account's language, so that the confirmation email and later ones are in that language.

#### Scenario: Password reset in German

- **WHEN** a person with German chosen asks to reset the password
- **THEN** the email's subject and text are in German

#### Scenario: Confirmation after registering in German

- **WHEN** a person registers while the web app shows German
- **THEN** the confirmation email is in German

### Requirement: Every text in every language

Each language SHALL have the same texts with the same values in them. Adding a language SHALL need only a file of texts, the server's email texts and an entry in the list of languages. A check SHALL fail when a text is missing in a language or takes different values.

#### Scenario: Missing German text

- **WHEN** a developer adds an English text without a German one
- **THEN** the type check and the tests fail
