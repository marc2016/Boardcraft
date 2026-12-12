package app.boardcraft.videos;

import java.util.Optional;

import org.junit.jupiter.api.Test;

import app.boardcraft.videos.VideoLinks.Link;

import static org.assertj.core.api.Assertions.assertThat;

/** Which links are taken for videos, and what is kept of them. */
class VideoLinksTests {

    private static final String ID = "dQw4w9WgXcQ";

    @Test
    void youtubeLinksInEveryCommonForm() {
        Link plain = new Link("youtube", ID, null, 0);
        assertThat(VideoLinks.parse("https://www.youtube.com/watch?v=" + ID)).contains(plain);
        assertThat(VideoLinks.parse("https://youtube.com/watch?feature=share&v=" + ID)).contains(plain);
        assertThat(VideoLinks.parse("http://m.youtube.com/watch?v=" + ID)).contains(plain);
        assertThat(VideoLinks.parse("https://music.youtube.com/watch?v=" + ID + "&list=RD")).contains(plain);
        assertThat(VideoLinks.parse("https://youtu.be/" + ID)).contains(plain);
        assertThat(VideoLinks.parse("https://www.youtube.com/shorts/" + ID)).contains(plain);
        assertThat(VideoLinks.parse("https://www.youtube.com/embed/" + ID)).contains(plain);
        assertThat(VideoLinks.parse("https://www.youtube-nocookie.com/embed/" + ID)).contains(plain);
        assertThat(VideoLinks.parse("https://www.youtube.com/live/" + ID + "?si=abc")).contains(plain);
        assertThat(VideoLinks.parse("  https://youtu.be/" + ID + "  \n")).contains(plain);
    }

    @Test
    void startTimesAreKept() {
        assertThat(VideoLinks.parse("https://youtu.be/" + ID + "?t=90")).map(Link::start).contains(90L);
        assertThat(VideoLinks.parse("https://www.youtube.com/watch?v=" + ID + "&t=1m30s")).map(Link::start)
            .contains(90L);
        assertThat(VideoLinks.parse("https://www.youtube.com/embed/" + ID + "?start=42")).map(Link::start)
            .contains(42L);
        assertThat(VideoLinks.parse("https://vimeo.com/76979871#t=1h2m3s")).map(Link::start).contains(3723L);
        assertThat(VideoLinks.parse("https://youtu.be/" + ID + "?t=nonsense")).map(Link::start).contains(0L);
        assertThat(VideoLinks.time("999999")).isEqualTo(VideoLinks.MAX_START);
    }

    @Test
    void vimeoLinksWithAndWithoutTheirHash() {
        assertThat(VideoLinks.parse("https://vimeo.com/76979871")).contains(new Link("vimeo", "76979871", null, 0));
        assertThat(VideoLinks.parse("https://vimeo.com/76979871/8272103f6e"))
            .contains(new Link("vimeo", "76979871", "8272103f6e", 0));
        assertThat(VideoLinks.parse("https://player.vimeo.com/video/76979871?h=8272103f6e&badge=0"))
            .contains(new Link("vimeo", "76979871", "8272103f6e", 0));
    }

    @Test
    void everythingElseIsNoVideo() {
        for (String link : new String[] { "https://example.com/watch?v=" + ID, "https://www.youtube.com/playlist?list=PL1",
                "https://www.youtube.com/watch?v=short", "https://www.youtube.com/@channel",
                "https://vimeo.com/channels/staffpicks", "https://vimeo.com/76979871/not-a-hash",
                "https://player.vimeo.com/video/abc", "ftp://youtu.be/" + ID, "https://youtu.be:8443/" + ID,
                "https://user@youtu.be/" + ID, "javascript:alert(1)", "not a link", "",
                "https://www.youtube.com/watch?v=" + ID.substring(0, 10) + "/" }) {
            assertThat(VideoLinks.parse(link)).as(link).isEqualTo(Optional.empty());
        }
        assertThat(VideoLinks.parse(null)).isEmpty();
    }

    @Test
    void checksIdsAndHashes() {
        assertThat(VideoLinks.validId("youtube", ID)).isTrue();
        assertThat(VideoLinks.validId("youtube", "dQw4w9WgXc/")).isFalse();
        assertThat(VideoLinks.validId("youtube", "dQw4w9WgXc?")).isFalse();
        assertThat(VideoLinks.validId("vimeo", "76979871")).isTrue();
        assertThat(VideoLinks.validId("vimeo", ID)).isFalse();
        assertThat(VideoLinks.validId("other", ID)).isFalse();
        assertThat(VideoLinks.validHash("youtube", null)).isTrue();
        assertThat(VideoLinks.validHash("youtube", "8272103f6e")).isFalse();
        assertThat(VideoLinks.validHash("vimeo", "8272103f6e")).isTrue();
        assertThat(VideoLinks.validHash("vimeo", "../x")).isFalse();
    }

    @Test
    void thePublicPageIsBuiltFromTheCheckedParts() {
        assertThat(VideoLinks.page(new Link("youtube", ID, null, 30))).isEqualTo("https://www.youtube.com/watch?v=" + ID);
        assertThat(VideoLinks.page(new Link("vimeo", "1", "abcdef", 0))).isEqualTo("https://vimeo.com/1/abcdef");
    }
}
