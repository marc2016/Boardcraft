package app.boardcraft.whiteboard;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Notes are sized for their text as the web app sizes them where text is typed. */
class NoteFitTests {

    @Test
    void shortTextKeepsTheNote() {
        assertThat(NoteFit.height("Faster CI", 144, 144)).isEqualTo(144);
        assertThat(NoteFit.height("", 144, 144)).isEqualTo(144);
    }

    @Test
    void textThatFitsSmallerKeepsTheNote() {
        // Six lines fit at 16 no longer, but at a smaller size.
        String text = "Plan a week for bugs and small fixes before the release";
        assertThat(NoteFit.height(text, 144, 144)).isEqualTo(144);
    }

    @Test
    void longTextGrowsTheNoteAndNeverShrinksIt() {
        String text = "Plan a week for bugs and small fixes before the next release, so that the feedback from the "
                + "beta does not pile up and everybody knows what comes next, and write it all down in one place where "
                + "the whole team can find it again before the planning.";
        double h = NoteFit.height(text, 144, 144);
        assertThat(h).isGreaterThan(144);
        assertThat(NoteFit.height(text, 144, 1000)).isEqualTo(1000);
        // A wider note needs less height.
        assertThat(NoteFit.height(text, 300, 144)).isLessThan(h);
    }

    @Test
    void aLongWordIsBroken() {
        assertThat(TextEstimate.lines("a".repeat(200), 120, 10)).isGreaterThan(1);
        assertThat(TextEstimate.lines("one\ntwo\nthree", 1000, 10)).isEqualTo(3);
    }
}
