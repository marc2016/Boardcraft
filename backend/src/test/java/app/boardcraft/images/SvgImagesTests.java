package app.boardcraft.images;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SvgImagesTests {

    private static SvgImages.Cleaned clean(String svg) {
        return SvgImages.clean(svg.getBytes(StandardCharsets.UTF_8)).orElseThrow();
    }

    private static String text(SvgImages.Cleaned cleaned) {
        return new String(cleaned.bytes(), StandardCharsets.UTF_8);
    }

    @Test
    void drawingsStayAndScriptsGo() {
        String cleaned = text(clean("""
                <?xml version="1.0"?>
                <!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
                <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
                     xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="40" height="20" onload="alert(1)">
                  <script>alert(2)</script>
                  <defs><linearGradient id="g"><stop offset="0" stop-color="red"/></linearGradient></defs>
                  <style>.a { fill: url(#g) }</style>
                  <a xlink:href="javascript:alert(3)"><rect class="a" width="10" height="10" onclick="alert(4)"/></a>
                  <circle r="5" fill="url(#g)" style="fill: url(https://evil.example/x.svg)" inkscape:label="dot"/>
                  <use xlink:href="https://evil.example/sprite.svg#icon"/>
                  <use href="#g"/>
                  <image href="https://evil.example/tracker.png"/>
                  <image href="data:image/png;base64,iVBORw0KGgo="/>
                  <foreignObject><div xmlns="http://www.w3.org/1999/xhtml">hi</div></foreignObject>
                  <animate attributeName="href" to="javascript:alert(5)"/>
                  <set attributeName="onclick" to="alert(6)"/>
                  <text>Hello</text>
                </svg>
                """));

        assertThat(cleaned).contains("<rect", "linearGradient", ".a { fill: url(#g) }", "fill=\"url(#g)\"", "Hello",
                "href=\"#g\"", "data:image/png;base64");
        assertThat(cleaned).doesNotContain("script", "alert", "onload", "onclick", "evil.example", "foreignObject",
                "animate", "<set", "<a", "inkscape", "DOCTYPE");
    }

    @Test
    void theSizeComesFromWidthAndHeightOrTheViewBox() {
        assertThat(clean("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"40px\" height=\"20\"/>"))
            .extracting(SvgImages.Cleaned::width, SvgImages.Cleaned::height).containsExactly(40, 20);
        SvgImages.Cleaned boxed = clean("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 12\"/>");
        assertThat(boxed).extracting(SvgImages.Cleaned::width, SvgImages.Cleaned::height).containsExactly(24, 12);
        assertThat(text(boxed)).contains("width=\"24\"", "height=\"12\"");
        assertThat(clean("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" viewBox=\"0,0,30,10\" height=\"5em\"/>"))
            .extracting(SvgImages.Cleaned::width, SvgImages.Cleaned::height).containsExactly(30, 10);
        assertThat(clean("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"60\" viewBox=\"0 0 30 10\"/>"))
            .extracting(SvgImages.Cleaned::width, SvgImages.Cleaned::height).containsExactly(60, 20);
        assertThat(clean("<svg xmlns=\"http://www.w3.org/2000/svg\"/>"))
            .extracting(SvgImages.Cleaned::width, SvgImages.Cleaned::height).containsExactly(300, 150);
    }

    @Test
    void whatIsNoSafeSvgIsRefused() {
        for (String refused : new String[] { "not a picture", "<svg>missing namespace</svg>",
                "<html><svg xmlns=\"http://www.w3.org/2000/svg\"/></html>", "<svg xmlns=\"http://www.w3.org/2000/svg\"><g>",
                "<!DOCTYPE svg [<!ENTITY a \"aaaa\">]><svg xmlns=\"http://www.w3.org/2000/svg\">&a;</svg>",
                "<!DOCTYPE svg [<!ENTITY x SYSTEM \"file:///etc/passwd\">]><svg xmlns=\"http://www.w3.org/2000/svg\">&x;</svg>" }) {
            assertThat(SvgImages.clean(refused.getBytes(StandardCharsets.UTF_8))).as(refused).isEmpty();
        }
    }
}
