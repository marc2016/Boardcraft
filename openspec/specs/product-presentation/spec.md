# product-presentation Specification

## Purpose

Defines how Boardcraft presents itself to people who do not run it yet: the public product website and the repository's README, and how truthful and current they are kept.

## Requirements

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

### Requirement: Website tells the truth about the stage of the project
The website SHALL state the current stage of the project and SHALL NOT present anything that is not built as if it were.

#### Scenario: Status is visible
- **WHEN** a visitor opens the website
- **THEN** the first screen states that Boardcraft is in early development

#### Scenario: Unbuilt parts are labelled
- **WHEN** the website shows a picture of something that does not exist in the app yet
- **THEN** the picture is labelled as a design preview

#### Scenario: Pictures of the app are real
- **WHEN** the website shows a picture that is presented as the app
- **THEN** it is a screenshot taken from the app

#### Scenario: Roadmap shows what is done and what is planned
- **WHEN** a visitor reads the roadmap on the website
- **THEN** every step is marked as done or as planned

### Requirement: Website is published automatically
The website SHALL be republished automatically whenever its source changes on the default branch, without a manual step.

#### Scenario: Change on the default branch
- **WHEN** a commit that changes the website's source is pushed to the default branch
- **THEN** the public website shows that change after the publishing run has finished

#### Scenario: Change elsewhere
- **WHEN** a commit that does not touch the website's source is pushed
- **THEN** the website is not republished

### Requirement: Website makes no third-party requests
The website SHALL load everything it needs from its own origin and SHALL NOT contact any other service when it is opened.

#### Scenario: Opening the page
- **WHEN** a browser loads the website
- **THEN** every request goes to the website's own origin

### Requirement: Website carries the Boardcraft look
The website SHALL use the look of the app: the drafting-board backdrop, floating surfaces and the glass look, which the visitor can switch off. It SHALL respect the system's wish for reduced transparency and for reduced motion.

#### Scenario: Glass look switched off
- **WHEN** a visitor turns off the glass look with the switch on the page
- **THEN** the surfaces become opaque and the backdrop stays

#### Scenario: Reduced transparency requested by the system
- **WHEN** the visitor's system asks for reduced transparency
- **THEN** the surfaces are opaque and the switch cannot turn the glass look on

#### Scenario: Reduced motion requested by the system
- **WHEN** the visitor's system asks for reduced motion
- **THEN** buttons change colour without moving

### Requirement: Website works on narrow screens
The website SHALL be usable from phone to desktop width without horizontal scrolling of the page.

#### Scenario: Phone width
- **WHEN** the website is opened at a width of 390 px
- **THEN** the page does not scroll horizontally and all sections are readable

### Requirement: README shows the product
The repository's README SHALL show what Boardcraft looks like and what works today with screenshots of the app, describe every built feature grouped by area, state the stage of the project, list the roadmap with the state of each step, and give a quick start.

#### Scenario: Reader opens the repository
- **WHEN** a reader opens the repository's front page
- **THEN** they see a screenshot of the app, the stage of the project and a way to start it without scrolling through technical reference first

#### Scenario: Reader looks for a feature
- **WHEN** a reader looks in the README for a feature that is in the current build
- **THEN** it is described under "What works today", and work that is not merged appears only in the roadmap with its state

### Requirement: Screenshots can be retaken with one command
The pictures and the recordings of the app in the README and on the website SHALL be produced by a single documented command from the built app, so that they can be brought up to date whenever the look of the app changes.

#### Scenario: Look of the app changed
- **WHEN** a developer runs the documented command after changing the look of the app
- **THEN** the pictures in the README and on the website and the recordings on the website are replaced with current ones
- **AND** no running server is needed for it

#### Scenario: Only some pictures
- **WHEN** a developer names a part of a file name after the command
- **THEN** only the pictures and recordings whose file names contain it are retaken

### Requirement: Website presents every built feature
The website SHALL describe every feature that is in the current build, grouped by area, and SHALL show what is still being built only with its state, such as in review, in progress or planned. A feature that is built but hidden in the app SHALL NOT be presented as a feature. A feature that works only after it is set up, such as with a key or a setting of the administrator, SHALL say what it needs.

#### Scenario: Visitor looks for a feature
- **WHEN** a visitor reads the features on the website
- **THEN** every feature that is built is described there, with at least one picture or recording per area

#### Scenario: Work that is not merged
- **WHEN** the website names work that is not in the current build
- **THEN** it is shown in the roadmap with its state and not among the features

#### Scenario: Feature hidden in the app
- **WHEN** a feature is merged but the app hides it from people for now
- **THEN** neither the website nor the README presents it among the features

#### Scenario: Feature that needs to be set up
- **WHEN** the website describes a feature that works only once a key is stored or an administrator switches it on, such as the assistant panel
- **THEN** its description says what has to be set up and by whom

### Requirement: Recordings respect reduced motion
The website SHALL play its recordings of the app only muted, and SHALL NOT start them on its own when the system asks for reduced motion.

#### Scenario: Recording comes into view
- **WHEN** a recording scrolls into view and the system does not ask for reduced motion
- **THEN** it plays muted in a loop, and it pauses when it leaves the view

#### Scenario: Reduced motion requested by the system
- **WHEN** the visitor's system asks for reduced motion
- **THEN** the recordings show their controls and wait to be started

### Requirement: Product film plays only when started
The website SHALL offer a product film with voice and music that walks through the features, SHALL start it only when the visitor presses play, SHALL NOT load it before that, and SHALL offer subtitles in English and German.

#### Scenario: Visitor opens the website
- **WHEN** a visitor opens the website
- **THEN** the film shows a poster picture and its controls, does not play and is not downloaded

#### Scenario: Visitor starts the film
- **WHEN** the visitor presses play
- **THEN** the film plays with sound, and subtitles in English or German can be turned on in the player

### Requirement: Recordings show the main features
The recordings on the website and the product film SHALL show the main features of the current build at work, including the assistant panel and the workshop tools for voting, anonymous feedback and group work, and SHALL NOT show a feature that the app hides.

#### Scenario: Visitor looks for the newer workshop tools
- **WHEN** a visitor watches the recordings under "In motion"
- **THEN** there is a recording each of the assistant panel, dot voting, the mood meter, anonymous areas and breakout rooms

#### Scenario: Visitor watches the film
- **WHEN** a visitor plays the product film
- **THEN** it has a scene for each of these features and does not offer the hidden Miro import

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
