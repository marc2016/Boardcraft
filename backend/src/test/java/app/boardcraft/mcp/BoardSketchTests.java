package app.boardcraft.mcp;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.List;
import java.util.UUID;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.whiteboard.Element;

import static org.assertj.core.api.Assertions.assertThat;

/** The picture of a board that an assistant looks at (#426). */
class BoardSketchTests {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static Element element(String type, double z, String data) {
        return new Element(UUID.randomUUID(), type, z, (ObjectNode) JSON.readTree(data), 1, false);
    }

    private static int[] rgb(BufferedImage image, int x, int y) {
        int value = image.getRGB(x, y);
        return new int[] { (value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff };
    }

    @Test
    void strokesFillsNotesAndWordsAreDrawnWhereTheyLie() throws IOException {
        List<Element> all = List.of(
                // A filled square from 100 to 300 with a blue line around it.
                element("pen", 1, """
                        {"points": [100,100, 300,100, 300,300, 100,300, 100,100], "color": "blue", "width": 6,
                         "highlight": false, "fill": "yellow", "fillOpacity": 100}"""),
                element("note", 2, """
                        {"x": 400, "y": 100, "w": 144, "h": 144, "color": "green", "text": "Hello"}"""),
                element("text", 3, """
                        {"x": 100, "y": 350, "w": 300, "color": "red", "size": "l", "text": "WWWWWW"}"""),
                element("wheel", 4, """
                        {"x": 400, "y": 300, "w": 100, "h": 100}"""));

        BoardSketch.Sketch sketch = BoardSketch.render(all, 0, 0, 600, 500, 0);

        BufferedImage image = ImageIO.read(new ByteArrayInputStream(sketch.png()));
        // 600 units on 1,024 pixels, beside the rulers.
        assertThat(image.getWidth()).isEqualTo(1024 + BoardSketch.RULER);
        assertThat(sketch.elements()).isEqualTo(4);
        double scale = 1024 / 600.0;
        java.util.function.BiFunction<Double, Double, int[]> at = (x, y) -> rgb(image,
                BoardSketch.RULER + (int) Math.round(x * scale), BoardSketch.RULER + (int) Math.round(y * scale));
        // The inside of the square is the yellow of shapes, its edge the blue of the pen.
        assertThat(at.apply(150.0, 250.0)).containsExactly(0xfa, 0xcc, 0x15);
        assertThat(at.apply(300.0, 200.0)).containsExactly(0x25, 0x63, 0xeb);
        // The sticky note has its colour, the unknown element is a grey box, empty board is white.
        assertThat(at.apply(410.0, 110.0)).containsExactly(0xbb, 0xf7, 0xd0);
        assertThat(at.apply(410.0, 310.0)).containsExactly(0xf3, 0xf4, 0xf6);
        assertThat(at.apply(560.0, 450.0)[0]).isGreaterThan(220);
        // The free text leaves red letters on its line.
        boolean red = false;
        for (double x = 100; x < 300 && !red; x += 0.5) {
            for (double y = 350; y < 350 + 36 * 1.3 && !red; y += 0.5) {
                int[] colour = at.apply(x, y);
                red = colour[0] > 180 && colour[1] < 90 && colour[2] < 90;
            }
        }
        assertThat(red).as("words are drawn").isTrue();
    }

    @Test
    void theRulersCountInTheUnitsOfACanvas() {
        // The same area with and without a canvas gives pictures of the same size; only the rulers differ.
        List<Element> all = List.of(element("pen", 1, """
                {"points": [1000,500, 1400,800], "color": "ink", "width": 4, "highlight": false}"""));
        BoardSketch.Sketch board = BoardSketch.render(all, 1000, 500, 400, 300, 0);
        BoardSketch.Sketch canvas = BoardSketch.render(all, 1000, 500, 400, 300, 800);
        assertThat(canvas.width()).isEqualTo(board.width());
        assertThat(canvas.png()).isNotEqualTo(board.png());
        assertThat(BoardSketch.extent(all)).containsExactly(980, 480, 440, 340);
    }
}
