## 1. Web app

- [x] 1.1 `useBoardPreview` takes whether the board has no picture yet and then stores one after the board has loaded, if it has content and the person may edit
- [x] 1.2 The board screen passes `previewVersion === null` for members; guests are left out
- [x] 1.3 Unit tests in `usePreview.test.tsx`: a board without picture gets one without a change, an empty one and one viewed by a viewer do not
