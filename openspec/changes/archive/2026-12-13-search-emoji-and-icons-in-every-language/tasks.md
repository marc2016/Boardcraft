## 1. Emoji

- [x] 1.1 `emojiIndex.mjs` + `emoji.mjs`: write `names.json` with names, keywords and groups of de, fr, es, it, nl, pl, pt
- [x] 1.2 `emojiSearch.ts`: Unicode-aware words, load `names.json` after the index, search every language, label in a language
- [x] 1.3 `emojiSource.tsx`: labels and groups in the interface language

## 2. Icons

- [x] 2.1 `iconWords.mjs`: translated categories and the dictionary; `iconIndex.mjs` adds them to `index.json`
- [x] 2.2 `iconSearch.ts`: search with the dictionary and the translated categories
- [x] 2.3 `iconSource.tsx`: categories in the interface language

## 3. Tests

- [x] 3.1 Unit tests: German and French queries, accents, every category translated
- [x] 3.2 e2e: German query in the emoji tab and the icons tab
