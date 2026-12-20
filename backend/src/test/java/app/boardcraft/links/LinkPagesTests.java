package app.boardcraft.links;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LinkPagesTests {

    private static final URI BASE = URI.create("https://www.example.com/news/article");

    @Test
    void takesOpenGraphDataFirst() {
        LinkPages.Page page = read("""
                <!doctype html><html><head>
                <title>Page title</title>
                <meta name="description" content="Plain description">
                <meta property="og:title" content="Open &amp; shut &#8211; a story">
                <meta content='The short version' property='og:description'>
                <meta property="og:site_name" content="Example News">
                <meta property="og:image" content="/pictures/teaser.png">
                <link rel="icon" href="/icon-32.png" sizes="32x32">
                <link rel="apple-touch-icon" href="https://cdn.example.com/touch.png">
                </head><body><meta property="og:title" content="In the body"></body></html>
                """);
        assertThat(page.title()).isEqualTo("Open & shut – a story");
        assertThat(page.description()).isEqualTo("The short version");
        assertThat(page.site()).isEqualTo("Example News");
        assertThat(page.image()).isEqualTo(URI.create("https://www.example.com/pictures/teaser.png"));
        assertThat(page.icons()).containsExactly(URI.create("https://cdn.example.com/touch.png"),
                URI.create("https://www.example.com/icon-32.png"), URI.create("https://www.example.com/favicon.ico"));
    }

    @Test
    void fallsBackToTwitterAndThePagesOwnData() {
        LinkPages.Page twitter = read("""
                <head><meta name="twitter:title" content="Tweeted"><meta name="twitter:image" content="//img.example.org/x.jpg">
                <meta name="description" content="  Spread
                   over   lines ">
                """);
        assertThat(twitter.title()).isEqualTo("Tweeted");
        assertThat(twitter.description()).isEqualTo("Spread over lines");
        assertThat(twitter.site()).isEqualTo("example.com");
        assertThat(twitter.image()).isEqualTo(URI.create("https://img.example.org/x.jpg"));

        LinkPages.Page plain = read("<html><head><title>\n  Just a <b>title</b>\n</title></head></html>");
        assertThat(plain.title()).isEqualTo("Just a title");
        assertThat(plain.description()).isEmpty();
        assertThat(plain.image()).isNull();
        assertThat(plain.icons()).containsExactly(URI.create("https://www.example.com/favicon.ico"));
    }

    @Test
    void picturesWithOtherSchemesAreLeftOut() {
        LinkPages.Page page = read("""
                <meta property="og:image" content="javascript:alert(1)">
                <meta property="og:image:url" content="data:image/png;base64,AAAA">
                <link rel="icon" href="file:///etc/passwd">
                """);
        assertThat(page.image()).isNull();
        assertThat(page.icons()).containsExactly(URI.create("https://www.example.com/favicon.ico"));
    }

    @Test
    void readsTheCharsetThePageNames() {
        byte[] latin = "<meta charset=\"iso-8859-1\"><title>Grüße</title>".getBytes(StandardCharsets.ISO_8859_1);
        assertThat(LinkPages.read(BASE, "text/html", latin).title()).isEqualTo("Grüße");
        assertThat(LinkPages.read(BASE, "text/html; charset=ISO-8859-1", latin).title()).isEqualTo("Grüße");
    }

    @Test
    void longTextsAreCut() {
        LinkPages.Page page = read("<title>" + "word ".repeat(100) + "</title>");
        assertThat(page.title()).hasSize(LinkPages.MAX_TITLE).endsWith("…");
    }

    @Test
    void onlyWebAddressesAreLinks() {
        for (String good : List.of("https://example.com", "http://example.com/a?b=c#d", "HTTPS://Example.com/x",
                "https://example.com:8443/")) {
            assertThat(LinkPages.checkUrl(good)).as(good).isPresent();
        }
        for (String bad : List.of("", "example.com", "javascript:alert(1)", "data:text/html,x", "ftp://example.com",
                "https://user:pw@example.com/", "https:///path", "https://exa mple.com", "mailto:a@example.com",
                "https://example.com/" + "x".repeat(2000))) {
            assertThat(LinkPages.checkUrl(bad)).as(bad).isEmpty();
        }
    }

    private static LinkPages.Page read(String html) {
        return LinkPages.read(BASE, "text/html; charset=utf-8", html.getBytes(StandardCharsets.UTF_8));
    }
}
