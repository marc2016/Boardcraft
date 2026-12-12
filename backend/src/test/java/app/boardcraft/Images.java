package app.boardcraft;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;

import javax.imageio.ImageIO;

/** Small image files of the accepted formats, for uploads in tests. */
public final class Images {

    private Images() {
    }

    public static byte[] png(int width, int height) {
        return encode("png", width, height, BufferedImage.TYPE_INT_ARGB);
    }

    public static byte[] jpeg(int width, int height) {
        return encode("jpeg", width, height, BufferedImage.TYPE_INT_RGB);
    }

    public static byte[] gif(int width, int height) {
        return encode("gif", width, height, BufferedImage.TYPE_INT_RGB);
    }

    /** The header of an extended WebP file, which is all the server reads. */
    public static byte[] webp(int width, int height) {
        byte[] bytes = new byte[40];
        put(bytes, 0, "RIFF");
        put(bytes, 8, "WEBPVP8X");
        bytes[16] = 10;
        int w = width - 1;
        int h = height - 1;
        bytes[24] = (byte) w;
        bytes[25] = (byte) (w >> 8);
        bytes[26] = (byte) (w >> 16);
        bytes[27] = (byte) h;
        bytes[28] = (byte) (h >> 8);
        bytes[29] = (byte) (h >> 16);
        return bytes;
    }

    private static void put(byte[] bytes, int at, String ascii) {
        for (int i = 0; i < ascii.length(); i++) {
            bytes[at + i] = (byte) ascii.charAt(i);
        }
    }

    private static byte[] encode(String format, int width, int height, int type) {
        BufferedImage image = new BufferedImage(width, height, type);
        var graphics = image.createGraphics();
        graphics.setColor(Color.ORANGE);
        graphics.fillRect(0, 0, width, height);
        graphics.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            ImageIO.write(image, format, out);
        }
        catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return out.toByteArray();
    }
}
