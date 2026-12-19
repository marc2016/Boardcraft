# Proposal

Issue: #329

## Why

On a phone or in front of a wall screen, typing a request to the assistant is the slow part. People want to say "put these notes into three groups" and see it happen. The browser's own speech recognition is missing in Firefox and works differently in every browser, so the recording goes to the server, which has it transcribed and hands the text to the same assistant that carries out typed requests.

## What Changes

- **A microphone in the panel.** Next to the paperclip. A tap starts recording, with a running time and a level, a second tap or two minutes end it, and Cancel throws it away. The recording is turned into a small WAV file in the browser (16 kHz, one channel), so every browser sends the same format.
- **Transcribed on the server.** `POST /api/boards/{id}/assistant/transcription` takes the recording and answers with the text. The server keeps neither the recording nor the text.
- **Who transcribes.** The key of the board's assistant where its provider takes speech: Gemini with the board's model, OpenAI and Mistral with their transcription model. For every other provider, such as Claude, a speech service the administrator stores once for the server (OpenAI, Mistral, Gemini or an own address such as a Whisper server). Where neither exists, the microphone is not shown.
- **The text goes to the field.** The person reads it, corrects it and sends. A switch "Send right away", remembered on the device, sends it without that step.
- **Limits.** Two minutes per recording, 30 transcriptions in ten minutes per person; a transcription that is sent counts as a request like a typed one.
- **Said in the privacy note**: recordings go to the provider that transcribes them and are kept nowhere on this server.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: requests can be spoken.
- `administration`: a speech service for the server.

## Impact

- Backend: `Speech` (WAV check), `Transcriber` behind `AssistantModels`-like interface with the three ways to transcribe, endpoint, admin endpoints for the speech service, migration for the key's scope.
- Frontend: recording and WAV encoding, panel button and states, admin form, texts in eight languages.
- No new dependency.
