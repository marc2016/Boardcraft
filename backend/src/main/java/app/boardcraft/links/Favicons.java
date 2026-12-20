package app.boardcraft.links;

import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.Optional;

import javax.imageio.ImageIO;

import app.boardcraft.images.BoardImages;

/**
 * Site icons as link cards keep them: drawn again as a PNG of at most
 * {@value #SIDE} pixels a side and kept inline, as a data address, so that a
 * card needs no further file and nothing of the original file is kept.
 */
final class Favicons {

    static final int SIDE = 32;

    /** The longest data address that is kept; the element check allows the same. */
    static final int MAX_DATA = 8_192;

    private static final String PREFIX = "data:image/png;base64,";

    private Favicons() {
    }

    /** The icon as a small PNG data address, or empty if it is no PNG, JPEG or GIF that can be read. */
    static Optional<String> small(byte[] bytes) {
        if (BoardImages.raster(bytes).isEmpty()) {
            return Optional.empty();
        }
        try {
            BufferedImage original = ImageIO.read(new ByteArrayInputStream(bytes));
            if (original == null || original.getWidth() <= 0 || original.getHeight() <= 0) {
                return Optional.empty();
            }
            double scale = Math.min(1, (double) SIDE / Math.max(original.getWidth(), original.getHeight()));
            int width = Math.max(1, (int) Math.round(original.getWidth() * scale));
            int height = Math.max(1, (int) Math.round(original.getHeight() * scale));
            BufferedImage small = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
            var graphics = small.createGraphics();
            try {
                graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
                graphics.drawImage(original, 0, 0, width, height, null);
            }
            finally {
                graphics.dispose();
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            if (!ImageIO.write(small, "png", out)) {
                return Optional.empty();
            }
            String data = PREFIX + Base64.getEncoder().encodeToString(out.toByteArray());
            return data.length() <= MAX_DATA ? Optional.of(data) : Optional.empty();
        }
        catch (IOException | RuntimeException ex) {
            return Optional.empty();
        }
    }
}
