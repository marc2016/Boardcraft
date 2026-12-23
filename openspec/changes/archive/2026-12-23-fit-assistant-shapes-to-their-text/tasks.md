## 1. Server

- [x] 1.1 `ShapeFit.height` estimates the height a shape needs for its text in its format (text size, font, bold, kind of shape), as `grownToFitText` in the app
- [x] 1.2 `create_elements` grows shapes that are too low and moves elements of the call below them down
- [x] 1.3 `update_elements` grows a shape when its text, format, size or kind changes
- [x] 1.4 Tool description and the note of the result name shapes too

## 2. Tests

- [x] 2.1 `ShapeFitTests` for text size, kind of shape, bold and mono, never lower
- [x] 2.2 `McpNoteTextTests` for a new shape with large text and an update to a larger text size
