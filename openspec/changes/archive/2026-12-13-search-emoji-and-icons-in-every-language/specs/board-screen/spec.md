## MODIFIED Requirements

### Requirement: Emoji tab
The emoji tab SHALL show the emoji of the shipped set in their categories (such as "Smileys & Emotion" and "Flags"), the emoji used last on the device first, each with its name as its label. The names of the emoji and of the categories SHALL be those of the interface language. Parts that only build other emoji, such as single skin-tone swatches and single regional letters, SHALL not be offered.

#### Scenario: Recently used emoji
- **WHEN** an editor has placed 🚀 and opens the emoji tab again
- **THEN** 🚀 is the first of the emoji used last

#### Scenario: Category
- **WHEN** an editor chooses the category "Flags"
- **THEN** only flags are shown, each named after its country or meaning

#### Scenario: Names in the interface language
- **WHEN** an editor whose interface is German opens the emoji tab
- **THEN** the categories read "Smileys & Emotionen", "Flaggen" and so on, and each emoji is labelled with its German name

#### Scenario: Emoji on a phone
- **WHEN** an editor opens the emoji tab on a phone-sized screen
- **THEN** the picker lies inside the window, covers no island, and its emoji can be hit with a finger

### Requirement: Searching emoji
The search of the emoji tab SHALL find emoji by name, by keyword and by shortcode, and SHALL show results while typing. Names and keywords SHALL be searched in every language of the app, whatever language the interface shows, ignoring case and accents.

#### Scenario: Searching by keyword
- **WHEN** an editor types "party"
- **THEN** 🎉 and the other emoji with that keyword are shown, names before keywords

#### Scenario: Searching by shortcode
- **WHEN** an editor types ":+1"
- **THEN** 👍 is shown first

#### Scenario: Searching in another language
- **WHEN** an editor whose interface is English types "Herz"
- **THEN** the heart emoji are shown, as for "heart"

#### Scenario: Without accents
- **WHEN** an editor types "cafe"
- **THEN** the emoji with "café" in a name or keyword are shown

#### Scenario: Nothing found
- **WHEN** an editor types a word no emoji matches
- **THEN** the picker says that nothing was found and the board is not changed

### Requirement: Searching icons
The search of the icon picker SHALL find icons by name, by alias and by category, and SHALL show results while typing. The categories SHALL be named in the interface language and searched in every language of the app. Common words of every app language SHALL find the icons named with the English word, such as "Haus" finding the home icons.

#### Scenario: Searching
- **WHEN** an editor chooses the icon tool and types "bulb"
- **THEN** the picker shows the lightbulb icons, each with its name, while the search field keeps the focus

#### Scenario: Searching by category
- **WHEN** an editor types "weather"
- **THEN** the icons of the category "Weather" are shown, even those whose name does not contain the word

#### Scenario: Searching in another language
- **WHEN** an editor types "Mülleimer" or "Wetter"
- **THEN** the trash icons, or the icons of the category "Weather", are shown

#### Scenario: Categories in the interface language
- **WHEN** an editor whose interface is German opens the icons tab
- **THEN** the categories are named in German, such as "Wetter"

#### Scenario: Nothing found
- **WHEN** an editor types a word no icon matches
- **THEN** the picker says that nothing was found and the board is not changed
