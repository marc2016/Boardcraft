package app.boardcraft.assistant;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

import javax.imageio.ImageIO;

import app.boardcraft.images.BoardImages;
import app.boardcraft.web.ApiException;

/**
 * Pictures a model is shown: those a person attaches to a request, and images
 * of the board the assistant asks to see. They live in memory for the length
 * of the request and are stored and logged nowhere.
 */
public final class Pictures {

    /** How many pictures a person attaches to one request. */
    public static final int MOST_ATTACHED = 4;

    /** How many pictures a model sees in one request in all. */
    public static final int MOST_PER_REQUEST = 8;

    /** The largest attached picture; the browser scales them far below this. */
    public static final int MAX_BYTES = 5 * 1024 * 1024;

    /** The longest side of a picture a model is shown, in pixels. */
    public static final int LONGEST_SIDE = 1568;

    /** One picture: its format and its bytes. */
    public record Picture(String contentType, byte[] bytes) {

        @Override
        public String toString() {
            // Never the bytes, wherever a request is printed.
            return "Picture[%s, %d bytes]".formatted(this.contentType, this.bytes.length);
        }
    }

    private Pictures() {
    }

    /**
     * The pictures of a request, as the browser sent them in base64.
     * @throws ApiException {@code bad_image} when there are too many, one is too large or one is no PNG, JPEG, WebP
     * or GIF by its content
     */
    static List<Picture> attached(List<String> encoded) {
        if (encoded == null || encoded.isEmpty()) {
            return List.of();
        }
        if (encoded.size() > MOST_ATTACHED) {
            throw bad("At most %d pictures per request.".formatted(MOST_ATTACHED));
        }
        List<Picture> pictures = new ArrayList<>();
        for (String one : encoded) {
            if (one == null || one.length() > MAX_BYTES / 3 * 4 + 4) {
                throw bad("A picture is larger than 5 MB.");
            }
            byte[] bytes;
            try {
                bytes = Base64.getDecoder().decode(one);
            }
            catch (IllegalArgumentException ex) {
                throw bad("A picture is not readable.");
            }
            // Decided from the content; an SVG is a document, not a picture a model reads.
            BoardImages.Raster raster = BoardImages.raster(bytes)
                .orElseThrow(() -> bad("Only PNG, JPEG, WebP and GIF pictures can be attached."));
            pictures.add(new Picture(raster.contentType(), bytes));
        }
        return List.copyOf(pictures);
    }

    /**
     * A stored image as a model is shown it: at most {@link #LONGEST_SIDE} on its longest side, as PNG when it has
     * transparency and JPEG otherwise; of a GIF the first frame. Null for what cannot be drawn, such as an SVG.
     */
    static Picture scaled(byte[] bytes) {
        BufferedImage image;
        try {
            image = ImageIO.read(new ByteArrayInputStream(bytes));
        }
        catch (IOException | RuntimeException ex) {
            return null;
        }
        if (image == null) {
            return null;
        }
        double factor = Math.min(1, (double) LONGEST_SIDE / Math.max(image.getWidth(), image.getHeight()));
        int w = Math.max(1, (int) Math.round(image.getWidth() * factor));
        int h = Math.max(1, (int) Math.round(image.getHeight() * factor));
        boolean alpha = image.getColorModel().hasAlpha();
        BufferedImage drawn = new BufferedImage(w, h, alpha ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = drawn.createGraphics();
        graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        graphics.drawImage(image, 0, 0, w, h, null);
        graphics.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            if (!ImageIO.write(drawn, alpha ? "png" : "jpeg", out)) {
                return null;
            }
        }
        catch (IOException ex) {
            return null;
        }
        return new Picture(alpha ? "image/png" : "image/jpeg", out.toByteArray());
    }

    private static ApiException bad(String message) {
        return ApiException.badRequest("bad_image", message);
    }

}
