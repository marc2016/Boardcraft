# Search emoji and icons in every app language

Issue: #245

## Why

The picker of emoji and icons (#66, #67) searches English words only. Since the app speaks eight languages (#15), someone who uses it in German types "Herz" and finds nothing, and the picker's categories ("Smileys & Emotion", "Weather") and the emoji names read aloud stay English.

## What Changes

- The emoji search finds emoji by their names and keywords in all eight app languages (English, German, French, Spanish, Italian, Dutch, Polish, Portuguese), whatever language the interface shows. The words come from `emojibase-data`, which already ships these languages.
- The icon search finds icons by words in all eight languages: the categories of the icon set are translated, and a dictionary of common words (house, trash, pen, arrow, …) leads each translated word to the English words of the icon names. Material Design Icons have English names only, so a word outside the dictionary still has to be searched in English.
- The search ignores accents and case ("cafe" finds "Café", "loschen" finds "löschen") and works with letters beyond a–z.
- The emoji groups, the icon categories and the emoji names in the picker appear in the interface language.

## Capabilities

### New Capabilities

### Modified Capabilities

- `board-screen`: the emoji tab names emoji and groups in the interface language; searching emoji and icons works in every app language.

## Impact

- `frontend/scripts/emoji.mjs`, `emojiIndex.mjs`: write `names.json` next to the emoji index with the names, keywords and group names in the seven other languages.
- `frontend/scripts/icons.mjs`, `iconIndex.mjs`, new `iconWords.mjs`: the icon index gets translated categories and the dictionary.
- `frontend/src/whiteboard/emojiSearch.ts`, `iconSearch.ts`, `emojiSource.tsx`, `iconSource.tsx`: search across languages, labels and categories in the interface language.
- No backend change, no new texts in `frontend/src/i18n/`.
