## Decisions

- **Mono keeps the shape, drops the shade**: both notes solid in one colour; they do not
  overlap, so the B still reads. It uses `currentColor`, so it follows the text.
- **Inverse** is white with the upper note at 60 % instead of 50 %, because white at half
  opacity on dark ground is weaker than blue on white.
- **Favicon**: one file with a `prefers-color-scheme: dark` rule (`#8aa6ff`), which
  Chromium and Firefox honour; Safari shows the default blue, which is still visible.
- Using `inverse` and `mono` inside the app waits for the dark scheme (#14).
