package app.boardcraft.whiteboard;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Shapes are sized for their text in its format as the web app sizes them where text is typed or formatted. */
class ShapeFitTests {

    private static final String TEXT = "Plan a week for bugs and small fixes before the next release";

    @Test
    void shortTextKeepsTheShape() {
        assertThat(ShapeFit.height("rectangle", "Faster CI", null, null, false, 176, 104)).isEqualTo(104);
        assertThat(ShapeFit.height("rectangle", "", "xl", null, false, 176, 104)).isEqualTo(104);
    }

    @Test
    void aLargerTextSizeNeedsMoreHeight() {
        double m = ShapeFit.height("rectangle", TEXT, null, null, false, 176, 0);
        double xl = ShapeFit.height("rectangle", TEXT, "xl", null, false, 176, 0);
        assertThat(m).isGreaterThan(0);
        assertThat(xl).isGreaterThan(m);
        assertThat(ShapeFit.height("rectangle", TEXT, "xl", null, false, 176, 104)).isEqualTo(xl);
        // A shape is never made lower.
        assertThat(ShapeFit.height("rectangle", TEXT, "xl", null, false, 176, 2000)).isEqualTo(2000);
    }

    @Test
    void ellipsesAndDiamondsNeedMoreThanRectangles() {
        double rectangle = ShapeFit.height("rectangle", TEXT, "l", null, false, 300, 0);
        double ellipse = ShapeFit.height("ellipse", TEXT, "l", null, false, 300, 0);
        double diamond = ShapeFit.height("diamond", TEXT, "l", null, false, 300, 0);
        assertThat(ellipse).isGreaterThan(rectangle);
        assertThat(diamond).isGreaterThan(ellipse);
    }

    @Test
    void boldAndMonoTextNeedsAtLeastAsMuch() {
        double plain = ShapeFit.height("rectangle", TEXT, "l", null, false, 176, 0);
        assertThat(ShapeFit.height("rectangle", TEXT, "l", null, true, 176, 0)).isGreaterThanOrEqualTo(plain);
        assertThat(ShapeFit.height("rectangle", TEXT, "l", "mono", false, 176, 0)).isGreaterThanOrEqualTo(plain);
    }
}
