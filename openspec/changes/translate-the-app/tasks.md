## 1. Module and setting (PR 1)

- [x] 1.1 `frontend/src/i18n/`: `en.ts` and one file per language (de, fr, es, it, nl, pl, pt) loaded on demand, `LanguageProvider`, `useT()`, plurals, `currentLanguage()`, `<html lang>`
- [x] 1.2 Choosing the language: account, browser languages, English; kept in `localStorage`
- [x] 1.3 Backend: migration with `accounts.language`, `AccountView.language`, `PUT /api/account/language`, tests
- [x] 1.4 Settings section "Language" with every language, named in itself, and "Match the browser"
- [x] 1.5 Dates, times and numbers in the chosen language (`format.ts`, comments, ratings)
- [x] 1.6 Translate the shell, sign-in and registration pages, settings page, join page, not-found page, update notice, error messages
- [x] 1.7 Emails in the recipient's language via `MessageSource`; registration passes the shown language
- [x] 1.8 Tests: keys equal in all languages; language choice; settings; tests stay English

## 2. Boards and administration (PR 2)

- [ ] 2.1 Translate the boards page, folders, board tiles and menus, board settings, sharing and members dialogs (tiles, move and name dialogs done; overview, board menu, board settings, folder tiles and sharing after the shared folders #175 merge)
- [x] 2.2 Translate templates pages and dialogs, administration page and log
- [ ] 2.3 Tests in German for one dialog of each area

## 3. Board screen (PR 3)

- [ ] 3.1 Translate the board screen: toolbar, tool names, selection bar and menus, elements' accessible names, panels (comments, history), timer, QR guest page and guest inbox, including the table element if #188 is merged
- [ ] 3.2 Check long German texts on phone and desktop widths with screenshots
- [ ] 3.3 e2e: switch to German and see the board screen in German
- [ ] 3.4 Archive the change; PR closes #15
