# Tasks

- [ ] 1 `PenPaths`: SVG path data to subpaths of lines and cubics (arcs, quadratics, relative forms), points with sharp corners, thinning
- [ ] 2 `DrawTools.draw`: scale and place, colours and widths, limits, group, result; `draw_with_pen` in `BoardToolCatalog`
- [ ] 3 `update_elements` moves a pen stroke with `x` and `y`
- [ ] 4 The assistant's instructions: when and how to draw; the step in the panel with its text in eight languages
- [ ] 5 Tests: unit tests of `PenPaths`; MCP tests for placing, scaling, group, corner, limits, broken paths, read-only token, moving; a panel test of the step line
- [ ] 6 README: the tool among what assistants do
- [ ] 7 `openspec validate assistant-pen-drawings --strict` and `scripts/check-openspec-issues.sh`
