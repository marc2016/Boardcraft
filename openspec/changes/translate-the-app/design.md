## Context

About 200 components carry English text directly in JSX and in attributes such as `aria-label`. The server answers errors with a reason code and a sentence; `frontend/src/lib/errors.ts` already maps the codes to the sentences the app shows. Three emails are written in Java (`AccountService`, `MemberMails`). Per-account settings exist already for the toolbar (`account_toolbars`). Dates use `Intl.DateTimeFormat(undefined, …)`, so they follow the browser, not a choice.

## Goals / Non-Goals

**Goals:** English and German everywhere in the web app and in emails; a choice per account; one file per language; type-checked keys.

**Non-Goals:** right-to-left languages; translating content people write; the website and documentation; translating server log lines or messages only administrators see in logs.

## Decisions

### Own small module instead of a library

`frontend/src/i18n/` holds `en.ts` (the source), `de.ts`, a `LanguageProvider` and a hook `useT()`. Texts are nested objects by area (`settings.appearance.title`). A text is a string with `{name}` placeholders, or, where a number decides the form, an object `{ one, other }` chosen with `Intl.PluralRules`. `de.ts` is typed as `Messages` derived from `en.ts`, so a missing or extra key fails the type check; a unit test also compares the placeholders of each text.

Alternatives: `react-i18next` or `FormatJS` bring ICU messages, lazy loading and tooling, but cost ~30–50 kB, add a dependency and loose string keys. For two languages and ~1,000 short texts, a typed object is enough and simpler to review. If a third language with complex grammar comes, switching to ICU messages stays possible because every text already goes through one function.

Code outside React (`errors.ts`, `format.ts`, `templates/rating.ts`) reads the current language from the module (`currentLanguage()`), which the provider keeps up to date; a change of language re-renders the app from the provider.

### How the language is chosen

1. The account's choice, if signed in and set (`en` or `de`).
2. Otherwise the first of `navigator.languages` whose base language is supported.
3. Otherwise English.

The last language used in this browser is kept in `localStorage`, so that the sign-in page after a sign-out stays in the person's language and the first paint does not flash English. Guests on shared boards and phone guests (QR notes) have no account and use steps 2 and 3.

### Storage on the server

A nullable column `language varchar(8)` on `accounts` (null = not chosen, follow the browser) in a new Flyway migration. `AccountView` gains `language`. `PUT /api/account/language` with `{ "language": "de" | "en" | null }` sets it; unknown values answer 400 `invalid_language`. The server knows the list of supported languages for validation and emails.

### Emails

Email texts move into `messages_en.properties` and `messages_de.properties` read through Spring's `MessageSource`. The recipient's account language decides; without one, English. (An invite to someone without an account stays English, as the server does not know their language.) Registration sends the language the web app was showing, so the confirmation email of a new account matches the page it was asked from.

### German wording

German addresses the person with "du", like most collaboration tools and the informal tone of workshops. Terms kept the same throughout, in a short glossary at the top of `de.ts`: Board, Haftnotiz, Element, Ordner, Vorlage, Mitglied, Gast, Werkzeugleiste. Keyboard shortcuts stay the same in both languages.

### Tests

Unit and board tests render in English: the test setup fixes the language to `en`, so the existing tests keep their text queries. New tests render a few screens in German and check the language setting. Playwright runs with locale `en-US` (its default) and gets one test that switches to German.

### Three pull requests

The change is applied in three PRs, all under this change, the last one archiving it and closing #15: (1) module, setting, shell, sign-in pages, settings, errors, emails; (2) boards, folders, templates, administration; (3) board screen, after or alongside #188. Until PR 3, the board screen stays English even when German is chosen.

## Risks / Trade-offs

- [Long German words break tight layouts such as the toolbar and menus] → check the board screen, menus and dialogs in German on phone and desktop widths with screenshots; allow wrapping or shorter wording where needed.
- [Texts added later in English only] → the type check catches keys missing in German; plain English strings in new code are left to review, as no automatic check for them is planned.
- [Conflicts with #188, which edits the board screen] → board screen last.

## Open Questions

- "du" or "Sie" in German (default: du).
