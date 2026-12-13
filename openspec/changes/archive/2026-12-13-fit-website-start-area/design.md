## Layout

The hero is a CSS grid on screens ≥ 1024 × 560: two columns (0.9fr text, 1.1fr picture),
rows `1fr auto auto auto auto 1fr` so the text sits centred, and the figure spans all
rows. The hero's height is `clamp(560px, 100svh - 76px, 720px)`; 76 px is the sticky
header.

The figure is a size container. The screenshot (5 : 3) is
`width: min(100cqw, (100cqh - 36px) * 5 / 3)`, so it is as wide as its column unless the
height left (minus the caption) is smaller. Container query units work in Safari 16 and
later.

A stacked layout that only shrank the picture was tried first: on 1440 × 820 the picture
fitted but was only about 430 px wide. Beside the text it is about 570 px wide.

## Measured (Chromium)

| Window      | Before: hero / picture   | After: hero / picture |
| ----------- | ------------------------ | --------------------- |
| 1440 × 820  | 1346 px / 1080 × 648, cut | 720 px / 567 × 341    |
| 1280 × 700  | 1346 px, cut              | 624 px / 567 × 341    |
| 1024 × 700  | 1262 px, cut              | 624 px / 514 × 309    |
| 393 × 760   | 1006 px, picture below    | 804 px, picture starts at 559 px |
