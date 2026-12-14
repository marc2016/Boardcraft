## ADDED Requirements

### Requirement: Website in the languages of the app
The website SHALL be available in every language of the app, with every text a visitor sees or a screen reader announces translated, and SHALL let the visitor switch between the languages.

#### Scenario: Visitor opens a language
- **WHEN** a visitor opens the German page of the website
- **THEN** every heading, paragraph, button, picture description and label is in German, and the page names its language as German

#### Scenario: First visit in another language
- **WHEN** a visitor whose browser prefers a language of the app other than English opens the English page for the first time
- **THEN** the page in that language is shown instead

#### Scenario: Visitor picks a language
- **WHEN** a visitor picks a language from the language menu
- **THEN** the page in that language is shown, and the choice is kept for the next visit

#### Scenario: Text without translation
- **WHEN** a text on the website is added or changed without its translations
- **THEN** the check of the website fails and names the missing texts
