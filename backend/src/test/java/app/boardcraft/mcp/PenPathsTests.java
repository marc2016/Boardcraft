package app.boardcraft.mcp;

import java.util.List;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

/** SVG path data as the points of pen strokes (#419). */
class PenPathsTests {

    @Test
    void everyMoveStartsAStroke() {
        List<PenPaths.Subpath> subpaths = PenPaths.parse("M0 0 L10 0 M20 20 l5 5 5 -5");
        assertThat(subpaths).hasSize(2);
        assertThat(subpaths.get(0).segments()).hasSize(1);
        assertThat(subpaths.get(1).segments()).hasSize(2);
        assertThat(PenPaths.points(subpaths.get(1), 1)).startsWith(20.0, 20.0).endsWith(30.0, 20.0);
    }

    @Test
    void numbersAreReadAsSvgWritesThem() {
        // Signs and dots without separators, exponents, pairs after a move as lines, relative forms.
        List<PenPaths.Subpath> subpaths = PenPaths.parse("m1.5.5-1,2e1 10 0h5v-5H0V0z");
        assertThat(subpaths).hasSize(1);
        assertThat(PenPaths.box(subpaths)).containsExactly(new double[] { 0, 0, 15.5, 20.5 }, within(1e-9));
        // Z brought the pen back to the start.
        assertThat(PenPaths.points(subpaths.get(0), 1)).startsWith(1.5, 0.5).endsWith(1.5, 0.5);
    }

    @Test
    void aCornerStaysSharpAndALineStraight() {
        List<Double> points = PenPaths.points(PenPaths.parse("M0 0 L100 0 L100 100").get(0), 1);
        // The stroke passes through the corner, with a point shortly before and after it.
        assertThat(pairs(points)).contains("100.0 0.0", "99.5 0.0", "100.0 0.5");
        for (int i = 0; i < points.size(); i += 2) {
            assertThat(points.get(i) == 100.0 || points.get(i + 1) == 0.0).isTrue();
        }
        assertThat(points.size()).isLessThan(30);
    }

    @Test
    void curvesGetPointsCloseEnoughToLookRound() {
        // A circle of radius 50 around 50, 50 from two arcs.
        List<PenPaths.Subpath> circle = PenPaths.parse("M0 50 A50 50 0 1 1 100 50 A50 50 0 1 1 0 50 Z");
        assertThat(PenPaths.box(circle)).containsExactly(new double[] { 0, 0, 100, 100 }, within(0.05));
        List<Double> points = PenPaths.points(circle.get(0), 1);
        assertThat(points.size() / 2).isBetween(90, 130);
        for (int i = 0; i < points.size(); i += 2) {
            assertThat(Math.hypot(points.get(i) - 50, points.get(i + 1) - 50)).isCloseTo(50, within(0.2));
        }
        // Twice the size has about twice the points.
        assertThat(PenPaths.points(circle.get(0), 2).size() / 2).isBetween(190, 250);
    }

    @Test
    void arcFlagsMayBeWrittenTogetherAndSmoothCurvesContinue() {
        assertThat(PenPaths.parse("M10 10a5 5 0 1010 0").get(0).segments()).isNotEmpty();
        // S and T mirror the control point before them: the curve passes on without a corner.
        List<Double> wave = PenPaths.points(PenPaths.parse("M0 0 Q25 -50 50 0 T100 0").get(0), 1);
        assertThat(pairs(wave)).contains("50.0 0.0").doesNotContain("49.6 0.3");
        double lowest = 0;
        for (int i = 1; i < wave.size(); i += 2) {
            lowest = Math.max(lowest, wave.get(i));
        }
        assertThat(lowest).isCloseTo(25, within(0.5));
        List<Double> cubic = PenPaths.points(PenPaths.parse("M0 0 C0 50 50 50 50 0 S100 -50 100 0").get(0), 1);
        assertThat(cubic).endsWith(100.0, 0.0);
    }

    @Test
    void aPathWithoutLengthIsADot() {
        assertThat(PenPaths.points(PenPaths.parse("M5 5").get(0), 2)).containsExactly(10.0, 10.0);
        assertThat(PenPaths.points(PenPaths.parse("M5 5 l0 0").get(0), 1)).containsExactly(5.0, 5.0);
        assertThat(PenPaths.points(PenPaths.parse("M5 5 Z").get(0), 1)).containsExactly(5.0, 5.0);
    }

    @Test
    void aStrokeNeverHasMorePointsThanTheBoardTakes() {
        StringBuilder d = new StringBuilder("M0 0");
        for (int i = 0; i < 40; i++) {
            d.append(" q500 800 1000 0 t1000 0");
        }
        List<Double> points = PenPaths.points(PenPaths.parse(d.toString()).get(0), 1);
        assertThat(points.size() / 2).isEqualTo(PenPaths.MOST_POINTS);
        assertThat(points).startsWith(0.0, 0.0).endsWith(80000.0, 0.0);
    }

    @Test
    void whatIsNoPathDataIsRefusedWithThePlace() {
        assertThatThrownBy(() -> PenPaths.parse("M10 10 X5")).isInstanceOf(PenPaths.Unreadable.class)
            .hasMessageContaining("\"X\"");
        assertThatThrownBy(() -> PenPaths.parse("L10 10")).hasMessageContaining("starts with M");
        assertThatThrownBy(() -> PenPaths.parse("10 10")).hasMessageContaining("starts with M");
        assertThatThrownBy(() -> PenPaths.parse("M10 10 L5")).hasMessageContaining("a number is missing");
        assertThatThrownBy(() -> PenPaths.parse("M0 0 A5 5 0 2 1 10 0")).hasMessageContaining("flag");
        assertThatThrownBy(() -> PenPaths.parse("M0 0 L1e300 0")).hasMessageContaining("too large");
        assertThatThrownBy(() -> PenPaths.parse("M0 0 Z 5 5")).hasMessageContaining("follows Z");
        assertThat(PenPaths.parse("  ")).isEmpty();
    }

    private static List<String> pairs(List<Double> points) {
        List<String> pairs = new java.util.ArrayList<>();
        for (int i = 0; i < points.size(); i += 2) {
            pairs.add(points.get(i) + " " + points.get(i + 1));
        }
        return pairs;
    }
}
