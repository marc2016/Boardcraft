## Context

The WebKit job of the browser tests (#3) failed on `main`. Run in the Playwright image `v1.63.0-noble` with Docker, nine of about 420 WebKit tests failed in one run, different ones each time. Almost all were a crashed page (`Page crashed`, `Target page, context or browser has been closed`) or a click that hung at `performing click action`, always while a menu, a dialog or a flyout opened.

## Findings

- A test that opens the snapping menu and turns off "Snap to grid", run 40 times, crashed 5 times. With styles injected into the page, the crash went away when either all transitions or all backdrop filters were off, but not when only the animations of the menu or only the `filter` in its keyframes were off.
- Narrowed down: only `.pressable` transitions `filter` (`brightness(0.92)` while pressed). Taking `filter` out of its transition list alone stopped the crash: 80 of 80 runs passed. Three full WebKit runs (about 1,500 tests) then had two crashes left, in tests that open a dialog or a menu; their cause was not found at that rate.
- The glide after undo failed on CI with too few frames on the way. Frame times showed WebKit drawing no frame for 60 to 180 ms right after the undo, while it drew the change. The glide is timed from the change, so it was nearly over when the next frame came.

## Decisions

- **Darker at once instead of a fade.** The fade lasted 150 ms and is hardly seen; the button still gives way and turns darker. Whether Safari itself crashes is unknown (the crash is in Playwright's WPE build on Linux), but a filter changing over time over a backdrop filter is also costly to draw, so the change is worth it in any browser.
- **Hold a glide back on late frames**, as game loops cap the time step: between two frames a glide moves on at most 40 ms of its 220 ms. On a fast device nothing changes; on a slow one the glide takes a little longer but still shows. The alternative, starting the clock at the first frame, did not help, because the first frame runs before the change is drawn.
- **Left alone:** the two rare crashes above. Also, now and then headless WebKit freezes CSS animations in the first test of a fresh worker, so a test that waits for `animationstart` can miss it. It is rare in full runs and the two retries of CI cover it.
