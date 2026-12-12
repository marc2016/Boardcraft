# Tasks

## 1. Data and server

- [ ] 1.1 `PenData.pressures?: number[]` in `model.ts`
- [ ] 1.2 `ElementCheck.pen` keeps `pressures` when it has one number from 0 to 1 per point, refuses another length; test

## 2. Drawing

- [ ] 2.1 Add `perfect-freehand`; `strokeOutline(points, pressures, width)` in `geometry.ts`, with tests
- [ ] 2.2 `ElementView` draws a stroke with pressures as the filled outline
- [ ] 2.3 Bounds and hits of a stroke with pressures use 1.6 × its width

## 3. Input

- [ ] 3.1 A stylus stroke records pressures, and takes coalesced points
- [ ] 3.2 Stylus seen and "Only the stylus draws" kept on the device; switch in the pen flyout
- [ ] 3.3 With the switch on, one finger moves the view in every tool
- [ ] 3.4 Palm rejection: fingers ignored while the stylus is down and 600 ms after
- [ ] 3.5 Hover dot of a stylus with the pen tool

## 4. Tests and checks

- [ ] 4.1 Unit tests for pen style storage and outline
- [ ] 4.2 e2e: stylus stroke stores pressures; finger moves the view after a stylus; finger during stylus ignored
- [ ] 4.3 Lint, typecheck, unit, e2e, backend tests; `openspec validate --strict`
