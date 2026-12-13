// Boardcraft mark as a 3D print: two stacked notes that form a B, on a plate.
//
// The geometry follows frontend/public/assets/logo/boardcraft-mark.svg (48 x 48 grid).
// Each note there is a rounded rectangle whose right side is a half circle, so it is the
// hull of two small circles on the left and one large circle on the right.
//
// Render one colour at a time for a multi-colour print (Bambu Lab AMS):
//   openscad -D 'part="plate"' -o plate.stl boardcraft-logo.scad
//   openscad -D 'part="upper"' -o upper.stl boardcraft-logo.scad
//   openscad -D 'part="lower"' -o lower.stl boardcraft-logo.scad
// or run ./build.sh, which also packs the three parts into one 3MF.

/* [Model] */
// Which part to render: all (preview), plate, upper (light note) or lower (dark note)
part = "all"; // [all, plate, upper, lower]
// Plate shape: a rounded square tile or a badge that follows the outline of the mark
plate_shape = "square"; // [square, outline]
// Width of the plate in mm (the 48-unit grid of the SVG is scaled to this)
size = 60;
// Plate thickness in mm
plate_thickness = 3;
// How far the notes stand above the plate, in mm (0 = flush inlay)
relief = 1.2;
// How deep the notes reach into the plate, in mm, so the colours interlock
inlay = 0.6;
// Corner radius of the square tile, in grid units
corner = 9;
// Margin of the outline badge around the mark, in grid units
outline_margin = 3;
// Add a hole for a key ring or a nail
hole = false;
// Hole diameter in mm
hole_diameter = 5;

/* [Hidden] */
$fn = 96;
k = size / 48;            // mm per grid unit
light_blue = "#97adf4";   // accent blue at 50 % on white, as on screen
accent_blue = "#2f5bea";

// SVG y runs down, OpenSCAD y runs up.
function p(x, y) = [x, 48 - y];

module note(top, right) {
  // A note from y = top to y = top + 17, left edge x = 10, right half circle r = 8.5
  hull() {
    translate(p(14, top + 4)) circle(r = 4);
    translate(p(14, top + 13)) circle(r = 4);
    translate(p(right, top + 8.5)) circle(r = 8.5);
  }
}

module upper_2d() { note(6, 24); }
module lower_2d() { note(25, 29); }

module hole_2d() {
  if (hole) translate(p(42.5, 5.5)) circle(d = hole_diameter / k);
}

module plate_2d() {
  difference() {
    if (plate_shape == "square") {
      offset(r = corner) offset(delta = -corner) square(48);
    } else {
      offset(r = outline_margin) union() { upper_2d(); lower_2d(); }
    }
    hole_2d();
  }
}

module notes_3d() {
  translate([0, 0, plate_thickness - inlay])
    linear_extrude(height = inlay + relief) scale(k) children();
}

module plate_3d() {
  difference() {
    linear_extrude(height = plate_thickness) scale(k) plate_2d();
    notes_3d() union() { upper_2d(); lower_2d(); }
  }
}

// The hole would cut the outline badge apart if it sat in the corner of the grid.
assert(!(hole && plate_shape == "outline"), "hole is only for the square tile");

if (part == "all" || part == "plate") color("white") plate_3d();
if (part == "all" || part == "upper") color(light_blue) notes_3d() upper_2d();
if (part == "all" || part == "lower") color(accent_blue) notes_3d() lower_2d();
