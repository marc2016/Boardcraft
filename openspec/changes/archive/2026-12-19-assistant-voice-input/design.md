# Design

## Decisions

1. **Recording format: WAV made in the browser.** `MediaRecorder` gives WebM/Opus in Chrome and Firefox and MP4/AAC in Safari; Gemini lists neither WebM nor MP4 audio, Whisper servers differ. So the browser does not use `MediaRecorder`: an `AudioWorklet` passes on the samples of the microphone, which are mixed to one channel, resampled to 16 kHz in an `OfflineAudioContext` and written as 16-bit PCM WAV: 32 kB per second, 3.8 MB for two minutes. Every provider reads WAV, and nothing has to be decoded. The server checks the header (RIFF, WAVE, PCM, one channel, 8 to 48 kHz, 16 bit), the length against the two minutes, and refuses anything else as `bad_audio`.
2. **Sent as the body** with `Content-Type: audio/wav`, not base64 in JSON: no third more bytes. nginx has no body limit on `/api`; the controller reads at most 4 MB.
3. **Three ways to transcribe**, in `Transcriber` (interface) with `HttpTranscriber` on the JDK's `HttpClient`, as `SpringAiModels` lists models:
   - Gemini: `models/<model>:generateContent` with the audio inline and the instruction to write down exactly what is said, nothing else, in the language spoken; temperature 0.
   - OpenAI-compatible: `POST <address>/audio/transcriptions`, multipart, `model`, `language` when known, `response_format=json`.
   - Defaults for the model: OpenAI `gpt-4o-mini-transcribe`, Mistral `voxtral-mini-latest`, Gemini the key's model. The speech service names its model itself.
4. **Which key.** First the board's assistant key if its provider is Gemini, OpenAI or Mistral; else the speech service (`assistant_keys` row with scope `speech`); else none. OpenRouter and own servers have no dependable transcription under the chat address, so they use the speech service. `Availability.voice` tells the panel.
5. **The speech service is stored like the server's key**: encrypted, shown with its last four characters, checked on storing by transcribing half a second of silence. An own address only by the administrator, redirects not followed, as for the assistant's own server.
6. **Language hint.** The panel sends the interface language (`?language=de`); it is a hint, not a filter.
7. **What is said is content of the person**, typed by voice: it is the request, not data on the board, so no further guard is needed than for typing. An empty transcription is answered as empty text, and the panel says that nothing was understood.
8. **Limits.** `RateWindows`: 30 per ten minutes per person. A transcription does not count against the daily requests; the request it becomes does.
9. **"Send right away"** in `localStorage` (`boardcraft.assistant.voiceSend`), default off.
10. **No microphone** where the browser has no `getUserMedia` or no `AudioWorklet`, the page is not secure, or the assistant has no way to transcribe. A refused permission is said once in the panel, with no retry loop.
11. **Viewers** can speak as they can type.

## Risks

- Real providers are not called in tests (#332): the three ways are tested against a local HTTP server that checks the request's shape.
- Not tried on a real iPhone: Safari may start the audio context suspended; it is resumed after the microphone is granted.
