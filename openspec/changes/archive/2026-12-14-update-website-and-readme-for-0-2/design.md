# Design

## Context

The changelog of 0.2.0 is the list of what is built. The website and the README were
last brought up to date before guest links, uploads, the chat and the later workshop
features were merged; the roadmap was corrected with the release (#280).

## Decisions

- **Hidden means not advertised.** The Miro import is merged but hidden behind a
  local switch (#282). It leaves the features of the website and the README; the
  operator section of the README stays, with a line that the import is hidden for now,
  so that the settings it describes are not a mystery.
- **One new picture.** Guest links get a screenshot of a board's settings scrolled to
  its guest links, with an edit link and two guests, taken by the screenshots command
  with mocked answers like every other picture. The chat already has a recording in
  "In motion", which the features text points to; the other additions are described in
  words, as the canvas section does for most of its parts.
- **The guests section shows both ways in.** The picture of the guest links stands
  above the note inbox, with the phone picture of the inbox page beside it, so the
  section keeps its layout.

## Risks

- A new screenshot may drift from the app like the others; it is retaken with
  `npm run screenshots -- guest-links`.
