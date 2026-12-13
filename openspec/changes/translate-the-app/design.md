## Context

About 200 components carry English text directly in JSX and in attributes such as `aria-label`. The server answers errors with a reason code and a sentence; `frontend/src/lib/errors.ts` already maps the codes to the sentences the app shows. Three emails are written in Java (`AccountService`, `MemberMails`). Per-account settings exist already for the toolbar (`account_toolbars`). Dates use `Intl.DateTimeFormat(undefined, …)`, so they follow the browser, not a choice.

## Goals / Non-Goals

**Goals:** English, German, French, Spanish, Italian, Dutch, Polish and Portuguese everywhere in the web app and in emails; a choice per account; one file per language; type-checked keys.

**Non-Goals:** right-to-left languages; translating content people write; the website and documentation; translating server log lines or messages only administrators see in logs.

## Decisions

### Own small module instead of a library

`frontend/src/i18n/` holds `en.ts` (the source), one file per other language (`de.ts`, `fr.ts`, `es.ts`, `it.ts`, `nl.ts`, `pl.ts`, `pt.ts`), a `LanguageProvider` and a hook `useT()`. Texts are nested objects by area (`t.settings.appearance.title`). A text is a string, or, where it holds values, a function of typed arguments (`deleted: (count: number) => …`); a helper `plural(language, count, { one, other })` picks the form with `Intl.PluralRules`. Every other language file is typed as `Messages`, the type of `en.ts`, so a missing key or a different argument list fails the type check; a unit test also compares the keys of all files.

Alternatives: `react-i18next` or `FormatJS` bring ICU messages, lazy loading and tooling, but cost ~30–50 kB, add a dependency and loose string keys. For a handful of languages and ~1,000 short texts, typed objects are enough and simpler to review. If a language with complex grammar comes, switching to ICU messages stays possible because every text already goes through one object. Only the chosen language's file is loaded: the others are separate chunks loaded on demand, so the bundle grows little.

Code outside React (`errors.ts`, `format.ts`, `templates/rating.ts`) reads the current language from the module (`currentLanguage()`), which the provider keeps up to date; a change of language re-renders the app from the provider.

### How the language is chosen

1. The account's choice, if signed in and set (`en`, `de`, `fr`, `es`, `it`, `nl`, `pl`, `pt`).
2. Otherwise the first of `navigator.languages` whose base language is supported.
3. Otherwise English.

The last language used in this browser is kept in `localStorage`, so that the sign-in page after a sign-out stays in the person's language and the first paint does not flash English. Guests on shared boards and phone guests (QR notes) have no account and use steps 2 and 3.

### Storage on the server

A nullable column `language varchar(8)` on `accounts` (null = not chosen, follow the browser) in migration V20 (shared folders, #175, follow with V21). `AccountView` gains `language`. `PUT /api/account/language` with `{ "language": "de" | … | null }` sets it; unknown values answer 400 `invalid_language`. The server knows the list of supported languages for validation and emails.

### Emails

Email texts move into one `mail/mails_<language>.properties` per language, read with a `ResourceBundle` without falling back to the server's own locale; `mails.properties` holds English, which also stands in for a missing text. The recipient's account language decides; without one, English. Registration sends the language the web app was showing and keeps it as the new account's language, so the confirmation email and later ones match the page the person registered on; they can switch to "Match the browser" in the settings. Accounts created through OIDC start without a language.

### Wording

Every language addresses the person informally (German "du", French "tu", Spanish "tú", Italian "tu", Dutch "je", Polish "ty", Portuguese "tu"), as Marc chose for German. Portuguese is written as in Portugal; Brazilian browsers (`pt-BR`) get it too. Each file starts with a short glossary of the terms it keeps the same throughout (German: Board, Haftnotiz, Element, Ordner, Vorlage, Mitglied, Gast, Werkzeugleiste). The translations other than German are written without a native speaker's review; people who speak them can correct the files later. Keyboard shortcuts stay the same in every language.

### Tests

Unit and board tests render in English: the test setup fixes the language to `en`, so the existing tests keep their text queries. New tests render a few screens in German and check the language setting. Playwright runs with locale `en-US` (its default) and gets one test that switches to German.

### Three pull requests

The change is applied in three PRs, all under this change, the last one archiving it and closing #15: (1) module, setting, shell, sign-in pages, settings, errors, emails; (2) boards, folders, templates, administration; (3) board screen, after or alongside #188. Until PR 3, the board screen stays English even when German is chosen.

## Risks / Trade-offs

- [Translations without a native speaker's review read stiffly or are wrong in places] → plain, short sentences; a glossary per language; corrections are one-file changes.
- [Long German words break tight layouts such as the toolbar and menus] → check the board screen, menus and dialogs in German on phone and desktop widths with screenshots; allow wrapping or shorter wording where needed.
- [Texts added later in English only] → the type check catches keys missing in any language; plain English strings in new code are left to review, as no automatic check for them is planned.
- [Conflicts with #188, which edits the board screen] → board screen last.

## Open Questions

None. Marc chose "du" for German (Dec 2026).
