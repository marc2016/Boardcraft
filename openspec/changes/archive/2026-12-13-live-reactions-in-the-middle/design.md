## Context

`LiveReactions` places a zero-height box at `right-4 bottom-24`; each reaction sits in it at `right: lane * 76px` and the `live-rise` keyframes move it 240 px up while it fades. `freeLane` hands out lane 0 first, then the free one or the one used longest ago, over four lanes.

## Decisions

- **Anchor.** The box moves to `left: 50%` and `top: calc(50% + 6rem)`, so a reaction starts a little below the centre and its 240 px rise carries it through the middle before it fades. On a phone in landscape (about 390 px high) it still ends inside the screen.
- **Lanes around the middle.** `laneOffset(lane)` turns the lane number into lanes from the middle: 0, −1, 1, −2, 2. `freeLane` keeps its rule, so a single reaction is always in the middle and those arriving together spread to both sides. Five lanes keep the picture symmetric.
- **Spacing.** Lanes are 68 px apart and each reaction is 64 px wide, with the name truncated to that width, so the outer lanes end about 170 px from the middle and fit a 375 px wide phone.
- **Position by `left`.** The animation owns `transform`, so a reaction is centred on its lane with `left: offset * 68px − 32px` instead of a translate.

## Risks

- A reaction in the middle can briefly cover what is being looked at. It takes no pointer events and leaves after about three seconds, like in a video call.
