package app.boardcraft.images;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;

import app.boardcraft.Images;

import static org.assertj.core.api.Assertions.assertThat;

class ImageFormatTests {

    @Test
    void recognisesTheAcceptedFormatsWithTheirSize() {
        assertThat(ImageFormat.recognise(Images.png(40, 30)))
            .contains(new ImageFormat.Recognised(ImageFormat.PNG, 40, 30));
        assertThat(ImageFormat.recognise(Images.jpeg(41, 31)))
            .contains(new ImageFormat.Recognised(ImageFormat.JPEG, 41, 31));
        assertThat(ImageFormat.recognise(Images.gif(42, 32)))
            .contains(new ImageFormat.Recognised(ImageFormat.GIF, 42, 32));
        assertThat(ImageFormat.recognise(Images.webp(4000, 3000)))
            .contains(new ImageFormat.Recognised(ImageFormat.WEBP, 4000, 3000));
    }

    @Test
    void recognisesLossyAndLosslessWebp() {
        byte[] lossy = new byte[30];
        ascii(lossy, 0, "RIFF");
        ascii(lossy, 8, "WEBPVP8 ");
        lossy[23] = (byte) 0x9d;
        lossy[24] = 0x01;
        lossy[25] = 0x2a;
        lossy[26] = (byte) 0x80;
        lossy[27] = 0x02; // 640
        lossy[28] = (byte) 0xe0;
        lossy[29] = 0x01; // 480
        assertThat(ImageFormat.recognise(lossy)).contains(new ImageFormat.Recognised(ImageFormat.WEBP, 640, 480));

        byte[] lossless = new byte[30];
        ascii(lossless, 0, "RIFF");
        ascii(lossless, 8, "WEBPVP8L");
        lossless[20] = 0x2f;
        int bits = (100 - 1) | (50 - 1) << 14;
        lossless[21] = (byte) bits;
        lossless[22] = (byte) (bits >> 8);
        lossless[23] = (byte) (bits >> 16);
        lossless[24] = (byte) (bits >> 24);
        assertThat(ImageFormat.recognise(lossless))
            .contains(new ImageFormat.Recognised(ImageFormat.WEBP, 100, 50));
    }

    @Test
    void refusesEverythingElse() {
        String svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"10\" height=\"10\"><script>alert(1)</script></svg>";
        assertThat(ImageFormat.recognise(svg.getBytes(StandardCharsets.UTF_8))).isEmpty();
        assertThat(ImageFormat.recognise("%PDF-1.7\n%âãÏÓ\n1 0 obj".getBytes(StandardCharsets.ISO_8859_1))).isEmpty();
        assertThat(ImageFormat.recognise("just some text that claims to be a picture".getBytes())).isEmpty();
        assertThat(ImageFormat.recognise(new byte[0])).isEmpty();
        // A PNG signature with nothing after it.
        assertThat(ImageFormat.recognise(new byte[] { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n' }))
            .isEmpty();
    }

    private static void ascii(byte[] bytes, int at, String text) {
        for (int i = 0; i < text.length(); i++) {
            bytes[at + i] = (byte) text.charAt(i);
        }
    }
}
