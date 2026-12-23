package app.boardcraft.mcp;

import java.awt.AlphaComposite;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Line2D;
import java.awt.geom.Path2D;
import java.awt.geom.Rectangle2D;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.imageio.ImageIO;

import tools.jackson.databind.JsonNode;

import app.boardcraft.whiteboard.Element;

/**
 * A picture of a part of a board, drawn from its elements, for an assistant
 * that wants to see what it made (#426). It is a sketch for checking a layout,
 * not the app's rendering: pen strokes, lines, sticky notes, shapes and free
 * texts are drawn roughly as the app draws them, in another font; every other
 * element is a grey box with its type. Rulers along the top and the left count
 * in board units, or in the units of a drawing's canvas.
 */
public final class BoardSketch {

    /** The longer side of the picture without its rulers, in pixels. */
    static final int LONGEST_SIDE = 1024;

    /** The room of the rulers, in pixels. */
    static final int RULER = 30;

    /** The largest area a picture shows, in board units a side. */
    public static final double LARGEST = 20_000;

    private static final Map<String, Color> INK = Map.of("ink", new Color(0x111827), "grey", new Color(0x6b7280),
            "red", new Color(0xdc2626), "orange", new Color(0xea580c), "green", new Color(0x16a34a), "blue",
            new Color(0x2563eb), "purple", new Color(0x7c3aed));

    private static final Map<String, Color> FILLS = Map.ofEntries(Map.entry("white", new Color(0xffffff)),
            Map.entry("grey", new Color(0x9ca3af)), Map.entry("ink", new Color(0x111827)),
            Map.entry("red", new Color(0xf87171)), Map.entry("orange", new Color(0xfb923c)),
            Map.entry("yellow", new Color(0xfacc15)), Map.entry("brown", new Color(0xb8875f)),
            Map.entry("lime", new Color(0xa3e635)), Map.entry("green", new Color(0x4ade80)),
            Map.entry("teal", new Color(0x2dd4bf)), Map.entry("cyan", new Color(0x67e8f9)),
            Map.entry("blue", new Color(0x60a5fa)), Map.entry("purple", new Color(0xa78bfa)),
            Map.entry("magenta", new Color(0xe879f9)), Map.entry("pink", new Color(0xf472b6)));

    private static final Map<String, Color> OUTLINES = Map.of("white", new Color(0x9ca3af), "yellow",
            new Color(0xca8a04), "brown", new Color(0x7c4a24), "lime", new Color(0x65a30d), "teal",
            new Color(0x0d9488), "cyan", new Color(0x0891b2), "magenta", new Color(0xc026d3), "pink",
            new Color(0xdb2777));

    private static final Map<String, Color> NOTES = Map.of("yellow", new Color(0xfde68a), "orange",
            new Color(0xfed7aa), "pink", new Color(0xfbcfe8), "purple", new Color(0xddd6fe), "blue",
            new Color(0xbfdbfe), "green", new Color(0xbbf7d0));

    private static final Map<String, Float> TEXT_SIZES = Map.of("s", 16f, "m", 24f, "l", 36f);

    private static final Color DARK = new Color(0x111827);

    private static final Color FAINT = new Color(0xe5e7eb);

    private static final Color BOX = new Color(0xf3f4f6);

    private BoardSketch() {
    }

    /** A picture and what it shows. */
    public record Sketch(byte[] png, int width, int height, double unitsPerPixel, int elements) {
    }

