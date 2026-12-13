# Translate the app

Issue: #15

## Why

Boardcraft speaks only English. Many of the people who use it in workshops speak German or another European language and would rather read the app in their own language. Each person should choose the language themselves, and the choice should follow them to every device.

## What Changes

- The web app is available in English, German, French, Spanish, Italian, Dutch, Polish and Portuguese. Every text is translated: pages, the board screen, dialogs, menus, error messages, and the names that screen readers read.
- A language setting on the settings page: one of the languages, each named in itself ("Deutsch", "Français"), or "Match the browser". It is stored with the account, so that it follows the person to every device.
- Before sign-in, for guests, and while a person has not chosen, the browser's preferred languages decide; English is the fallback.
- Dates, times and numbers are written the way the chosen language writes them, and `<html lang>` names the language of the page.
- The emails the server sends (confirming an address, resetting a password, being added to a board) are written in the recipient's language. Errors already reach the web app as reasons, which the web app words in the chosen language.
- All texts of a language live in one file. Adding a language later means adding one file and one entry in the list of languages.
- A test checks that every text exists in every language with the same placeholders. The existing tests keep running in English.
- Not part of this: the website, the documentation, and the names people give their boards, folders and templates.

## Capabilities

### New Capabilities

- `translations`: the languages of the app, how a person's language is chosen and stored, and what is translated.

### Modified Capabilities

None. The settings page gains a section, which `translations` describes.

## Impact

- Frontend: a small translation module of its own (`frontend/src/i18n/`), no new dependency. Every component with text changes, mostly by replacing a string with a call.
- Backend: a column `language` on `accounts` (migration), the field in the account view, an endpoint to set it, and the email texts in every language.
- Work goes in three pull requests, so that the board screen, where the table element (#188) is being built at the same time, comes last: (1) the module, the setting, the shell, sign-in and settings pages, error messages and emails; (2) boards, folders, templates and administration; (3) the board screen, including whatever #188 has added by then.
