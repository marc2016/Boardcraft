package app.boardcraft.mcp;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * SVG path data as pen strokes (#419). An assistant describes a drawing as
 * paths, in which a curve is one command; a pen stroke on a board is a run of
 * points. This reads the {@code d} of a path, nothing else of SVG, and gives
 * the points of one stroke for every part that starts with a move.
 *
 * <p>The app draws a stroke as a smooth line through the middles of its points
 * ({@code strokePath} in {@code frontend/src/whiteboard/geometry.ts}), which
 * would round off the corner between two long lines. Where the direction
 * changes, a point shortly before and after the corner keeps it sharp.
 */
final class PenPaths {

    /** The board's limit of points in one stroke, see {@code ElementCheck.MAX_POINTS}. */
    static final int MOST_POINTS = 5_000;

    /** The distance between the points of a curve, in board units. */
    private static final double STEP = 3;

    private static final int FEWEST_ON_A_CURVE = 6;

    private static final int MOST_ON_A_CURVE = 400;

    /** How far before and after a corner its helping points lie. */
    private static final double BESIDE_A_CORNER = 0.5;

    /** A change of direction by more than about 20° is a corner. */
    private static final double CORNER = Math.cos(Math.toRadians(20));

    /** Long lines get a point this far from each end, so that a slight bend between two of them stays slight. */
    private static final double NEAR_AN_END = 8;

    /** Samples of a curve for the box of a drawing before it is scaled. */
    private static final int BOX_SAMPLES = 32;

    private static final double LARGEST_NUMBER = 10_000_000;

    private static final Pattern NUMBER = Pattern.compile("[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?");

    /** Path data that cannot be read. The message says where, in words for the model. */
    static final class Unreadable extends RuntimeException {

        Unreadable(String message) {
            super(message, null, false, false);
        }
    }

    /**
     * A piece of a path: a line from its first to its second point, or a cubic
     * curve with its two control points between them.
     * @param p x and y of 2 or 4 points
     */
    record Segment(double[] p) {

        boolean curve() {
            return this.p.length == 8;
        }
    }

    /** What is drawn without lifting the pen. Without segments it is a dot. */
    record Subpath(double x, double y, List<Segment> segments) {
    }

    private PenPaths() {
    }

    /**
     * The subpaths of path data.
     * @throws Unreadable when it is not path data of the commands M L H V C S Q T A Z
     */
    static List<Subpath> parse(String d) {
        return new Reader(d).read();
    }

    /** The box of subpaths in their own units: left, top, right, bottom. */
    static double[] box(List<Subpath> subpaths) {
        double[] box = { Double.POSITIVE_INFINITY, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY,
                Double.NEGATIVE_INFINITY };
        for (Subpath subpath : subpaths) {
            widen(box, subpath.x(), subpath.y());
            for (Segment segment : subpath.segments()) {
                double[] p = segment.p();
                if (!segment.curve()) {
                    widen(box, p[2], p[3]);
                    continue;
                }
                for (int i = 1; i <= BOX_SAMPLES; i++) {
                    double[] at = onCurve(p, (double) i / BOX_SAMPLES);
                    widen(box, at[0], at[1]);
                }
            }
        }
        return box;
    }

    private static void widen(double[] box, double x, double y) {
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], y);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], y);
    }

    /**
     * The points of one stroke, x and y in turn, in board units: every point of
     * the subpath times {@code scale}. A subpath without length gives one point.
     */
    static List<Double> points(Subpath subpath, double scale) {
        List<double[]> points = new ArrayList<>();
        points.add(new double[] { subpath.x() * scale, subpath.y() * scale });
        double[] before = null;
        double lengthBefore = 0;
        for (Segment segment : subpath.segments()) {
            double[] p = new double[segment.p().length];
            for (int i = 0; i < p.length; i++) {
                p[i] = segment.p()[i] * scale;
            }
            double[] start = direction(p, true);
            double[] end = direction(p, false);
            if (start == null) {
                // A piece without length draws nothing and keeps the direction before it.
                continue;
            }
            double length = length(p);
            double[] corner = points.get(points.size() - 1);
            if (before != null && before[0] * start[0] + before[1] * start[1] < CORNER) {
                if (lengthBefore > 3 * BESIDE_A_CORNER) {
                    points.add(points.size() - 1, new double[] { corner[0] - before[0] * BESIDE_A_CORNER,
                            corner[1] - before[1] * BESIDE_A_CORNER });
                }
                if (length > 3 * BESIDE_A_CORNER) {
                    points.add(new double[] { corner[0] + start[0] * BESIDE_A_CORNER,
                            corner[1] + start[1] * BESIDE_A_CORNER });
                }
            }
            if (segment.curve()) {
                int steps = (int) Math.max(FEWEST_ON_A_CURVE, Math.min(MOST_ON_A_CURVE, Math.ceil(length / STEP)));
                for (int i = 1; i <= steps; i++) {
                    points.add(onCurve(p, (double) i / steps));
                }
            }
            else {
                if (length > 3 * NEAR_AN_END) {
                    points.add(new double[] { p[0] + start[0] * NEAR_AN_END, p[1] + start[1] * NEAR_AN_END });
                    points.add(new double[] { p[2] - start[0] * NEAR_AN_END, p[3] - start[1] * NEAR_AN_END });
                }
                points.add(new double[] { p[2], p[3] });
            }
            before = end;
            lengthBefore = length;
        }
        List<double[]> kept = new ArrayList<>();
        for (double[] point : points) {
            double[] rounded = { Math.round(point[0] * 10) / 10.0, Math.round(point[1] * 10) / 10.0 };
            double[] last = kept.isEmpty() ? null : kept.get(kept.size() - 1);
            // Two points at the same place would be a piece without length.
            if (last == null || last[0] != rounded[0] || last[1] != rounded[1]) {
                kept.add(rounded);
            }
        }
        List<Double> flat = new ArrayList<>(Math.min(kept.size(), MOST_POINTS) * 2);
        if (kept.size() <= MOST_POINTS) {
            kept.forEach((point) -> {
                flat.add(point[0]);
                flat.add(point[1]);
            });
            return flat;
        }
        // Too many for one stroke: evenly fewer, with the first and the last.
        for (int i = 0; i < MOST_POINTS; i++) {
            double[] point = kept.get((int) Math.round((double) i * (kept.size() - 1) / (MOST_POINTS - 1)));
            flat.add(point[0]);
            flat.add(point[1]);
        }
        return flat;
    }

    /** The point of a cubic curve at t from 0 to 1. */
    private static double[] onCurve(double[] p, double t) {
        double u = 1 - t;
        double a = u * u * u;
        double b = 3 * u * u * t;
        double c = 3 * u * t * t;
        double d = t * t * t;
        return new double[] { a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7] };
    }

    /** The length of a line, or of the control points of a curve, which is never shorter than the curve. */
    private static double length(double[] p) {
        double length = 0;
        for (int i = 2; i < p.length; i += 2) {
            length += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
        }
        return length;
    }

    /**
     * The direction in which a segment leaves its start or reaches its end, as
     * a vector of length 1; null for a segment without length. A curve whose
     * control point lies on its end takes the next point that does not.
     */
    private static double[] direction(double[] p, boolean atStart) {
        int points = p.length / 2;
        for (int step = 1; step < points; step++) {
            int from = atStart ? 0 : points - 1 - step;
            int to = atStart ? step : points - 1;
            double x = p[to * 2] - p[from * 2];
            double y = p[to * 2 + 1] - p[from * 2 + 1];
            double length = Math.hypot(x, y);
            if (length > 1e-9) {
                return new double[] { x / length, y / length };
            }
        }
        return null;
    }

    /** Reads path data from left to right, as SVG defines it. */
    private static final class Reader {

        private final String d;

        private final Matcher number;

        private int at;

        private final List<Subpath> subpaths = new ArrayList<>();

        private List<Segment> open;

        /** Where the pen is, and where the open subpath started. */
        private double x;

        private double y;

        private double startX;

        private double startY;

        /** The last control point of the command before, for S and T; null after other commands. */
        private double[] cubicControl;

        private double[] quadraticControl;

        Reader(String d) {
            this.d = d;
            this.number = NUMBER.matcher(d);
        }

        List<Subpath> read() {
            char command = 0;
            boolean moved = false;
            while (true) {
                skipSeparators();
                if (this.at >= this.d.length()) {
                    break;
                }
                char next = this.d.charAt(this.at);
                if (Character.isLetter(next)) {
                    if ("MmLlHhVvCcSsQqTtAaZz".indexOf(next) < 0) {
                        throw unreadable("the command \"%s\" is not one of M L H V C S Q T A Z".formatted(next));
                    }
                    command = next;
                    this.at++;
                }
                else if (command == 0 || command == 'Z' || command == 'z') {
                    throw unreadable(command == 0 ? "path data starts with M" : "a number follows Z");
                }
                else if (command == 'M' || command == 'm') {
                    // More pairs after a move are lines.
                    command = command == 'M' ? 'L' : 'l';
                }
                if (!moved && command != 'M' && command != 'm') {
                    throw unreadable("path data starts with M");
                }
                moved = true;
                draw(command);
            }
            close();
            return this.subpaths;
        }

        private void draw(char command) {
            boolean relative = Character.isLowerCase(command);
            double baseX = relative ? this.x : 0;
            double baseY = relative ? this.y : 0;
            double[] cubic = null;
            double[] quadratic = null;
            switch (Character.toUpperCase(command)) {
                case 'M' -> {
                    close();
                    this.x = baseX + number();
                    this.y = baseY + number();
                    this.startX = this.x;
                    this.startY = this.y;
                    this.open = new ArrayList<>();
                }
                case 'Z' -> {
                    if (this.open != null) {
                        if (this.x != this.startX || this.y != this.startY) {
                            line(this.startX, this.startY);
                        }
                        // A closed dot is a dot: the subpath is kept without segments.
                        close();
                    }
                    this.x = this.startX;
                    this.y = this.startY;
                }
                case 'L' -> {
                    double toX = baseX + number();
                    line(toX, baseY + number());
                }
                case 'H' -> line(baseX + number(), this.y);
                case 'V' -> line(this.x, baseY + number());
                case 'C' -> {
                    double[] c = { baseX + number(), baseY + number(), baseX + number(), baseY + number(),
                            baseX + number(), baseY + number() };
                    cubic = new double[] { c[2], c[3] };
                    curve(c[0], c[1], c[2], c[3], c[4], c[5]);
                }
                case 'S' -> {
                    double firstX = this.cubicControl != null ? 2 * this.x - this.cubicControl[0] : this.x;
                    double firstY = this.cubicControl != null ? 2 * this.y - this.cubicControl[1] : this.y;
                    double[] c = { baseX + number(), baseY + number(), baseX + number(), baseY + number() };
                    cubic = new double[] { c[0], c[1] };
                    curve(firstX, firstY, c[0], c[1], c[2], c[3]);
                }
                case 'Q' -> {
                    double[] c = { baseX + number(), baseY + number(), baseX + number(), baseY + number() };
                    quadratic = new double[] { c[0], c[1] };
                    quadratic(c[0], c[1], c[2], c[3]);
                }
                case 'T' -> {
                    double controlX = this.quadraticControl != null ? 2 * this.x - this.quadraticControl[0] : this.x;
                    double controlY = this.quadraticControl != null ? 2 * this.y - this.quadraticControl[1] : this.y;
                    quadratic = new double[] { controlX, controlY };
                    double toX = baseX + number();
                    quadratic(controlX, controlY, toX, baseY + number());
                }
                case 'A' -> {
                    double rx = Math.abs(number());
                    double ry = Math.abs(number());
                    double rotation = number();
                    boolean large = flag();
                    boolean sweep = flag();
                    double toX = baseX + number();
                    arc(rx, ry, rotation, large, sweep, toX, baseY + number());
                }
                default -> throw new IllegalStateException();
            }
            this.cubicControl = cubic;
            this.quadraticControl = quadratic;
        }

        /** Ends the open subpath, if there is one. */
        private void close() {
            if (this.open != null) {
                this.subpaths.add(new Subpath(this.startX, this.startY, List.copyOf(this.open)));
                this.open = null;
            }
        }

        /** After Z the next drawing command starts a new subpath where the closed one started. */
        private List<Segment> segments() {
            if (this.open == null) {
                this.open = new ArrayList<>();
                this.startX = this.x;
                this.startY = this.y;
            }
            return this.open;
        }

        private void line(double toX, double toY) {
            segments().add(new Segment(new double[] { this.x, this.y, toX, toY }));
            this.x = toX;
            this.y = toY;
        }

        private void curve(double x1, double y1, double x2, double y2, double toX, double toY) {
            segments().add(new Segment(new double[] { this.x, this.y, x1, y1, x2, y2, toX, toY }));
            this.x = toX;
            this.y = toY;
        }

        private void quadratic(double controlX, double controlY, double toX, double toY) {
            curve(this.x + 2.0 / 3 * (controlX - this.x), this.y + 2.0 / 3 * (controlY - this.y),
                    toX + 2.0 / 3 * (controlX - toX), toY + 2.0 / 3 * (controlY - toY), toX, toY);
        }

        /** An elliptical arc as cubic curves, each over at most a quarter turn (SVG 2, appendix B.2). */
        private void arc(double rx, double ry, double degrees, boolean large, boolean sweep, double toX, double toY) {
            if (this.x == toX && this.y == toY) {
                return;
            }
            if (rx < 1e-9 || ry < 1e-9) {
                line(toX, toY);
                return;
            }
            double phi = Math.toRadians(degrees % 360);
            double cos = Math.cos(phi);
            double sin = Math.sin(phi);
            double halfX = (this.x - toX) / 2;
            double halfY = (this.y - toY) / 2;
            double x1 = cos * halfX + sin * halfY;
            double y1 = -sin * halfX + cos * halfY;
            // Radii too small to reach the end are made large enough.
            double tooSmall = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry);
            if (tooSmall > 1) {
                rx *= Math.sqrt(tooSmall);
                ry *= Math.sqrt(tooSmall);
            }
            double above = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
            double below = rx * rx * y1 * y1 + ry * ry * x1 * x1;
            double factor = Math.sqrt(Math.max(0, above / below)) * (large == sweep ? -1 : 1);
            double cx1 = factor * rx * y1 / ry;
            double cy1 = -factor * ry * x1 / rx;
            double cx = cos * cx1 - sin * cy1 + (this.x + toX) / 2;
            double cy = sin * cx1 + cos * cy1 + (this.y + toY) / 2;
            double from = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx);
            double turn = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx) - from;
            if (sweep && turn < 0) {
                turn += 2 * Math.PI;
            }
            else if (!sweep && turn > 0) {
                turn -= 2 * Math.PI;
            }
            int pieces = (int) Math.max(1, Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-9));
            double each = turn / pieces;
            double handle = 4.0 / 3 * Math.tan(each / 4);
            double angle = from;
            for (int i = 0; i < pieces; i++) {
                double next = angle + each;
                double[] a = onEllipse(cx, cy, rx, ry, cos, sin, Math.cos(angle) - handle * Math.sin(angle),
                        Math.sin(angle) + handle * Math.cos(angle));
                double[] b = onEllipse(cx, cy, rx, ry, cos, sin, Math.cos(next) + handle * Math.sin(next),
                        Math.sin(next) - handle * Math.cos(next));
                double[] end = i == pieces - 1 ? new double[] { toX, toY }
                        : onEllipse(cx, cy, rx, ry, cos, sin, Math.cos(next), Math.sin(next));
                curve(a[0], a[1], b[0], b[1], end[0], end[1]);
                angle = next;
            }
        }

        /** A point given on the unit circle, on the ellipse around cx, cy. */
        private static double[] onEllipse(double cx, double cy, double rx, double ry, double cos, double sin, double ux,
                double uy) {
            return new double[] { cx + cos * rx * ux - sin * ry * uy, cy + sin * rx * ux + cos * ry * uy };
        }

        private void skipSeparators() {
            while (this.at < this.d.length()
                    && (Character.isWhitespace(this.d.charAt(this.at)) || this.d.charAt(this.at) == ',')) {
                this.at++;
            }
        }

        private double number() {
            skipSeparators();
            this.number.region(this.at, this.d.length());
            if (!this.number.lookingAt()) {
                throw unreadable("a number is missing");
            }
            this.at = this.number.end();
            double value = Double.parseDouble(this.number.group());
            if (!Double.isFinite(value) || Math.abs(value) > LARGEST_NUMBER) {
                throw unreadable("a number is too large");
            }
            return value;
        }

        /** The flags of an arc are 0 or 1 and may be written without a separator after them. */
        private boolean flag() {
            skipSeparators();
            if (this.at >= this.d.length() || (this.d.charAt(this.at) != '0' && this.d.charAt(this.at) != '1')) {
                throw unreadable("a flag of an arc is 0 or 1");
            }
            return this.d.charAt(this.at++) == '1';
        }

        private Unreadable unreadable(String what) {
            int from = Math.max(0, this.at - 12);
            String near = this.d.substring(from, Math.min(this.d.length(), this.at + 12)).strip();
            return new Unreadable("%s (near \"%s\")".formatted(what, near));
        }
    }
}
