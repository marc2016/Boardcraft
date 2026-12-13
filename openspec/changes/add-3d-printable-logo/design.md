## Decisions

- **Geometry from the SVG**: each note is the hull of two circles (r 4) on the left and a
  half circle (r 8.5) on the right, on the 48-unit grid of the SVG, scaled to `size` mm.
  Changing the mark means changing two lines in the `.scad` file.
- **Raised notes on a white plate**: the notes stand 1.2 mm above a 3 mm plate and reach
  0.6 mm into it, so the colours interlock and the top face shows only three colours.
  Colour changes happen at a few layers only, which keeps AMS purge waste low.
- **Colours**: plate white, upper note `#97adf4` (the accent blue at 50 % on white, as on
  screen), lower note `#2f5bea`.
- **3MF with components**: one object made of three mesh parts. Bambu Studio, OrcaSlicer and
  PrusaSlicer load it as one model with one part per filament. The packer uses only the
  Python standard library, so regenerating needs nothing but OpenSCAD and Python.
- **Files in `docs/`**, not in `frontend/public/`, so the web app does not ship them.
