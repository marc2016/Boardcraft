package app.boardcraft.images;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class VideoFormatTests {

    @Test
    void mp4AndWebmAreRecognised() {
        assertThat(VideoFormat.recognise(bytes(0, 0, 0, 0x20, 'f', 't', 'y', 'p', 'm', 'p', '4', '2')))
            .contains("video/mp4");
        assertThat(VideoFormat.recognise(bytes(0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42, 0x82, 0x84, 'w', 'e', 'b', 'm')))
            .contains("video/webm");
    }

    @Test
    void quickTimeMatroskaAndOthersAreNot() {
        assertThat(VideoFormat.recognise(bytes(0, 0, 0, 0x14, 'f', 't', 'y', 'p', 'q', 't', ' ', ' '))).isEmpty();
        assertThat(VideoFormat.recognise(
                bytes(0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42, 0x82, 0x88, 'm', 'a', 't', 'r', 'o', 's', 'k', 'a')))
            .isEmpty();
        assertThat(VideoFormat.recognise(bytes('P', 'K', 3, 4, 0, 0, 0, 0, 0, 0, 0, 0))).isEmpty();
        assertThat(VideoFormat.recognise(new byte[0])).isEmpty();
    }

    private static byte[] bytes(int... values) {
        byte[] bytes = new byte[values.length];
        for (int i = 0; i < values.length; i++) {
            bytes[i] = (byte) values[i];
        }
        return bytes;
    }
}
