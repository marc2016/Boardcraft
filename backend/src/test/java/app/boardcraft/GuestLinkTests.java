package app.boardcraft;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Guest links: people without an account on a whole board (#13). */
class GuestLinkTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Test
    void guestLinksAreOffUntilAnAdministratorSwitchesThemOn() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        assertThat(ada.get("/api/admin/settings").<Boolean>read("$.guestLinks")).isFalse();
        assertThat(ada.get("/api/boards/" + board + "/guest-links").<Boolean>read("$.available")).isFalse();
        Browser.Response refused = ada.post("/api/boards/" + board + "/guest-links",
                Map.of("role", "editor", "lifetime", "7d"));
        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("guest_links_off");

        assertThat(ada.put("/api/admin/settings", Map.of("guestLinks", true)).<Boolean>read("$.guestLinks"))
            .isTrue();
        assertThat(ada.get("/api/admin/log").body()).contains("guestLinks");
        assertThat(ada.post("/api/boards/" + board + "/guest-links", Map.of("role", "editor", "lifetime", "7d"))
            .status()).isEqualTo(200);
    }

    @Test
    void onlyTheOwnerHandlesGuestLinks() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Workshop");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        String link = createLink(ada, board, "viewer", "1d");

        assertThat(grace.get("/api/boards/" + board + "/guest-links").status()).isEqualTo(403);
        assertThat(grace.post("/api/boards/" + board + "/guest-links", Map.of("role", "editor")).status())
            .isEqualTo(403);
        String linkId = ada.get("/api/boards/" + board + "/guest-links").read("$.links[0].id");
        assertThat(grace.delete("/api/boards/" + board + "/guest-links/" + linkId).status()).isEqualTo(403);
        assertThat(browser().get("/api/boards/" + board + "/guest-links").status()).isEqualTo(401);

        // One link per role: asking again gives the same one.
        assertThat(createLink(ada, board, "viewer", "30d")).isEqualTo(link);
        assertThat(ada.get("/api/boards/" + board + "/guest-links").<List<Object>>read("$.links")).hasSize(1);
    }

    @Test
    void aGuestJoinsWithANameAndEditsLive() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        String token = token(createLink(ada, board, "editor", "7d"));
        Socket adasTab = ada.socket(board);
        adasTab.next("init");

        Browser kim = browser();
        Browser.Response link = kim.get("/api/guest/boards/" + token);
        assertThat(link.<String>read("$.boardName")).isEqualTo("Workshop");
        assertThat(link.<String>read("$.role")).isEqualTo("editor");
        assertThat(link.<String>read("$.guestName")).isNull();
        // Nothing else about the board before joining.
        assertThat(link.body()).doesNotContain("ada@example.com").doesNotContain(board);
        assertThat(kim.get("/api/guest/boards/" + token + "/board").status()).isEqualTo(401);
        assertThat(kim.guestSocketStatus(token)).isEqualTo(404);

        assertThat(kim.post("/api/guest/boards/" + token + "/join", Map.of("name", " ")).code())
            .isEqualTo("invalid_guest_name");
        assertThat(kim.post("/api/guest/boards/" + token + "/join", Map.of("name", "x".repeat(41))).code())
            .isEqualTo("invalid_guest_name");
        Browser.Response joined = kim.post("/api/guest/boards/" + token + "/join", Map.of("name", " Kim "));
        assertThat(joined.status()).isEqualTo(201);
        assertThat(joined.<String>read("$.id")).isEqualTo(board);
        assertThat(joined.<String>read("$.guestName")).isEqualTo("Kim");
        assertThat(joined.setCookies()).anySatisfy((cookie) -> assertThat(cookie).startsWith("BG_").contains("HttpOnly"));
        assertThat(kim.get("/api/guest/boards/" + token).<String>read("$.guestName")).isEqualTo("Kim");

        Socket kimsTab = kim.guestSocket(token);
        String init = kimsTab.next("init");
        assertThat(JsonPath.<String>read(init, "$.role")).isEqualTo("editor");
        assertThat(JsonPath.<Boolean>read(init, "$.you.guest")).isTrue();
        assertThat(JsonPath.<String>read(init, "$.you.accountId")).isNull();
        // People are named, without their addresses (the test account's name holds its address).
        assertThat(JsonPath.<List<String>>read(init, "$.people[*].name")).containsExactly("Name of ada@example.com");
        assertThat(init).doesNotContain("\"email\"");
        String joinedMessage = adasTab.next("joined");
        assertThat(JsonPath.<String>read(joinedMessage, "$.name")).isEqualTo("Kim");
        assertThat(JsonPath.<Boolean>read(joinedMessage, "$.guest")).isTrue();

        String note = UUID.randomUUID().toString();
        kimsTab.put(note(note));
        kimsTab.next("elements");
        assertThat(JsonPath.<List<String>>read(adasTab.next("elements"), "$.elements[*].id")).containsExactly(note);
        // A guest may point the others to an element.
        kimsTab.send("highlight", Map.of("ids", List.of(note)));
        assertThat(JsonPath.<List<String>>read(adasTab.next("highlight"), "$.ids")).containsExactly(note);
        // The history names the guest.
        String steps = ada.get("/api/boards/" + board + "/history/steps?from=0&to=100").body();
        assertThat(steps).contains("\"guest\":\"Kim\"");
    }

    @Test
    void guestsMayNotDoWhatNeedsAnAccount() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note));
        adasTab.next("elements");

        Browser kim = guest(ada, board, "editor", "Kim");
        Socket kimsTab = kim.guestSocket(guestToken(ada, board, "editor"));
        kimsTab.next("init");
        for (Map.Entry<String, Map<String, Object>> message : Map.<String, Map<String, Object>>of(
                "comment", Map.of("element", note, "id", UUID.randomUUID().toString(), "text", "Hi"),
                "park", Map.of("element", note),
                "inbox", Map.of("element", note, "open", 30),
                "live", Map.of("emoji", "👍"),
                "bring", Map.of("all", true)).entrySet()) {
            kimsTab.send(message.getKey(), message.getValue());
            assertThat(JsonPath.<String>read(kimsTab.next("refused"), "$.code")).as(message.getKey())
                .isEqualTo("forbidden");
        }
        assertThat(adasTab.receives("comments", A_MOMENT)).isFalse();

        // The signed-in API stays closed to a guest's browser.
        assertThat(kim.get("/api/boards").status()).isEqualTo(401);
        assertThat(kim.get("/api/boards/" + board).status()).isEqualTo(401);
        assertThat(kim.get("/api/account").status()).isEqualTo(401);
        assertThat(kim.socketStatus(board, Socket.OWN_ORIGIN)).isEqualTo(401);
        assertThat(kim.postBytes("/api/boards/" + board + "/images", Images.png(10, 10), "image/png").status())
            .isEqualTo(401);
    }

    @Test
    void guestsOfBothLinksReactToNotesAndTheirReactionsStay() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note));
        adasTab.next("elements");
        adasTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", true));
        adasTab.next("reactions");

        Browser kim = guest(ada, board, "viewer", "Kim");
        Socket kimsTab = kim.guestSocket(guestToken(ada, board, "viewer"));
        String kimsId = JsonPath.read(kimsTab.next("init"), "$.you.guestId");
        Browser lou = guest(ada, board, "editor", "Lou");
        Socket lousTab = lou.guestSocket(guestToken(ada, board, "editor"));
        String lousId = JsonPath.read(lousTab.next("init"), "$.you.guestId");

        // One after the other, so that the order of the people is known.
        kimsTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", true));
        for (Socket tab : List.of(adasTab, kimsTab, lousTab)) {
            tab.next("reactions");
        }
        lousTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", true));
        for (Socket tab : List.of(adasTab, kimsTab, lousTab)) {
            String both = tab.next("reactions");
            assertThat(JsonPath.<List<String>>read(both, "$.reactions[0].people[*].name"))
                .containsExactly("Name of ada@example.com", "Kim", "Lou");
            assertThat(JsonPath.<List<Object>>read(both, "$.reactions[0].people[*].accountId"))
                .containsExactly(idOf("ada@example.com"), null, null);
            assertThat(JsonPath.<List<String>>read(both, "$.reactions[0].people[*].guestId"))
                .containsExactly(kimsId, lousId);
        }
        lousTab.send("react", Map.of("element", note, "emoji", "👋", "on", true));
        for (Socket tab : List.of(adasTab, kimsTab, lousTab)) {
            assertThat(JsonPath.<String>read(tab.next("reactions"), "$.reactions[0].emoji")).isEqualTo("👋");
        }

        // The same reaction again counts once; taking it back takes only the guest's own.
        kimsTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", true));
        assertThat(JsonPath.<List<String>>read(kimsTab.next("reactions"), "$.reactions[0].people[*].name"))
            .hasSize(3);
        assertThat(adasTab.receives("reactions", A_MOMENT)).isFalse();
        kimsTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", false));
        assertThat(JsonPath.<List<String>>read(adasTab.next("reactions"), "$.reactions[0].people[*].name"))
            .containsExactly("Name of ada@example.com", "Lou");
        kimsTab.send("react", Map.of("element", note, "emoji", "heart", "on", true));
        adasTab.next("reactions");

        // A guest who is removed, and a link that ends, leave the reactions with their names.
        Browser.Response links = ada.get("/api/boards/" + board + "/guest-links");
        String kimsGuest = links.<List<String>>read("$.links[?(@.role == 'viewer')].guests[0].id").get(0);
        assertThat(ada.delete("/api/boards/" + board + "/guests/" + kimsGuest).status()).isEqualTo(204);
        String editLink = links.<List<String>>read("$.links[?(@.role == 'editor')].id").get(0);
        assertThat(ada.delete("/api/boards/" + board + "/guest-links/" + editLink).status()).isEqualTo(204);
        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.reactions[*].emoji")).containsExactly("thumbs-up", "👋",
                "heart");
        assertThat(JsonPath.<List<String>>read(init, "$.reactions[*].people[*].name"))
            .containsExactly("Name of ada@example.com", "Lou", "Lou", "Kim");
    }

    @Test
    void aGuestOfAViewLinkChangesNothing() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        Browser kim = guest(ada, board, "viewer", "Kim");
        Socket kimsTab = kim.guestSocket(guestToken(ada, board, "viewer"));
        assertThat(JsonPath.<String>read(kimsTab.next("init"), "$.role")).isEqualTo("viewer");
        kimsTab.put(note(UUID.randomUUID().toString()));
        assertThat(JsonPath.<String>read(kimsTab.next("refused"), "$.code")).isEqualTo("forbidden");
    }

    @Test
    void revokingAndRemovingTakeGuestsOffAtOnce() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        Browser kim = guest(ada, board, "editor", "Kim");
        Browser lou = guest(ada, board, "editor", "Lou");
        String token = guestToken(ada, board, "editor");
        Socket kimsTab = kim.guestSocket(token);
        kimsTab.next("init");
        Socket lousTab = lou.guestSocket(token);
        lousTab.next("init");

        Browser.Response links = ada.get("/api/boards/" + board + "/guest-links");
        assertThat(links.<List<String>>read("$.links[0].guests[*].name")).containsExactly("Kim", "Lou");
        String kimsId = links.read("$.links[0].guests[0].id");
        assertThat(ada.delete("/api/boards/" + board + "/guests/" + kimsId).status()).isEqualTo(204);
        assertThat(kimsTab.closeCode()).isEqualTo(4404);
        assertThat(kim.guestSocketStatus(token)).isEqualTo(404);
        assertThat(lousTab.receives("left", A_MOMENT)).isTrue();

        String linkId = links.read("$.links[0].id");
        assertThat(ada.delete("/api/boards/" + board + "/guest-links/" + linkId).status()).isEqualTo(204);
        assertThat(lousTab.closeCode()).isEqualTo(4404);
        assertThat(lou.get("/api/guest/boards/" + token).code()).isEqualTo("guest_link_invalid");
    }

    @Test
    void aLinkEndsWhenItsTimeRunsOutOrGuestLinksAreSwitchedOff() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        Browser kim = guest(ada, board, "editor", "Kim");
        String token = guestToken(ada, board, "editor");
        Socket tab = kim.guestSocket(token);
        tab.next("init");

        ada.put("/api/admin/settings", Map.of("guestLinks", false));
        assertThat(tab.closeCode()).isEqualTo(4404);
        assertThat(kim.get("/api/guest/boards/" + token).status()).isEqualTo(404);
        // Switched on again, the link works again for the same guest.
        switchOn(ada);
        assertThat(kim.get("/api/guest/boards/" + token).<String>read("$.guestName")).isEqualTo("Kim");

        this.clock.advance(Duration.ofDays(1).plusMinutes(1));
        assertThat(kim.get("/api/guest/boards/" + token).status()).isEqualTo(404);
        assertThat(kim.guestSocketStatus(token)).isEqualTo(404);
        // An owner who asks again gets a new link.
        assertThat(token(createLink(ada, board, "editor", "7d"))).isNotEqualTo(token);
    }

    @Test
    void aBoardInTheTrashEndsItsGuestLinks() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        Browser kim = guest(ada, board, "viewer", "Kim");
        String token = guestToken(ada, board, "viewer");
        Socket tab = kim.guestSocket(token);
        tab.next("init");
        assertThat(ada.delete("/api/boards/" + board).status()).isEqualTo(204);
        assertThat(tab.closeCode()).isEqualTo(4404);
        assertThat(kim.get("/api/guest/boards/" + token).status()).isEqualTo(404);
    }

    @Test
    void joinsFromOneAddressAreLimited() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        String token = token(createLink(ada, board, "viewer", "7d"));
        Browser someone = browser();
        for (int i = 0; i < 20; i++) {
            assertThat(someone.post("/api/guest/boards/" + token + "/join", Map.of("name", "G" + i)).status())
                .isEqualTo(201);
        }
        Browser.Response refused = someone.post("/api/guest/boards/" + token + "/join", Map.of("name", "One more"));
        assertThat(refused.status()).isEqualTo(429);
        assertThat(refused.code()).isEqualTo("too_many_joins");
        assertThat(browser().post("/api/guest/boards/unknown/join", Map.of("name", "Kim")).code())
            .isEqualTo("guest_link_invalid");
    }

    @Test
    void uploadedVideosOfTheBoardOnlyReachItsGuests() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        String other = createBoard(ada, "Other");
        String video = ada.postBytes("/api/boards/" + board + "/video-files", VideoFileTests.mp4(5_000), "video/mp4")
            .read("$.id");
        String foreign = ada.postBytes("/api/boards/" + other + "/video-files", VideoFileTests.mp4(5_000),
                "video/mp4").read("$.id");
        Browser kim = guest(ada, board, "viewer", "Kim");
        String token = guestToken(ada, board, "viewer");
        var part = kim.getBytes("/api/guest/boards/" + token + "/video-files/" + video, "Range", "bytes=0-99");
        assertThat(part.statusCode()).isEqualTo(206);
        assertThat(part.body()).hasSize(100);
        assertThat(kim.getBytes("/api/guest/boards/" + token + "/video-files/" + foreign).statusCode())
            .isEqualTo(404);
        assertThat(browser().getBytes("/api/guest/boards/" + token + "/video-files/" + video).statusCode())
            .isEqualTo(401);
    }

    @Test
    void imagesOfTheBoardOnlyReachItsGuests() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        String other = createBoard(ada, "Other");
        String image = ada.postBytes("/api/boards/" + board + "/images", Images.png(20, 10), "image/png").read("$.id");
        String foreign = ada.postBytes("/api/boards/" + other + "/images", Images.png(20, 10), "image/png")
            .read("$.id");
        Browser kim = guest(ada, board, "viewer", "Kim");
        String token = guestToken(ada, board, "viewer");
        assertThat(kim.getBytes("/api/guest/boards/" + token + "/images/" + image).statusCode()).isEqualTo(200);
        assertThat(kim.getBytes("/api/guest/boards/" + token + "/images/" + foreign).statusCode()).isEqualTo(404);
        assertThat(browser().getBytes("/api/guest/boards/" + token + "/images/" + image).statusCode())
            .isEqualTo(401);
    }

    // ---- Helpers ------------------------------------------------------------------------

    @Test
    void aSignedInPersonMayJoinWithTheAccountInstead() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        String viewToken = guestToken(ada, board, "viewer");
        String editToken = guestToken(ada, board, "editor");

        // Somebody without an account is offered nothing but the guest way.
        Browser kim = browser();
        assertThat(kim.get("/api/guest/boards/" + viewToken).<Object>read("$.account")).isNull();
        assertThat(kim.post("/api/guest/boards/" + viewToken + "/join-account", Map.of()).status()).isEqualTo(401);

        Browser grace = signedIn("grace@example.com");
        Browser.Response link = grace.get("/api/guest/boards/" + viewToken);
        assertThat(link.<String>read("$.account.name")).isNotBlank();
        assertThat(link.<String>read("$.account.currentRole")).isNull();
        assertThat(grace.get("/api/boards/" + board).status()).isEqualTo(404);

        Browser.Response joined = grace.post("/api/guest/boards/" + viewToken + "/join-account", Map.of());
        assertThat(joined.status()).isEqualTo(200);
        assertThat(joined.<String>read("$.boardId")).isEqualTo(board);
        assertThat(joined.<String>read("$.role")).isEqualTo("viewer");
        assertThat(grace.get("/api/boards/" + board).<String>read("$.role")).isEqualTo("viewer");
        assertThat(grace.get("/api/guest/boards/" + viewToken).<String>read("$.account.currentRole"))
            .isEqualTo("viewer");
        // She is a member, not a guest.
        assertThat(ada.get("/api/boards/" + board + "/guest-links").body()).doesNotContain("grace");

        // The edit link raises the role; the view link never lowers it again.
        assertThat(grace.post("/api/guest/boards/" + editToken + "/join-account", Map.of()).<String>read("$.role"))
            .isEqualTo("editor");
        assertThat(grace.post("/api/guest/boards/" + viewToken + "/join-account", Map.of()).<String>read("$.role"))
            .isEqualTo("editor");
        assertThat(grace.get("/api/boards/" + board).<String>read("$.role")).isEqualTo("editor");

        // An owner who opens the own link stays the owner.
        assertThat(ada.post("/api/guest/boards/" + viewToken + "/join-account", Map.of()).<String>read("$.role"))
            .isEqualTo("owner");
    }

    @Test
    void joiningWithTheAccountNeedsALinkThatWorks() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        String token = guestToken(ada, board, "editor");
        Browser grace = signedIn("grace@example.com");

        ada.put("/api/admin/settings", Map.of("guestLinks", false));
        assertThat(grace.post("/api/guest/boards/" + token + "/join-account", Map.of()).status()).isEqualTo(404);
        switchOn(ada);

        this.clock.advance(Duration.ofDays(1).plusMinutes(1));
        assertThat(grace.post("/api/guest/boards/" + token + "/join-account", Map.of()).status()).isEqualTo(404);

        String fresh = guestToken(ada, board, "editor");
        String linkId = ada.get("/api/boards/" + board + "/guest-links").read("$.links[0].id");
        ada.delete("/api/boards/" + board + "/guest-links/" + linkId);
        assertThat(grace.post("/api/guest/boards/" + fresh + "/join-account", Map.of()).status()).isEqualTo(404);
        assertThat(grace.get("/api/boards/" + board).status()).isEqualTo(404);
    }

    @Test
    void aMemberWhoJoinedWithTheAccountStaysWhenTheLinkEnds() {
        Browser ada = signedIn("ada@example.com");
        switchOn(ada);
        String board = createBoard(ada, "Workshop");
        String token = guestToken(ada, board, "editor");
        Browser grace = signedIn("grace@example.com");
        grace.post("/api/guest/boards/" + token + "/join-account", Map.of());

        String linkId = ada.get("/api/boards/" + board + "/guest-links").read("$.links[0].id");
        ada.delete("/api/boards/" + board + "/guest-links/" + linkId);
        assertThat(grace.get("/api/boards/" + board).<String>read("$.role")).isEqualTo("editor");
        assertThat(ada.get("/api/boards/" + board).body()).contains("grace@example.com");
    }

    private static void switchOn(Browser admin) {
        assertThat(admin.put("/api/admin/settings", Map.of("guestLinks", true)).status()).isEqualTo(200);
    }

    private static String createLink(Browser owner, String board, String role, String lifetime) {
        Browser.Response created = owner.post("/api/boards/" + board + "/guest-links",
                Map.of("role", role, "lifetime", lifetime));
        assertThat(created.status()).isEqualTo(200);
        assertThat(created.<String>read("$.role")).isEqualTo(role);
        return created.read("$.url");
    }

    private static String guestToken(Browser owner, String board, String role) {
        return token(createLink(owner, board, role, "1d"));
    }

    private Browser guest(Browser owner, String board, String role, String name) {
        Browser guest = browser();
        assertThat(guest.post("/api/guest/boards/" + guestToken(owner, board, role) + "/join", Map.of("name", name))
            .status()).isEqualTo(201);
        return guest;
    }

    private static String token(String url) {
        return url.substring(url.lastIndexOf('/') + 1);
    }

    private static Map<String, Object> note(String id) {
        return Map.of("id", id, "type", "note", "z", 1, "data",
                Map.of("x", 100, "y", 80, "w", 160, "h", 160, "color", "yellow", "text", "Idea"));
    }
}
