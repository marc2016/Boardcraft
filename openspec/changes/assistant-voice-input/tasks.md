# Tasks

## 1. Server

- [x] 1.1 `Speech`: WAV check and length
- [x] 1.2 `Transcriber` with Gemini and OpenAI-compatible calls, failures as `AssistantFailure`
- [x] 1.3 Which key transcribes; `Availability.voice`; `POST …/assistant/transcription` with the rate limit
- [x] 1.4 Speech service: migration for scope `speech`, admin endpoints (store with check, remove), admin log

## 2. Browser

- [x] 2.1 Recording, WAV encoding, API call
- [x] 2.2 Panel: microphone, recording state with time and level, cancel, transcribing, errors, "Send right away"
- [x] 2.3 Admin form for the speech service
- [x] 2.4 Privacy note and all texts in eight languages; check in German on a phone

## 3. Checks

- [x] 3.1 Backend tests: WAV check, both calls against a local server, key choice, limit, admin
- [x] 3.2 Unit tests for the WAV encoder; e2e with a made-up microphone: speak, text in the field, send right away
- [x] 3.3 `openspec validate assistant-voice-input --strict` and `scripts/check-openspec-issues.sh`
