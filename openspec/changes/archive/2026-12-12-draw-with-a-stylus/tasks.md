# Tasks

## 1. Data and server

- [x] 1.1 `PenData.pressures?: number[]` in `model.ts`
- [x] 1.2 `ElementCheck.pen` keeps `pressures` when it has one number from 0 to 1 per point, refuses another length; test

## 2. Drawing

- [x] 2.1 Add `perfect-freehand`; `strokeOutline(points, pressures, width)` in `geometry.ts`, with tests
- [x] 2.2 `ElementView` draws a stroke with pressures as the filled outline
- [x] 2.3 Bounds and hits of a stroke with pressures use 1.6 × its width

## 3. Input

- [x] 3.1 A stylus stroke records pressures, and takes coalesced points
- [x] 3.2 Stylus seen and "Only the stylus draws" kept on the device; switch in the pen flyout
- [x] 3.3 With the switch on, one finger moves the view in every tool
- [x] 3.4 Palm rejection: fingers ignored while the stylus is down and 600 ms after
- [x] 3.5 Hover dot of a stylus with the pen tool

## 4. Tests and checks

- [x] 4.1 Unit tests for pen style storage and outline
- [x] 4.2 e2e: stylus stroke stores pressures; finger moves the view after a stylus; finger during stylus ignored
- [x] 4.3 Lint, typecheck, unit, e2e, backend tests; `openspec validate --strict`
