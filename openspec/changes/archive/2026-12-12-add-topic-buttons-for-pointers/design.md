## Context

`topicControls` adds the child and sibling buttons only with `touch`, which `Canvas.tsx` sets from the type of the last pointer. With a mouse or trackpad the only way to grow a map is Tab and Enter, which nothing on the screen mentions.

## Decisions

- Drop the `touch` condition: the buttons show on the one selected topic for every pointer. Pressing them already works for a mouse in `pressControl`; the reach is the button's radius.
- Small for a mouse, as Marc asked: 16 px across, just beyond the fold button. After a finger they keep their 28 px size and place; the last pointer type decides.
- Each add button gets an SVG `<title>` naming the action and its key, so that hovering teaches the keyboard.
- Add a new requirement instead of modifying "Mind maps with a finger", which the change for #118 modifies.

## Risks / Trade-offs

- The buttons appear on every selected topic with a mouse too. They show only for the one selected topic of an editor and stay out of exports, so the board stays calm.
