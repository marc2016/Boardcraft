# Tasks

## 1. Corner

- [x] 1.1 Give `noteFlap` a `reach` for the tip, and draw a flat and a lifted corner with two light shadow layers each; verify with unit tests in `note.test.ts`
- [x] 1.2 Cross-fade the two with opacity only in `index.css`, with the lifted one hidden by attribute for pictures, and cut the note's shadow 3 units more than the paper; verify in the running app and in `BoardPicture.test.tsx`

## 2. Checks

- [x] 2.1 Update `e2e/motion.spec.ts` and `e2e/board.touch.spec.ts`: the corner fades between flat and lifted, carries no transform or filter, and stays in the corner while the note moves; verify they pass
- [x] 2.2 Run lint, typecheck, unit and end-to-end tests and verify they pass

## Workflow follow-up

- Open a pull request that says `Closes #136`; archive the change.
