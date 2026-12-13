# The Boardcraft mark as a 3D print

A printable model of the Boardcraft mark: the two stacked notes that form the B, raised
on a white plate. The parts are separate, so a multi-colour printer (for example a Bambu
Lab with AMS) prints each in its own filament.

| Part       | Colour             | Filament suggestion |
| ---------- | ------------------ | ------------------- |
| Plate      | white              | PLA white           |
| Upper note | light blue #97adf4 | PLA light/sky blue  |
| Lower note | blue #2f5bea       | PLA blue            |

Without a light blue, print the upper note in a translucent or silver filament, or give
both notes the same blue: the gap between them still makes the B.

## Files

All in [`print/`](print/). By default the tile is 60 × 60 mm, the badge about 42 × 52 mm,
both 4.2 mm high.

| File                                   | What                                          |
| -------------------------------------- | --------------------------------------------- |
| `boardcraft-logo-tile.3mf`             | Rounded square tile, for the desk or a magnet |
| `boardcraft-logo-tile-with-hole.3mf`   | The same with a 5 mm hole for a key ring      |
| `boardcraft-logo-badge.3mf`            | Badge that follows the outline of the mark    |
| `boardcraft-logo-<variant>-<part>.stl` | The same parts as single STL files            |

## Printing on a Bambu Lab printer

1. Open the `.3mf` in Bambu Studio (or OrcaSlicer). It loads as one object with three
   parts.
2. In the object list, open the object and give each part its filament: plate white,
   upper note light blue, lower note blue.
3. Print flat on the plate, without supports. 0.2 mm layers and 15 % infill are enough;
   the colours change at only a few layers near the top.

With STL files instead: select the three STLs of one variant, drag them into Bambu Studio
together, and answer "Yes" when it asks whether to load them as one object with several
parts.

## Changing the model

Open [`boardcraft-logo.scad`](boardcraft-logo.scad) in [OpenSCAD](https://openscad.org)
and use the Customizer: size, plate thickness, how far the notes stand out, plate shape
and hole. To rebuild every file in `print/`, run

```bash
docs/logo-3d/build.sh
```

It needs OpenSCAD and Python 3. The geometry follows
[`boardcraft-mark.svg`](../../frontend/public/assets/logo/boardcraft-mark.svg); if the
mark changes, change the two `note(...)` lines in the `.scad` file to match.
