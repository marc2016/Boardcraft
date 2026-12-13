# Product film on the website

Issue: #268

## Why

Marc had a three-minute product film made that walks through every feature of Boardcraft,
with a German voice-over (Gemini text to speech) and instrumental music (Lyria 3). The
short silent recordings on the website show one feature each; the film tells the whole
story in one go and is the thing to send to someone who asks "what is Boardcraft?".

## What Changes

- The website gets a section "Film" above "In motion", with the film in a player that
  starts only when the visitor presses play, a poster picture and subtitles in English
  and German.
- The hero gets a button "Watch the film", the header a link "Film".
- The README links the film on the website.
- The film is a single H.264 MP4 of about 14 MB in `website/assets`, served from GitHub
  Pages like the other pictures; nothing is loaded from elsewhere.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `product-presentation`: a film with sound that plays only when started, with subtitles.

## Impact

- `website/index.html`, `website/styles.css`, `website/assets/film-*`, `README.md`.
- No app code. The film's sources (texts, generator scripts) stay outside the repository,
  in the project folder; the screenshots command does not make it.
