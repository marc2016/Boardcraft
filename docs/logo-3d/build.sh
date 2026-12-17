#!/usr/bin/env bash
# Render the Boardcraft logo parts with OpenSCAD and pack them into 3MF files.
# Needs OpenSCAD (https://openscad.org) and Python 3. Run from anywhere.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p print

# variant name, then OpenSCAD options
variants=(
  "tile|"
  "tile-with-hole|-D hole=true"
  "badge|-D plate_shape=\"outline\""
)

for v in "${variants[@]}"; do
  name=${v%%|*}
  opts=${v#*|}
  for part in plate upper lower; do
    # shellcheck disable=SC2086 # opts holds several words on purpose
    openscad --export-format asciistl $opts -D "part=\"$part\"" \
      -o "print/boardcraft-logo-$name-$part.stl" boardcraft-logo.scad 2>/dev/null
  done
  python3 make-3mf.py "print/boardcraft-logo-$name.3mf" \
    "Plate (white)=print/boardcraft-logo-$name-plate.stl=#FFFFFF" \
    "Upper note (light blue)=print/boardcraft-logo-$name-upper.stl=#97ADF4" \
    "Lower note (blue)=print/boardcraft-logo-$name-lower.stl=#2F5BEA"
  echo "print/boardcraft-logo-$name.3mf"
done
