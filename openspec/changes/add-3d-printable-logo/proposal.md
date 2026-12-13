## Why

Issue: #252

The Boardcraft mark exists only on screen. A printed mark, as a desk sign, magnet or key
ring, needs a 3D model that a multi-colour printer such as a Bambu Lab with AMS can print
in the logo's colours.

## What Changes

- An OpenSCAD source in `docs/logo-3d/` that builds the mark from the same geometry as
  `boardcraft-mark.svg`, with the plate, the light upper note and the blue lower note as
  separate parts.
- Ready-to-print files: a 3MF per variant (square tile, tile with a hole, badge that follows
  the outline), each one object with three parts, plus the parts as STL.
- `build.sh` and a small 3MF packer regenerate the files, and a guide explains printing.

## Capabilities

### New Capabilities

### Modified Capabilities

- `app-shell`: the mark also exists as a printable 3D model.

## Impact

- New files in `docs/logo-3d/` only. No change to the app.