    /**
     * Draws the elements that reach into an area.
     * @param all the elements of the board
     * @param x the left edge of the area, in board units
     * @param y the top edge
     * @param w the width
     * @param h the height
     * @param rulerW what the rulers count across the area's width: the width of a
     * canvas, or 0 for board units
     * @return the picture as a PNG
     */
    public static Sketch render(List<Element> all, double x, double y, double w, double h, double rulerW) {
        double scale = Math.min(LONGEST_SIDE / Math.max(w, h), 4);
        int wide = Math.max(1, (int) Math.ceil(w * scale));
        int high = Math.max(1, (int) Math.ceil(h * scale));
        BufferedImage image = new BufferedImage(wide + RULER, high + RULER, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        int shown = 0;
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, image.getWidth(), image.getHeight());
            double per = rulerW > 0 ? rulerW / w : 1;
            double step = step(Math.max(w, h) * per);
            grid(g, wide, high, scale / per, rulerW > 0 ? 0 : x, rulerW > 0 ? 0 : y, step);

            AffineTransform plain = g.getTransform();
            g.setClip(RULER, RULER, wide, high);
            g.translate(RULER - x * scale, RULER - y * scale);
            g.scale(scale, scale);
            Map<String, Element> byId = new HashMap<>();
            all.forEach((element) -> byId.put(element.id().toString(), element));
            Rectangle2D area = new Rectangle2D.Double(x, y, w, h);
            List<Element> ordered = new ArrayList<>(all);
            ordered.sort(Comparator.comparingDouble(Element::z));
            for (Element element : ordered) {
                double[] box = BoardTools.bounds(element);
                if (!area.intersects(box[0] - 20, box[1] - 20, box[2] + 40, Math.max(box[3], 1) + 40)) {
                    continue;
                }
                shown++;
                try {
                    draw(g, element, box, byId);
                }
                catch (RuntimeException | LinkageError ex) {
                    // An element that cannot be drawn on this server (no font, say) is left out.
                }
            }
            g.setTransform(plain);
            g.setClip(null);
        }
        finally {
            g.dispose();
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            ImageIO.write(image, "png", out);
        }
        catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
        return new Sketch(out.toByteArray(), image.getWidth(), image.getHeight(), 1 / scale, shown);
    }

    /** The box around everything on a board with a margin: x, y, w and h. */
    public static double[] extent(List<Element> all) {
        double left = Double.POSITIVE_INFINITY;
        double top = Double.POSITIVE_INFINITY;
        double right = Double.NEGATIVE_INFINITY;
        double bottom = Double.NEGATIVE_INFINITY;
        for (Element element : all) {
            double[] box = BoardTools.bounds(element);
            left = Math.min(left, box[0]);
            top = Math.min(top, box[1]);
            right = Math.max(right, box[0] + box[2]);
            bottom = Math.max(bottom, box[1] + box[3]);
        }
        return new double[] { left - 20, top - 20, right - left + 40, bottom - top + 40 };
    }

    /** A round distance between the lines of the grid: about eight across the longer side. */
    private static double step(double across) {
        double rough = across / 8;
        double power = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-9))));
        double lead = rough / power;
        return (lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10) * power;
    }

    /** Faint lines across the picture and their numbers in the rulers. */
    private static void grid(Graphics2D g, int wide, int high, double pixelsPerUnit, double x0, double y0,
            double step) {
        g.setStroke(new BasicStroke(1));
        boolean words = true;
        try {
            g.setFont(new Font(Font.SANS_SERIF, Font.PLAIN, 11));
            g.getFontMetrics();
        }
        catch (RuntimeException | LinkageError ex) {
            words = false;
        }
        for (double at = Math.ceil(x0 / step) * step; (at - x0) * pixelsPerUnit <= wide; at += step) {
            int px = RULER + (int) Math.round((at - x0) * pixelsPerUnit);
            g.setColor(FAINT);
            g.drawLine(px, RULER, px, RULER + high);
            if (words) {
                g.setColor(Color.GRAY);
                String number = number(at);
                g.drawString(number, px - g.getFontMetrics().stringWidth(number) / 2, RULER - 8);
            }
        }
        for (double at = Math.ceil(y0 / step) * step; (at - y0) * pixelsPerUnit <= high; at += step) {
            int py = RULER + (int) Math.round((at - y0) * pixelsPerUnit);
            g.setColor(FAINT);
            g.drawLine(RULER, py, RULER + wide, py);
            if (words) {
                g.setColor(Color.GRAY);
                AffineTransform was = g.getTransform();
                g.rotate(-Math.PI / 2, RULER - 8, py);
                String number = number(at);
                g.drawString(number, RULER - 8 - g.getFontMetrics().stringWidth(number) / 2, py);
                g.setTransform(was);
            }
        }
        g.setColor(Color.GRAY);
        g.drawRect(RULER, RULER, wide - 1, high - 1);
    }

    private static String number(double value) {
        return value == Math.rint(value) ? Long.toString((long) value) : Double.toString(Math.round(value * 10) / 10.0);
    }

    private static void draw(Graphics2D g, Element element, double[] box, Map<String, Element> byId) {
        JsonNode data = element.data();
        switch (element.type()) {
            case "pen" -> pen(g, data);
            case "line" -> line(g, data, byId);
            case "note" -> {
                g.setColor(NOTES.getOrDefault(data.path("color").asString(""), NOTES.get("yellow")));
                g.fill(new RoundRectangle2D.Double(box[0], box[1], box[2], box[3], 8, 8));
                words(g, data.path("text").asString(""), box, 16, DARK, true);
            }
            case "shape" -> shape(g, data, box);
            case "text" -> {
                float size = TEXT_SIZES.getOrDefault(data.path("size").asString("m"), 24f);
                words(g, data.path("text").asString(""), new double[] { box[0], box[1], box[2], 0 }, size,
                        INK.getOrDefault(data.path("color").asString(""), DARK), false);
            }
            default -> {
                g.setColor(BOX);
                g.fill(new Rectangle2D.Double(box[0], box[1], box[2], box[3]));
                g.setColor(Color.GRAY);
                g.setStroke(new BasicStroke(1.5f));
                g.draw(new Rectangle2D.Double(box[0], box[1], box[2], box[3]));
                String title = data.path("title").asString(data.path("text").asString(""));
                words(g, title.isBlank() ? "[" + element.type() + "]" : "[" + element.type() + "] " + title, box, 14,
                        Color.DARK_GRAY, true);
            }
        }
    }

    /** A stroke as the app draws it: smoothly through the middles between its points. */
    private static void pen(Graphics2D g, JsonNode data) {
        JsonNode points = data.path("points");
        if (points.size() < 2) {
            return;
        }
        Path2D path = new Path2D.Double();
        path.moveTo(points.get(0).asDouble(), points.get(1).asDouble());
        if (points.size() < 4) {
            path.lineTo(points.get(0).asDouble(), points.get(1).asDouble());
        }
        else {
            for (int i = 2; i + 3 < points.size(); i += 2) {
                double px = points.get(i).asDouble();
                double py = points.get(i + 1).asDouble();
                path.quadTo(px, py, (px + points.get(i + 2).asDouble()) / 2, (py + points.get(i + 3).asDouble()) / 2);
            }
            path.lineTo(points.get(points.size() - 2).asDouble(), points.get(points.size() - 1).asDouble());
        }
        Color fill = FILLS.get(data.path("fill").asString(""));
        if (fill != null) {
            Path2D closed = new Path2D.Double(path);
            closed.closePath();
            g.setComposite(AlphaComposite.SrcOver.derive(data.path("fillOpacity").asInt(100) / 100f));
            g.setColor(fill);
            g.fill(closed);
        }
        g.setComposite(AlphaComposite.SrcOver.derive(data.path("highlight").asBoolean(false) ? 0.35f : 1f));
        g.setColor(INK.getOrDefault(data.path("color").asString(""), DARK));
        g.setStroke(new BasicStroke((float) data.path("width").asDouble(4), BasicStroke.CAP_ROUND,
                BasicStroke.JOIN_ROUND));
        g.draw(path);
        g.setComposite(AlphaComposite.SrcOver);
    }

    /** A line straight from end to end; an end on an element is the middle of that element. */
    private static void line(Graphics2D g, JsonNode data, Map<String, Element> byId) {
        double[] from = end(data.path("from"), byId);
        double[] to = end(data.path("to"), byId);
        g.setColor(INK.getOrDefault(data.path("color").asString(""), DARK));
        float width = (float) data.path("width").asDouble(2);
        g.setStroke(new BasicStroke(width, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        g.draw(new Line2D.Double(from[0], from[1], to[0], to[1]));
        if (data.path("endHead").asBoolean(false)) {
            head(g, from, to, width);
        }
        if (data.path("startHead").asBoolean(false)) {
            head(g, to, from, width);
        }
        String label = data.path("label").asString("");
        if (!label.isBlank()) {
            words(g, label, new double[] { (from[0] + to[0]) / 2 - 80, (from[1] + to[1]) / 2 - 10, 160, 20 }, 14,
                    DARK, true);
        }
    }

    private static double[] end(JsonNode end, Map<String, Element> byId) {
        Element on = end.hasNonNull("element") ? byId.get(end.get("element").asString("")) : null;
        if (on != null) {
            double[] box = BoardTools.bounds(on);
            return new double[] { box[0] + box[2] / 2, box[1] + box[3] / 2 };
        }
        return new double[] { end.path("x").asDouble(), end.path("y").asDouble() };
    }

    private static void head(Graphics2D g, double[] from, double[] to, float width) {
        double angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
        double length = 8 + 2 * width;
        for (double turn : new double[] { 0.45, -0.45 }) {
            g.draw(new Line2D.Double(to[0], to[1], to[0] - length * Math.cos(angle + turn),
                    to[1] - length * Math.sin(angle + turn)));
        }
    }

    private static void shape(Graphics2D g, JsonNode data, double[] box) {
        java.awt.Shape form = switch (data.path("shape").asString("")) {
            case "ellipse" -> new Ellipse2D.Double(box[0], box[1], box[2], box[3]);
            case "diamond" -> {
                Path2D diamond = new Path2D.Double();
                diamond.moveTo(box[0] + box[2] / 2, box[1]);
                diamond.lineTo(box[0] + box[2], box[1] + box[3] / 2);
                diamond.lineTo(box[0] + box[2] / 2, box[1] + box[3]);
                diamond.lineTo(box[0], box[1] + box[3] / 2);
                diamond.closePath();
                yield diamond;
            }
            default -> new RoundRectangle2D.Double(box[0], box[1], box[2], box[3], 8, 8);
        };
        String color = data.path("color").asString("");
        if (data.path("fill").asBoolean(false)) {
            g.setComposite(AlphaComposite.SrcOver.derive(data.path("fillOpacity").asInt(20) / 100f));
            g.setColor(FILLS.getOrDefault(color, FILLS.get("grey")));
            g.fill(form);
            g.setComposite(AlphaComposite.SrcOver);
        }
        g.setColor(OUTLINES.getOrDefault(color, INK.getOrDefault(color, DARK)));
        g.setStroke(new BasicStroke(2));
        g.draw(form);
        words(g, data.path("text").asString(""), box, 16, DARK, true);
    }

    /**
     * Words in a box, broken at its width: centred both ways, or from the top
     * left for free text, whose box has no height.
     */
    private static void words(Graphics2D g, String text, double[] box, float size, Color color, boolean centred) {
        if (text.isBlank()) {
            return;
        }
        g.setFont(new Font(Font.SANS_SERIF, Font.PLAIN, 1).deriveFont(size));
        FontMetrics metrics = g.getFontMetrics();
        double room = Math.max(box[2] - (centred ? 16 : 0), size);
        List<String> lines = new ArrayList<>();
        for (String paragraph : text.split("\n", -1)) {
            StringBuilder line = new StringBuilder();
            for (String word : paragraph.split(" ")) {
                String longer = line.isEmpty() ? word : line + " " + word;
                if (!line.isEmpty() && metrics.stringWidth(longer) > room) {
                    lines.add(line.toString());
                    line = new StringBuilder(word);
                }
                else {
                    line = new StringBuilder(longer);
                }
            }
            lines.add(line.toString());
        }
        double lineHeight = size * 1.3;
        double top = centred ? box[1] + (box[3] - lines.size() * lineHeight) / 2 : box[1];
        g.setColor(color);
        for (int i = 0; i < lines.size(); i++) {
            String line = lines.get(i);
            double left = centred ? box[0] + (box[2] - metrics.stringWidth(line)) / 2 : box[0];
            g.drawString(line, (float) left, (float) (top + i * lineHeight + lineHeight / 2 + size * 0.35));
        }
    }
}
