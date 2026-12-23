# Tasks

- [x] 1 `PenPaths`: SVG path data to subpaths of lines and cubics (arcs, quadratics, relative forms), points with sharp corners, thinning
- [x] 2 `DrawTools.draw`: scale and place, colours and widths, limits, group, result; `draw_with_pen` in `BoardToolCatalog`
- [x] 3 `update_elements` moves a pen stroke with `x` and `y`
- [x] 4 The assistant's instructions: when and how to draw; the step in the panel with its text in eight languages
- [x] 5 Tests: unit tests of `PenPaths`; MCP tests for placing, scaling, group, corner, limits, broken paths, read-only token, moving; a browser test of the step line; the overview "What can you do?" names drawing
- [x] 6 README: the tool among what assistants do
- [x] 7 Detailed drawings: `canvas` and `drawing` for several calls, drawings read as one entry, `move_drawing`, instructions that scale the effort, tests
- [x] 8 `openspec validate assistant-pen-drawings --strict` and `scripts/check-openspec-issues.sh`
