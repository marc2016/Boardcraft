## Context

The website already plays nine silent recordings that start on their own in view
(`site.js`, `.clip video`). The film is different: it has a voice and music, and lasts
3:09.

## Decisions

- **Plays only when started.** No autoplay and `preload="none"`, so the 14 MB are loaded
  only by visitors who press play. `site.js` only drives `.clip video`, so the film is
  not touched by it.
- **German voice, subtitles in two languages.** The site is English, Marc chose a German
  voice. English and German WebVTT tracks are in the player; their timing comes from the
  same plan the film was cut with.
- **One MP4.** H.264 with AAC plays in every browser the site supports, Safari included;
  a WebM copy would only double the size in the repository.
- **Made outside the repository.** Voice and music need an API key, so the film is not
  part of `npm run screenshots`. The generator scripts and the voice texts are kept in
  the project folder.

## Risks

- The film shows the app in English with a German voice; an English voice can follow
  as a second track or file later.
- The film goes stale as features change; it is retaken by hand.
