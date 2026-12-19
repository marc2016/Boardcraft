package app.boardcraft.assistant;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;

import app.boardcraft.web.ApiException;

/**
 * A recording a person speaks a request into (#329). The browser sends it as
 * a WAV file it made itself, so that every provider reads it. It lives in
 * memory until it is transcribed and is stored and logged nowhere.
 */
public final class Speech {

    /** The longest recording, in seconds. */
    public static final int MAX_SECONDS = 120;

    /** The largest recording: two minutes at 16 kHz with one channel, and some room. */
    public static final int MAX_BYTES = 4 * 1024 * 1024;

    private Speech() {
    }

    /**
     * Checks that the bytes are a plain WAV recording: 16-bit PCM, one channel, 8 to 48 kHz.
     * @return its length in seconds
     * @throws ApiException {@code bad_audio} for anything else, or a recording longer than {@link #MAX_SECONDS}
     */
    public static double seconds(byte[] bytes) {
        if (bytes == null || bytes.length < 44 || bytes.length > MAX_BYTES || !tag(bytes, 0, "RIFF")
                || !tag(bytes, 8, "WAVE")) {
            throw bad("The recording is not a WAV file of at most 4 MB.");
        }
        ByteBuffer buffer = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);
        int rate = 0;
        long data = -1;
        int at = 12;
        while (at + 8 <= bytes.length) {
            long size = Integer.toUnsignedLong(buffer.getInt(at + 4));
            if (tag(bytes, at, "fmt ") && size >= 16 && at + 24 <= bytes.length) {
                int format = buffer.getShort(at + 8);
                int channels = buffer.getShort(at + 10);
                rate = buffer.getInt(at + 12);
                int bits = buffer.getShort(at + 22);
                if (format != 1 || channels != 1 || bits != 16 || rate < 8_000 || rate > 48_000) {
                    throw bad("The recording is not 16-bit PCM with one channel.");
                }
            }
            else if (tag(bytes, at, "data")) {
                data = Math.min(size, bytes.length - at - 8L);
                break;
            }
            at += (int) Math.min(8 + size + (size & 1), Integer.MAX_VALUE - at);
        }
        if (rate == 0 || data < 0) {
            throw bad("The recording is not a WAV file.");
        }
        double seconds = data / 2.0 / rate;
        if (seconds > MAX_SECONDS + 1) {
            throw bad("A recording is at most two minutes long.");
        }
        return seconds;
    }

    private static boolean tag(byte[] bytes, int at, String tag) {
        return at + 4 <= bytes.length && new String(bytes, at, 4, StandardCharsets.ISO_8859_1).equals(tag);
    }

    private static ApiException bad(String message) {
        return ApiException.badRequest("bad_audio", message);
    }
}
