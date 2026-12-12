package app.boardcraft.images;

import java.util.Optional;

/**
 * The formats of images that are accepted, recognised by their first bytes and
 * never by what the browser claims, with the size in pixels from their header.
 */
enum ImageFormat {

    PNG("image/png"), JPEG("image/jpeg"), GIF("image/gif"), WEBP("image/webp");

    /** What an image of this format is, with its size in pixels. */
    record Recognised(ImageFormat format, int width, int height) {
    }

    private final String contentType;

    ImageFormat(String contentType) {
        this.contentType = contentType;
    }

    String contentType() {
        return this.contentType;
    }

    /** The format and size of the image, or empty if it is none of the accepted formats or its header is broken. */
    static Optional<Recognised> recognise(byte[] bytes) {
        try {
            Recognised found = png(bytes);
            if (found == null) {
                found = gif(bytes);
            }
            if (found == null) {
                found = webp(bytes);
            }
            if (found == null) {
                found = jpeg(bytes);
            }
            return Optional.ofNullable(found).filter((image) -> image.width() > 0 && image.height() > 0);
        }
        catch (ArrayIndexOutOfBoundsException ex) {
            return Optional.empty();
        }
    }

    private static Recognised png(byte[] b) {
        byte[] signature = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n' };
        if (!startsWith(b, 0, signature) || !startsWith(b, 12, "IHDR".getBytes())) {
            return null;
        }
        return new Recognised(PNG, int32(b, 16), int32(b, 20));
    }

    private static Recognised gif(byte[] b) {
        if (!startsWith(b, 0, "GIF87a".getBytes()) && !startsWith(b, 0, "GIF89a".getBytes())) {
            return null;
        }
        return new Recognised(GIF, uint16le(b, 6), uint16le(b, 8));
    }

    private static Recognised webp(byte[] b) {
        if (!startsWith(b, 0, "RIFF".getBytes()) || !startsWith(b, 8, "WEBP".getBytes())) {
            return null;
        }
        if (startsWith(b, 12, "VP8 ".getBytes())) {
            // Lossy: a key frame starts with 9D 01 2A, then 14-bit width and height.
            return new Recognised(WEBP, uint16le(b, 26) & 0x3fff, uint16le(b, 28) & 0x3fff);
        }
        if (startsWith(b, 12, "VP8L".getBytes())) {
            // Lossless: after the signature byte 0x2F, 14 bits of width - 1 and 14 bits of height - 1.
            int bits = (b[21] & 0xff) | (b[22] & 0xff) << 8 | (b[23] & 0xff) << 16 | (b[24] & 0xff) << 24;
            return new Recognised(WEBP, (bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1);
        }
        if (startsWith(b, 12, "VP8X".getBytes())) {
            // Extended: 24-bit width - 1 and height - 1.
            return new Recognised(WEBP, uint24le(b, 24) + 1, uint24le(b, 27) + 1);
        }
        return null;
    }

    private static Recognised jpeg(byte[] b) {
        if ((b[0] & 0xff) != 0xff || (b[1] & 0xff) != 0xd8 || (b[2] & 0xff) != 0xff) {
            return null;
        }
        int at = 2;
        while (at + 9 < b.length) {
            if ((b[at] & 0xff) != 0xff) {
                return null;
            }
            int marker = b[at + 1] & 0xff;
            if (marker == 0xff) {
                at++;
                continue;
            }
            int length = uint16be(b, at + 2);
            // The start of a frame (SOF0 to SOF15, without DHT, JPG and DAC) carries the size.
            if (marker >= 0xc0 && marker <= 0xcf && marker != 0xc4 && marker != 0xc8 && marker != 0xcc) {
                return new Recognised(JPEG, uint16be(b, at + 7), uint16be(b, at + 5));
            }
            at += 2 + length;
        }
        return null;
    }

    private static boolean startsWith(byte[] bytes, int offset, byte[] prefix) {
        if (bytes.length < offset + prefix.length) {
            return false;
        }
        for (int i = 0; i < prefix.length; i++) {
            if (bytes[offset + i] != prefix[i]) {
                return false;
            }
        }
        return true;
    }

    private static int int32(byte[] b, int at) {
        return (b[at] & 0xff) << 24 | (b[at + 1] & 0xff) << 16 | (b[at + 2] & 0xff) << 8 | (b[at + 3] & 0xff);
    }

    private static int uint16be(byte[] b, int at) {
        return (b[at] & 0xff) << 8 | (b[at + 1] & 0xff);
    }

    private static int uint16le(byte[] b, int at) {
        return (b[at] & 0xff) | (b[at + 1] & 0xff) << 8;
    }

    private static int uint24le(byte[] b, int at) {
        return (b[at] & 0xff) | (b[at + 1] & 0xff) << 8 | (b[at + 2] & 0xff) << 16;
    }
}
