## 1. Server

- [x] 1.1 `SvgImages.clean`: secure parser, allow-list of elements and attributes, size
- [x] 1.2 `BoardImages.upload` stores the cleaned SVG as `image/svg+xml`
- [x] 1.3 Delivery policy allows inline styles and data images, still sandboxed
- [x] 1.4 Tests: `SvgImagesTests`, `ImageTests.svgImagesAreCleanedAndDeliveredSoThatNothingInThemRuns`

## 2. Frontend

- [x] 2.1 File picker accepts `image/svg+xml`; error message names SVG
