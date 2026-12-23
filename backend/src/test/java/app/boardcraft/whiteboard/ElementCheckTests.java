package app.boardcraft.whiteboard;

import java.util.Collections;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.whiteboard.ElementCheck.Incoming;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** What the server takes for an element and what it does not. */
class ElementCheckTests {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final String ID = UUID.randomUUID().toString();

    @Test
    void acceptsEveryTypeAndKeepsItsFields() {
        Incoming note = check("note", "{'x':10,'y':-20.5,'w':160,'h':160,'color':'yellow','text':'Hello'}");
        assertThat(note.id()).hasToString(ID);
        assertThat(note.type()).isEqualTo("note");
        assertThat(note.z()).isEqualTo(3);
        assertThat(note.restore()).isFalse();
        assertThat(note.data().toString())
            .isEqualTo("{\"x\":10.0,\"y\":-20.5,\"w\":160.0,\"h\":160.0,\"color\":\"yellow\",\"text\":\"Hello\"}");

        assertThat(check("shape", "{'x':0,'y':0,'w':10,'h':10,'shape':'diamond','color':'blue','fill':true,'text':''}")
            .data()
            .get("shape")
            .stringValue()).isEqualTo("diamond");
        assertThat(check("text", "{'x':0,'y':0,'w':200,'color':'ink','size':'l','text':'Title'}").data().has("h"))
            .isFalse();
        assertThat(check("pen", "{'points':[0,0,5,5,10,0],'color':'red','width':4}").data().get("points").size())
            .isEqualTo(6);
        Incoming line = check("line", "{'from':{'x':0,'y':0,'element':'" + ID + "'},'to':{'x':50,'y':50},"
                + "'color':'ink','width':2,'startHead':false,'endHead':true}");
        assertThat(line.data().get("from").get("element").stringValue()).isEqualTo(ID);
        assertThat(line.data().get("to").has("element")).isFalse();
    }

    @Test
    void keepsTheSideOfADockedEndAndTheFormOfALine() {
        Incoming line = check("line", "{'from':{'x':0,'y':0,'element':'" + ID + "','side':'right'},"
                + "'to':{'x':50,'y':50,'side':'left'},'color':'ink','width':2,'startHead':false,'endHead':true,"
                + "'route':'elbow'}");

        assertThat(line.data().get("from").get("side").stringValue()).isEqualTo("right");
        assertThat(line.data().get("to").has("side")).isFalse();
        assertThat(line.data().get("route").stringValue()).isEqualTo("elbow");
    }

    @Test
    void keepsWhetherAStrokeIsAHighlighter() {
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'orange','width':16,'highlight':true}")
            .data()
            .get("highlight")
            .booleanValue()).isTrue();
        // Strokes from before the highlighter are normal strokes.
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':4}").data().get("highlight").booleanValue())
            .isFalse();
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'highlight':'yes'}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'highlight':1}");
        // A stroke can fill the area it encloses in a colour of shapes; without an opacity it is opaque.
        var filled = check("pen", "{'points':[0,0,5,5,0,5],'color':'red','width':4,'fill':'yellow','fillOpacity':40}")
            .data();
        assertThat(filled.get("fill").asString()).isEqualTo("yellow");
        assertThat(filled.get("fillOpacity").asInt()).isEqualTo(40);
        assertThat(check("pen", "{'points':[0,0,5,5,0,5],'color':'red','width':4,'fill':'pink'}").data()
            .get("fillOpacity")
            .asInt()).isEqualTo(100);
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':4}").data().has("fill")).isFalse();
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'fill':'gold'}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'fill':'pink','fillOpacity':50}");
        // A stroke that follows a stylus's pressure is an outline of its own and keeps no fill.
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':4,'pressures':[0.2,0.8],'fill':'pink'}")
            .data()
            .has("fill")).isFalse();
    }

    @Test
    void keepsTheNoteAStrokeBelongsTo() {
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':3,'note':'" + ID + "'}").data()
            .get("note")
            .stringValue()).isEqualTo(ID);
        // Strokes from before ink on notes, and free strokes, have no note.
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':3}").data().has("note")).isFalse();
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':3,'note':null}").data().has("note"))
            .isFalse();
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':3,'note':'not an id'}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':3,'note':42}");
    }

    @Test
    void keepsTheStylusPressuresOfAStroke() {
        assertThat(check("pen", "{'points':[0,0,5,5,10,0],'color':'red','width':4,'pressures':[0,0.5,1]}").data()
            .get("pressures")
            .toString()).isEqualTo("[0.0,0.5,1.0]");
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':4}").data().has("pressures")).isFalse();
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':4,'pressures':null}").data()
            .has("pressures")).isFalse();
        refused("pen", "{'points':[0,0,5,5,10,0],'color':'red','width':4,'pressures':[0.5,0.5]}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'pressures':[0.5,1.5]}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'pressures':[0.5,-0.1]}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'pressures':[0.5,'hard']}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':4,'pressures':0.5}");
    }

    @Test
    void aLineWithoutAFormIsStraight() {
        Incoming line = check("line",
                "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},'color':'ink','width':2,'startHead':false,'endHead':true}");

        assertThat(line.data().get("route").stringValue()).isEqualTo("straight");
    }

    @Test
    void refusesAnUnknownSideOrForm() {
        refused("line", "{'from':{'x':0,'y':0,'element':'" + ID + "','side':'middle'},'to':{'x':5,'y':5},"
                + "'color':'ink','width':2,'startHead':false,'endHead':true}");
        refused("line", "{'from':{'x':0,'y':0,'element':'" + ID + "','side':3},'to':{'x':5,'y':5},"
                + "'color':'ink','width':2,'startHead':false,'endHead':true}");
        refused("line", "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},"
                + "'color':'ink','width':2,'startHead':false,'endHead':true,'route':'wavy'}");
    }

    @Test
    void keepsTheKindsOfHeadsTheStyleAndTheCurvedForm() {
        Incoming line = check("line", "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},'color':'ink','width':6,"
                + "'startHead':true,'endHead':true,'startKind':'bar','endKind':'crowfoot','dash':'dashed',"
                + "'route':'curved'}");

        assertThat(line.data().get("startKind").stringValue()).isEqualTo("bar");
        assertThat(line.data().get("endKind").stringValue()).isEqualTo("crowfoot");
        assertThat(line.data().get("dash").stringValue()).isEqualTo("dashed");
        assertThat(line.data().get("route").stringValue()).isEqualTo("curved");
    }

    @Test
    void aLineFromBeforeIsSolidWithArrows() {
        Incoming line = check("line",
                "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},'color':'ink','width':3,'startHead':true,'endHead':true,"
                        + "'dash':null}");

        assertThat(line.data().get("startKind").stringValue()).isEqualTo("arrow");
        assertThat(line.data().get("endKind").stringValue()).isEqualTo("arrow");
        assertThat(line.data().get("dash").stringValue()).isEqualTo("solid");
    }

    @Test
    void refusesAnUnknownKindOfHeadOrStyle() {
        String line = "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},'color':'ink','width':2,'startHead':true,"
                + "'endHead':true,";
        refused("line", line + "'endKind':'star'}");
        refused("line", line + "'startKind':1}");
        refused("line", line + "'dash':'wavy'}");
        refused("line", line + "'dash':true}");
    }

    @Test
    void keepsTheLabelOfALine() {
        String line = "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},'color':'ink','width':3,'startHead':false,"
                + "'endHead':true";

        assertThat(check("line", line + ",'label':'yes\\nno'}").data().get("label").stringValue())
            .isEqualTo("yes\nno");
        assertThat(check("line", line + "}").data().has("label")).isFalse();
        assertThat(check("line", line + ",'label':''}").data().has("label")).isFalse();
        assertThat(check("line", line + ",'label':'" + "a".repeat(200) + "'}").data().get("label").stringValue())
            .hasSize(200);
        refused("line", line + ",'label':'" + "a".repeat(201) + "'}");
        refused("line", line + ",'label':7}");
    }

    @Test
    void aShapeTakesTheColoursOfShapesAndAnOpacity() {
        Incoming shape = check("shape",
                "{'x':0,'y':0,'w':10,'h':10,'shape':'rectangle','color':'magenta','fill':true,'fillOpacity':60,"
                        + "'text':''}");

        assertThat(shape.data().get("color").stringValue()).isEqualTo("magenta");
        assertThat(shape.data().get("fillOpacity").isInt()).isTrue();
        assertThat(shape.data().get("fillOpacity").intValue()).isEqualTo(60);
        assertThat(check("shape",
                "{'x':0,'y':0,'w':10,'h':10,'shape':'rectangle','color':'blue','fill':true,'fillOpacity':100.0,"
                        + "'text':''}")
            .data()
            .get("fillOpacity")
            .intValue()).isEqualTo(100);
    }

    @Test
    void aShapeKeepsTheFormatOfItsText() {
        String shape = "{'x':0,'y':0,'w':10,'h':10,'shape':'rectangle','color':'blue','fill':true,'text':'Hi'";

        Incoming formatted = check("shape", shape + ",'align':'left','valign':'bottom','font':'hand','textSize':'xl',"
                + "'bold':true,'italic':true,'underline':true,'strike':false}");
        assertThat(formatted.data().get("align").stringValue()).isEqualTo("left");
        assertThat(formatted.data().get("valign").stringValue()).isEqualTo("bottom");
        assertThat(formatted.data().get("font").stringValue()).isEqualTo("hand");
        assertThat(formatted.data().get("textSize").stringValue()).isEqualTo("xl");
        assertThat(formatted.data().get("bold").booleanValue()).isTrue();
        assertThat(formatted.data().get("italic").booleanValue()).isTrue();
        assertThat(formatted.data().get("underline").booleanValue()).isTrue();
        assertThat(formatted.data().has("strike")).isFalse();

        Incoming plain = check("shape", shape + "}");
        for (String field : new String[] { "align", "valign", "font", "textSize", "bold", "italic", "underline",
                "strike" }) {
            assertThat(plain.data().has(field)).isFalse();
        }
    }

    @Test
    void refusesAnUnknownFormatOfShapeText() {
        String shape = "{'x':0,'y':0,'w':10,'h':10,'shape':'rectangle','color':'blue','fill':true,'text':'Hi'";

        refused("shape", shape + ",'font':'comic'}");
        refused("shape", shape + ",'align':'justify'}");
        refused("shape", shape + ",'valign':'center'}");
        refused("shape", shape + ",'textSize':'xxl'}");
        refused("shape", shape + ",'bold':'yes'}");
    }

    @Test
    void aShapeWithoutAnOpacityGetsThePaleStep() {
        Incoming shape = check("shape",
                "{'x':0,'y':0,'w':10,'h':10,'shape':'ellipse','color':'blue','fill':true,'text':''}");
        Incoming withNull = check("shape",
                "{'x':0,'y':0,'w':10,'h':10,'shape':'ellipse','color':'blue','fill':true,'fillOpacity':null,"
                        + "'text':''}");

        assertThat(shape.data().get("fillOpacity").intValue()).isEqualTo(20);
        assertThat(withNull.data().get("fillOpacity").intValue()).isEqualTo(20);
    }

    @Test
    void refusesAnUnknownOpacityAndColoursOfShapesElsewhere() {
        for (String opacity : new String[] { "50", "0", "120", "-20", "40.5", "'60'", "true" }) {
            refused("shape", "{'x':0,'y':0,'w':10,'h':10,'shape':'rectangle','color':'blue','fill':true,"
                    + "'fillOpacity':" + opacity + ",'text':''}");
        }
        refused("shape", "{'x':0,'y':0,'w':10,'h':10,'shape':'rectangle','color':'gold','fill':true,'text':''}");
        refused("line", "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},"
                + "'color':'magenta','width':2,'startHead':false,'endHead':true}");
        refused("text", "{'x':0,'y':0,'w':200,'color':'magenta','size':'l','text':'Title'}");
        refused("pen", "{'points':[0,0,5,5],'color':'white','width':4}");
    }

    @Test
    void anIconIsAKnownIconInAShapeColour() {
        Incoming icon = check("icon",
                "{'x':10,'y':20,'w':48,'h':48,'icon':'rocket-launch','color':'magenta','text':'x','fill':true}");

        assertThat(icon.type()).isEqualTo("icon");
        assertThat(icon.data().toString()).isEqualTo(
                "{\"x\":10.0,\"y\":20.0,\"w\":48.0,\"h\":48.0,\"icon\":\"rocket-launch\",\"color\":\"magenta\"}");
    }

    @Test
    void anIconIsKeptSquare() {
        Incoming icon = check("icon", "{'x':0,'y':0,'w':40,'h':60,'icon':'server','color':'ink'}");

        assertThat(icon.data().get("w").doubleValue()).isEqualTo(40);
        assertThat(icon.data().get("h").doubleValue()).isEqualTo(40);
    }

    @Test
    void refusesAnUnknownIconOrColour() {
        refused("icon", "{'x':0,'y':0,'w':48,'h':48,'icon':'no-such-icon','color':'ink'}");
        refused("icon", "{'x':0,'y':0,'w':48,'h':48,'icon':'server','color':'turquoise'}");
        refused("icon", "{'x':0,'y':0,'w':48,'h':48,'icon':'server','color':'yellow-note'}");
        refused("icon", "{'x':0,'y':0,'w':48,'h':48,'color':'ink'}");
        refused("icon", "{'x':0,'y':0,'w':48,'h':48,'icon':7,'color':'ink'}");
        refused("icon", "{'x':0,'y':0,'w':48,'icon':'server','color':'ink'}");
        refused("icon", "{'x':0,'y':0,'w':48,'h':48,'icon':'" + "a".repeat(100) + "','color':'ink'}");
    }

    @Test
    void acceptsATimerAndKeepsItsFields() {
        Incoming timer = check("timer", "{'x':10,'y':20,'w':200,'h':120,'label':'Group A','color':'teal',"
                + "'mode':'countdown','seconds':300,'state':'running','endsAt':5}");

        assertThat(timer.type()).isEqualTo("timer");
        assertThat(timer.data().toString()).isEqualTo("{\"x\":10.0,\"y\":20.0,\"w\":200.0,\"h\":120.0,"
                + "\"label\":\"Group A\",\"color\":\"teal\",\"mode\":\"countdown\",\"seconds\":300}");
        assertThat(check("timer", "{'x':0,'y':0,'w':200,'h':120,'label':'','color':'white','mode':'stopwatch',"
                + "'seconds':10800}").data().get("mode").stringValue()).isEqualTo("stopwatch");
    }

    @Test
    void refusesATimerOutOfItsLimits() {
        refused("timer", "{'x':0,'y':0,'w':200,'h':120,'label':'','color':'teal','mode':'lap','seconds':300}");
        refused("timer", "{'x':0,'y':0,'w':200,'h':120,'label':'','color':'turquoise','mode':'countdown',"
                + "'seconds':300}");
        refused("timer", "{'x':0,'y':0,'w':200,'h':120,'label':'','color':'teal','mode':'countdown','seconds':4}");
        refused("timer", "{'x':0,'y':0,'w':200,'h':120,'label':'','color':'teal','mode':'countdown',"
                + "'seconds':14400}");
        refused("timer", "{'x':0,'y':0,'w':200,'h':120,'label':'','color':'teal','mode':'countdown',"
                + "'seconds':30.5}");
        refused("timer", "{'x':0,'y':0,'w':200,'h':120,'label':'" + "x".repeat(81) + "','color':'teal',"
                + "'mode':'countdown','seconds':300}");
        refused("timer", "{'x':0,'y':0,'w':200,'h':120,'color':'teal','mode':'countdown','seconds':300}");
    }

    @Test
    void knowsTheWholeIconSet() {
        // Deprecated icons and logos stay valid; the picker merely does not offer them.
        assertThat(IconNames.count()).isGreaterThan(7000);
        assertThat(IconNames.contains("lightbulb-outline")).isTrue();
        assertThat(IconNames.contains("github")).isTrue();
    }

    @Test
    void acceptsATopicOfAMindMap() {
        Incoming topic = check("topic", "{'x':10,'y':20,'w':120,'h':32,'text':'Food','side':'left','order':1.5,"
                + "'folded':true,'color':'teal','parent':'5f0c6f3e-8d0e-4c51-9b55-0c4c1f6f2a11','fill':true}");

        assertThat(topic.type()).isEqualTo("topic");
        assertThat(topic.data().toString()).isEqualTo("{\"x\":10.0,\"y\":20.0,\"w\":120.0,\"h\":32.0,"
                + "\"text\":\"Food\",\"side\":\"left\",\"order\":1.5,\"folded\":true,\"color\":\"teal\","
                + "\"parent\":\"5f0c6f3e-8d0e-4c51-9b55-0c4c1f6f2a11\"}");
    }

    @Test
    void aCentreTopicHasNoParentAndNoColourNeeded() {
        Incoming topic = check("topic", "{'x':0,'y':0,'w':80,'h':40,'text':'','side':'right','order':0}");

        assertThat(topic.data().has("parent")).isFalse();
        assertThat(topic.data().has("color")).isFalse();
        assertThat(topic.data().get("folded").booleanValue()).isFalse();
    }

    @Test
    void acceptsTopicsAboveAndBelowTheCentre() {
        for (String side : new String[] {"up", "down"}) {
            Incoming topic = check("topic", "{'x':0,'y':0,'w':80,'h':40,'text':'a','side':'" + side + "','order':0}");

            assertThat(topic.data().get("side").stringValue()).isEqualTo(side);
        }
    }

    @Test
    void aTopicMayCarryAnEmojiOrAnIconAsItsMark() {
        String box = "'x':0,'y':0,'w':80,'h':40,'text':'Cheap','side':'left','order':0";
        Incoming withEmoji = check("topic", "{" + box + ",'emoji':'👍'}");
        assertThat(withEmoji.data().get("emoji").stringValue()).isEqualTo("👍");
        assertThat(withEmoji.data().has("icon")).isFalse();
        Incoming withIcon = check("topic", "{" + box + ",'icon':'lightbulb-outline'}");
        assertThat(withIcon.data().get("icon").stringValue()).isEqualTo("lightbulb-outline");
        assertThat(withIcon.data().has("emoji")).isFalse();
    }

    @Test
    void refusesATopicWithTwoMarksOrAnUnknownOne() {
        String box = "'x':0,'y':0,'w':80,'h':40,'text':'a','side':'left','order':0";
        refused("topic", "{" + box + ",'emoji':'👍','icon':'lightbulb-outline'}");
        refused("topic", "{" + box + ",'emoji':'not an emoji'}");
        refused("topic", "{" + box + ",'icon':'no-such-icon-anywhere'}");
    }

    @Test
    void refusesATopicWithAWrongField() {
        String box = "'x':0,'y':0,'w':80,'h':40,'text':'a'";
        refused("topic", "{" + box + ",'side':'diagonal','order':0}");
        refused("topic", "{" + box + ",'order':0}");
        refused("topic", "{" + box + ",'side':'left'}");
        refused("topic", "{" + box + ",'side':'left','order':'first'}");
        refused("topic", "{" + box + ",'side':'left','order':1e300}");
        refused("topic", "{" + box + ",'side':'left','order':0,'color':'yellow-note'}");
        refused("topic", "{" + box + ",'side':'left','order':0,'parent':'not-an-id'}");
        refused("topic", "{" + box + ",'side':'left','order':0,'folded':'yes'}");
    }

    @Test
    void anEmojiIsAnEmojiOfTheShippedSetAndKeptSquare() {
        Incoming emoji = check("emoji", "{'x':10,'y':20,'w':50,'h':80,'emoji':'👍🏽','color':'red','text':'x'}");

        assertThat(emoji.type()).isEqualTo("emoji");
        assertThat(emoji.data().toString())
            .isEqualTo("{\"x\":10.0,\"y\":20.0,\"w\":50.0,\"h\":50.0,\"emoji\":\"👍🏽\"}");
        assertThat(check("emoji", "{'x':0,'y':0,'w':64,'h':64,'emoji':'🇩🇪'}").data().get("emoji").stringValue())
            .isEqualTo("🇩🇪");
    }

    @Test
    void refusesWhatIsNotOneEmojiOfTheSet() {
        refused("emoji", "{'x':0,'y':0,'w':64,'h':64,'emoji':'ab'}");
        refused("emoji", "{'x':0,'y':0,'w':64,'h':64,'emoji':'🎉🎉'}");
        refused("emoji", "{'x':0,'y':0,'w':64,'h':64,'emoji':'❤'}");
        refused("emoji", "{'x':0,'y':0,'w':64,'h':64,'emoji':''}");
        refused("emoji", "{'x':0,'y':0,'w':64,'h':64,'emoji':7}");
        refused("emoji", "{'x':0,'y':0,'w':64,'h':64}");
        refused("emoji", "{'x':0,'y':0,'w':64,'h':64,'emoji':'" + "🎉".repeat(20) + "'}");
    }

    @Test
    void knowsTheWholeEmojiSet() {
        assertThat(EmojiSet.count()).isGreaterThan(3500);
        assertThat(EmojiSet.contains("❤️")).isTrue();
        assertThat(EmojiSet.contains("👋🏾")).isTrue();
        assertThat(EmojiSet.contains("🏽")).isFalse();
    }

    @Test
    void dropsWhatAnElementOfItsTypeDoesNotHave() {
        Incoming note = check("note",
                "{'x':0,'y':0,'w':10,'h':10,'color':'pink','text':'','html':'<script>','points':[1,2]}");

        assertThat(note.data().has("html")).isFalse();
        assertThat(note.data().has("points")).isFalse();
    }

    @Test
    void restoringIsSaidWithTheElement() {
        ObjectNode element = element("note", "{'x':0,'y':0,'w':10,'h':10,'color':'pink','text':''}");
        element.put("restore", true);

        assertThat(ElementCheck.check(element).restore()).isTrue();
    }

    @Test
    void refusesWhatIsNotAnElement() {
        refused("sticker", "{'x':0,'y':0,'w':10,'h':10}");
        // Missing, wrong and impossible values.
        refused("note", "{'x':0,'y':0,'w':10,'color':'yellow','text':''}");
        refused("note", "{'x':'0','y':0,'w':10,'h':10,'color':'yellow','text':''}");
        refused("note", "{'x':0,'y':0,'w':0,'h':10,'color':'yellow','text':''}");
        refused("note", "{'x':1e300,'y':0,'w':10,'h':10,'color':'yellow','text':''}");
        refused("note", "{'x':0,'y':0,'w':10,'h':10,'color':'ink','text':''}");
        refused("note", "{'x':0,'y':0,'w':10,'h':10,'color':'yellow','text':7}");
        refused("shape", "{'x':0,'y':0,'w':10,'h':10,'shape':'star','color':'blue','fill':true,'text':''}");
        refused("shape", "{'x':0,'y':0,'w':10,'h':10,'shape':'ellipse','color':'blue','fill':'yes','text':''}");
        refused("text", "{'x':0,'y':0,'w':200,'color':'ink','size':'huge','text':''}");
        refused("pen", "{'points':[0,0,5],'color':'red','width':4}");
        refused("pen", "{'points':[],'color':'red','width':4}");
        refused("pen", "{'points':[0,0,5,5],'color':'red','width':400}");
        refused("line", "{'from':{'x':0,'y':0},'color':'ink','width':2,'startHead':false,'endHead':true}");
        refused("line", "{'from':{'x':0,'y':0,'element':'not-an-id'},'to':{'x':5,'y':5},"
                + "'color':'ink','width':2,'startHead':false,'endHead':true}");
    }

    @Test
    void refusesTextAndStrokesThatAreTooLong() {
        String longest = "x".repeat(ElementCheck.MAX_TEXT);
        check("note", "{'x':0,'y':0,'w':10,'h':10,'color':'yellow','text':'" + longest + "'}");
        refused("note", "{'x':0,'y':0,'w':10,'h':10,'color':'yellow','text':'" + longest + "x'}");

        String points = String.join(",", Collections.nCopies(ElementCheck.MAX_POINTS * 2, "1"));
        check("pen", "{'points':[" + points + "],'color':'red','width':4}");
        refused("pen", "{'points':[" + points + ",1,1],'color':'red','width':4}");
    }

    @Test
    void refusesAnElementWithoutAProperIdOrOrder() {
        ObjectNode withoutId = element("note", "{'x':0,'y':0,'w':10,'h':10,'color':'pink','text':''}");
        withoutId.put("id", "42");
        assertThatThrownBy(() -> ElementCheck.check(withoutId)).isInstanceOf(Refused.class);

        ObjectNode withoutOrder = element("note", "{'x':0,'y':0,'w':10,'h':10,'color':'pink','text':''}");
        withoutOrder.remove("z");
        assertThatThrownBy(() -> ElementCheck.check(withoutOrder)).isInstanceOf(Refused.class);
        assertThatThrownBy(() -> ElementCheck.check(JSON.readTree("[1]"))).isInstanceOf(Refused.class);
        assertThatThrownBy(() -> ElementCheck.check(null)).isInstanceOf(Refused.class);
    }

    @Test
    void keepsTheImageAndTheFileNameOfAnImage() {
        Incoming image = check("image", "{'x':1,'y':2,'w':320,'h':240,'image':'" + ID + "','name':'photo.png',"
                + "'color':'red'}");
        assertThat(image.data().get("image").stringValue()).isEqualTo(ID);
        assertThat(image.data().get("name").stringValue()).isEqualTo("photo.png");
        assertThat(image.data().has("color")).isFalse();
        assertThat(ElementCheck.imageOf(image)).hasToString(ID);
        assertThat(ElementCheck.imageOf(check("note", "{'x':0,'y':0,'w':10,'h':10,'color':'pink','text':''}")))
            .isNull();
    }

    @Test
    void refusesAnImageWithoutAProperImageOrName() {
        refused("image", "{'x':1,'y':2,'w':320,'h':240,'name':'photo.png'}");
        refused("image", "{'x':1,'y':2,'w':320,'h':240,'image':'42','name':'photo.png'}");
        refused("image", "{'x':1,'y':2,'w':320,'h':240,'image':'" + ID + "'}");
        refused("image", "{'x':1,'y':2,'w':320,'h':240,'image':'" + ID + "','name':'" + "x".repeat(256) + "'}");
        refused("image", "{'x':1,'y':2,'w':0,'h':240,'image':'" + ID + "','name':'photo.png'}");
    }

    @Test
    void keepsAParkingLotsBoxLabelAndColour() {
        Incoming lot = check("parking", "{'x':1,'y':2,'w':320,'h':200,'label':'Done','color':'green','extra':1}");

        assertThat(lot.data().toString())
            .isEqualTo("{\"x\":1.0,\"y\":2.0,\"w\":320.0,\"h\":200.0,\"label\":\"Done\",\"color\":\"green\"}");
        assertThat(lot.copyOf()).isNull();
    }

    @Test
    void refusesAParkingLotThatIsTooSmallOrHasABadLabelOrColour() {
        refused("parking", "{'x':0,'y':0,'w':159,'h':200,'label':'Done','color':'green'}");
        refused("parking", "{'x':0,'y':0,'w':320,'h':95,'label':'Done','color':'green'}");
        refused("parking", "{'x':0,'y':0,'w':320,'h':200,'label':'" + "x".repeat(81) + "','color':'green'}");
        refused("parking", "{'x':0,'y':0,'w':320,'h':200,'label':'Two\\nlines','color':'green'}");
        refused("parking", "{'x':0,'y':0,'w':320,'h':200,'color':'green'}");
        refused("parking", "{'x':0,'y':0,'w':320,'h':200,'label':'Done','color':'yellowish'}");
    }

    @Test
    void keepsARoomsBoxNameAndColour() {
        Incoming room = check("room", "{'x':1,'y':2,'w':800,'h':600,'label':'Room 1','color':'blue','extra':1}");

        assertThat(room.data().toString())
            .isEqualTo("{\"x\":1.0,\"y\":2.0,\"w\":800.0,\"h\":600.0,\"label\":\"Room 1\",\"color\":\"blue\"}");
    }

    @Test
    void keepsTheFlagOfAnAnonymousArea() {
        Incoming area = check("room", "{'x':1,'y':2,'w':800,'h':600,'label':'','color':'blue','anonymous':true}");

        assertThat(area.data().toString())
            .isEqualTo("{\"x\":1.0,\"y\":2.0,\"w\":800.0,\"h\":600.0,\"label\":\"\",\"color\":\"blue\",\"anonymous\":true}");
        assertThat(check("room", "{'x':1,'y':2,'w':800,'h':600,'label':'','color':'blue','anonymous':'yes'}").data().has("anonymous"))
            .isFalse();
    }

    @Test
    void refusesARoomThatIsTooSmallOrHasABadNameOrColour() {
        refused("room", "{'x':0,'y':0,'w':399,'h':600,'label':'Room','color':'blue'}");
        refused("room", "{'x':0,'y':0,'w':800,'h':299,'label':'Room','color':'blue'}");
        refused("room", "{'x':0,'y':0,'w':800,'h':600,'label':'" + "x".repeat(41) + "','color':'blue'}");
        refused("room", "{'x':0,'y':0,'w':800,'h':600,'label':'Two\\nlines','color':'blue'}");
        refused("room", "{'x':0,'y':0,'w':800,'h':600,'label':'Room','color':'bluish'}");
    }

    @Test
    void keepsAMatrixsAxesQuadrantsAndColours() {
        Incoming matrix = check("matrix", "{'x':1,'y':2,'w':980,'h':736,'color':'blue','xAxis':'Effort','yAxis':'Value',"
                + "'quadrants':[{'title':'Quick wins','color':'green'},{'title':'','extra':1},{'title':'C'},"
                + "{'title':'D','color':null}],'hideCounts':true,'extra':1}");

        assertThat(matrix.data().toString()).isEqualTo("{\"x\":1.0,\"y\":2.0,\"w\":980.0,\"h\":736.0,\"color\":\"blue\","
                + "\"xAxis\":\"Effort\",\"yAxis\":\"Value\",\"quadrants\":[{\"title\":\"Quick wins\",\"color\":\"green\"},"
                + "{\"title\":\"\"},{\"title\":\"C\"},{\"title\":\"D\"}],\"hideCounts\":true}");
        assertThat(check("matrix", "{'x':1,'y':2,'w':980,'h':736,'color':'blue','xAxis':'','yAxis':'',"
                + "'quadrants':[{'title':''},{'title':''},{'title':''},{'title':''}],'hideCounts':false}").data()
            .has("hideCounts")).isFalse();
    }

    @Test
    void refusesAMatrixThatIsTooSmallOrHasBadNamesQuadrantsOrColours() {
        String quadrants = "'quadrants':[{'title':'A'},{'title':'B'},{'title':'C'},{'title':'D'}]";
        String axes = "'xAxis':'X','yAxis':'Y'";
        refused("matrix", "{'x':0,'y':0,'w':399,'h':600,'color':'blue'," + axes + "," + quadrants + "}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':299,'color':'blue'," + axes + "," + quadrants + "}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'bluish'," + axes + "," + quadrants + "}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'blue','xAxis':'" + "x".repeat(81) + "','yAxis':'Y',"
                + quadrants + "}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'blue','xAxis':'X','yAxis':'Two\\nlines',"
                + quadrants + "}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'blue'," + axes + "}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'blue'," + axes
                + ",'quadrants':[{'title':'A'},{'title':'B'},{'title':'C'}]}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'blue'," + axes
                + ",'quadrants':[{'title':'A'},{'title':'B'},{'title':'C'},{'title':'" + "x".repeat(81) + "'}]}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'blue'," + axes
                + ",'quadrants':[{'title':'A','color':'beige'},{'title':'B'},{'title':'C'},{'title':'D'}]}");
        refused("matrix", "{'x':0,'y':0,'w':800,'h':600,'color':'blue'," + axes
                + ",'quadrants':['A',{'title':'B'},{'title':'C'},{'title':'D'}]}");
    }

    @Test
    void keepsAnInboxsBoxLabelAndColour() {
        Incoming inbox = check("inbox", "{'x':1,'y':2,'w':752,'h':568,'label':'Ideas','color':'blue','token':'x'}");

        assertThat(inbox.data().toString())
            .isEqualTo("{\"x\":1.0,\"y\":2.0,\"w\":752.0,\"h\":568.0,\"label\":\"Ideas\",\"color\":\"blue\"}");
    }

    @Test
    void refusesAnInboxThatIsTooSmallOrHasABadLabel() {
        refused("inbox", "{'x':0,'y':0,'w':383,'h':568,'label':'Ideas','color':'blue'}");
        refused("inbox", "{'x':0,'y':0,'w':752,'h':383,'label':'Ideas','color':'blue'}");
        refused("inbox", "{'x':0,'y':0,'w':752,'h':568,'label':'" + "x".repeat(81) + "','color':'blue'}");
        refused("inbox", "{'x':0,'y':0,'w':752,'h':568,'label':'Two\\nlines','color':'blue'}");
        refused("inbox", "{'x':0,'y':0,'w':752,'h':568,'label':'Ideas','color':'beige'}");
    }

    @Test
    void keepsTheNameOfTheGuestOnANote() {
        String box = "'x':0,'y':0,'w':168,'h':168,'color':'pink','text':'Hi'";
        assertThat(check("note", "{" + box + ",'guest':'Lena'}").data().get("guest").stringValue()).isEqualTo("Lena");
        assertThat(check("note", "{" + box + ",'guest':''}").data().has("guest")).isFalse();
        assertThat(check("note", "{" + box + "}").data().has("guest")).isFalse();
        refused("note", "{" + box + ",'guest':'" + "x".repeat(41) + "'}");
        refused("note", "{" + box + ",'guest':7}");
    }

    @Test
    void acceptsAToDoListAndDropsUnknownFields() {
        String entry = UUID.randomUUID().toString();
        Incoming todo = check("todo", "{'x':5,'y':6,'w':240,'h':99,'color':'green','title':'Plan','hideDone':true,"
                + "'extra':1,'entries':[{'id':'" + entry + "','text':'Book room','done':true,'owner':'x'}]}");

        assertThat(todo.data().toString()).isEqualTo("{\"x\":5.0,\"y\":6.0,\"w\":240.0,\"color\":\"green\","
                + "\"title\":\"Plan\",\"hideDone\":true,\"entries\":[{\"id\":\"" + entry
                + "\",\"text\":\"Book room\",\"done\":true}]}");
        assertThat(check("todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[]}").data().get("title").stringValue())
            .isEmpty();
    }

    @Test
    void refusesToDoListsBeyondTheirLimits() {
        String id = UUID.randomUUID().toString();
        refused("todo", "{'x':0,'y':0,'w':240,'color':'ink','entries':[]}");
        refused("todo", "{'x':0,'y':0,'w':240,'color':'yellow'}");
        refused("todo", "{'x':0,'y':0,'w':240,'color':'yellow','title':'" + "x".repeat(201) + "','entries':[]}");
        refused("todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[{'id':'" + id + "','text':'"
                + "x".repeat(1_001) + "','done':false}]}");
        refused("todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[{'id':'" + id + "','text':'a','done':false},"
                + "{'id':'" + id + "','text':'b','done':false}]}");
        refused("todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[{'id':'nope','text':'a','done':false}]}");
        StringBuilder many = new StringBuilder();
        for (int i = 0; i <= ElementCheck.MAX_TODO_ENTRIES; i++) {
            many.append(i == 0 ? "" : ",").append("{'id':'").append(UUID.randomUUID()).append("','text':'','done':false}");
        }
        refused("todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[" + many + "]}");
    }

    @Test
    void videosKeepTheirCheckedParts() {
        String image = UUID.randomUUID().toString();
        Incoming video = check("video", "{'x':0,'y':0,'w':480,'h':270,'provider':'youtube','video':'dQw4w9WgXcQ',"
                + "'start':43,'title':'A song','image':'" + image + "','together':true,'extra':1}");
        assertThat(video.data().toString()).isEqualTo("{\"x\":0.0,\"y\":0.0,\"w\":480.0,\"h\":270.0,"
                + "\"provider\":\"youtube\",\"video\":\"dQw4w9WgXcQ\",\"hash\":null,\"start\":43,"
                + "\"title\":\"A song\",\"image\":\"" + image + "\",\"together\":true}");
        assertThat(ElementCheck.imageOf(video)).hasToString(image);

        Incoming vimeo = check("video", "{'x':0,'y':0,'w':160,'h':90,'provider':'vimeo','video':'76979871',"
                + "'hash':'8272103f6e','start':0,'title':'','image':null,'together':false}");
        assertThat(vimeo.data().get("hash").stringValue()).isEqualTo("8272103f6e");
        assertThat(ElementCheck.imageOf(vimeo)).isNull();
    }

    @Test
    void linkCardsKeepTheirCheckedParts() {
        String image = UUID.randomUUID().toString();
        Incoming link = check("link", "{'x':0,'y':0,'w':320,'h':264,'url':'https://example.com/a?b=1#c',"
                + "'title':'A page','description':'About it','site':'Example','image':'" + image + "',"
                + "'favicon':'data:image/png;base64,iVBORw0KGgo=','extra':1}");
        assertThat(link.data().toString()).isEqualTo("{\"x\":0.0,\"y\":0.0,\"w\":320.0,\"h\":264.0,"
                + "\"url\":\"https://example.com/a?b=1#c\",\"title\":\"A page\",\"description\":\"About it\","
                + "\"site\":\"Example\",\"image\":\"" + image + "\",\"favicon\":\"data:image/png;base64,iVBORw0KGgo=\"}");
        assertThat(ElementCheck.imageOf(link)).hasToString(image);
        Incoming plain = check("link", "{'x':0,'y':0,'w':320,'h':104,'url':'http://example.com',"
                + "'title':'','description':'','site':'example.com','image':null,'favicon':null}");
        assertThat(ElementCheck.imageOf(plain)).isNull();
    }

    @Test
    void refusesLinkCardsWithAddressesThatAreNoWebPages() {
        String rest = "'x':0,'y':0,'w':320,'h':104,'title':'','description':'','site':'','image':null,"
                + "'favicon':null";
        refused("link", "{" + rest + ",'url':'javascript:alert(1)'}");
        refused("link", "{" + rest + ",'url':'data:text/html,hi'}");
        refused("link", "{" + rest + ",'url':'ftp://example.com/'}");
        refused("link", "{" + rest + ",'url':'https://user:secret@example.com/'}");
        refused("link", "{" + rest + ",'url':' https://example.com/'}");
        refused("link", "{" + rest + ",'url':'https://example.com/" + "x".repeat(2000) + "'}");
        String url = "'url':'https://example.com/'";
        refused("link", "{'x':0,'y':0,'w':100,'h':104," + url + ",'title':'','description':'','site':'',"
                + "'image':null,'favicon':null}");
        refused("link", "{'x':0,'y':0,'w':320,'h':104," + url + ",'title':'" + "x".repeat(201) + "',"
                + "'description':'','site':'','image':null,'favicon':null}");
        refused("link", "{'x':0,'y':0,'w':320,'h':104," + url + ",'title':'','description':'','site':'',"
                + "'image':'nope','favicon':null}");
        refused("link", "{'x':0,'y':0,'w':320,'h':104," + url + ",'title':'','description':'','site':'',"
                + "'image':null,'favicon':'https://example.com/favicon.png'}");
        refused("link", "{'x':0,'y':0,'w':320,'h':104," + url + ",'title':'','description':'','site':'',"
                + "'image':null,'favicon':'data:image/svg+xml;base64,PHN2Zz4='}");
    }

    @Test
    void refusesVideosThatAreNotOfYoutubeOrVimeo() {
        String valid = "'x':0,'y':0,'w':480,'h':270,'start':0,'title':'','image':null,'together':false";
        refused("video", "{" + valid + ",'provider':'example.com','video':'dQw4w9WgXcQ'}");
        refused("video", "{" + valid + ",'provider':'youtube','video':'dQw4w9WgX/Q'}");
        refused("video", "{" + valid + ",'provider':'youtube','video':'dQw4w9WgX?Q'}");
        refused("video", "{" + valid + ",'provider':'youtube','video':'dQw4w9WgXcQ','hash':'abcdef'}");
        refused("video", "{" + valid + ",'provider':'vimeo','video':'dQw4w9WgXcQ'}");
        refused("video", "{" + valid + ",'provider':'vimeo','video':'1','hash':'../../x'}");
        String box = "'x':0,'y':0,'w':480,'h':270,'provider':'youtube','video':'dQw4w9WgXcQ','image':null,"
                + "'together':false";
        refused("video", "{" + box + ",'start':-1,'title':''}");
        refused("video", "{" + box + ",'start':86401,'title':''}");
        refused("video", "{" + box + ",'start':1.5,'title':''}");
        refused("video", "{" + box + ",'start':0,'title':'" + "x".repeat(201) + "'}");
        refused("video", "{'x':0,'y':0,'w':100,'h':90,'provider':'youtube','video':'dQw4w9WgXcQ','image':null,"
                + "'together':false,'start':0,'title':''}");
        refused("video", "{'x':0,'y':0,'w':480,'h':270,'provider':'youtube','video':'dQw4w9WgXcQ','image':'nope',"
                + "'together':false,'start':0,'title':''}");
    }

    @Test
    void keepsALockOnEveryTypeAndOnlyWhenItIsTrue() {
        String[][] elements = {
            {"note", "{'x':0,'y':0,'w':160,'h':160,'color':'yellow','text':''"},
            {"shape", "{'x':0,'y':0,'w':10,'h':10,'shape':'rectangle','color':'blue','fill':true,'text':''"},
            {"text", "{'x':0,'y':0,'w':200,'color':'ink','size':'m','text':''"},
            {"pen", "{'points':[0,0,5,5],'color':'red','width':4"},
            {"line", "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},'color':'ink','width':2,'startHead':false,'endHead':true"},
            {"todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[]"},
        };
        for (String[] element : elements) {
            assertThat(check(element[0], element[1] + ",'locked':true}").data().get("locked").booleanValue())
                .as(element[0]).isTrue();
            assertThat(check(element[0], element[1] + "}").data().has("locked")).as(element[0]).isFalse();
            for (String other : new String[] { "false", "'yes'", "1", "null" }) {
                assertThat(check(element[0], element[1] + ",'locked':" + other + "}").data().has("locked"))
                    .as(element[0] + " " + other).isFalse();
            }
        }
    }

    @Test
    void keepsAGroupOnEveryTypeAndOnlyWhenItIsAnId() {
        String group = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";
        String[][] elements = {
            {"note", "{'x':0,'y':0,'w':160,'h':160,'color':'yellow','text':''"},
            {"pen", "{'points':[0,0,5,5],'color':'red','width':4"},
            {"line", "{'from':{'x':0,'y':0},'to':{'x':5,'y':5},'color':'ink','width':2,'startHead':false,'endHead':true"},
            {"todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[]"},
        };
        for (String[] element : elements) {
            assertThat(check(element[0], element[1] + ",'group':'" + group + "'}").data().get("group").stringValue())
                .as(element[0]).isEqualTo(group);
            assertThat(check(element[0], element[1] + "}").data().has("group")).as(element[0]).isFalse();
            for (String other : new String[] { "'nope'", "1", "true", "null" }) {
                assertThat(check(element[0], element[1] + ",'group':" + other + "}").data().has("group"))
                    .as(element[0] + " " + other).isFalse();
            }
        }
    }

    @Test
    void keepsTheStackFlagOnGroupedNotesOnly() {
        String group = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";
        String note = "{'x':0,'y':0,'w':160,'h':160,'color':'yellow','text':''";
        assertThat(check("note", note + ",'group':'" + group + "','stacked':true}").data().get("stacked").booleanValue())
            .isTrue();
        assertThat(check("note", note + ",'stacked':true}").data().has("stacked")).isFalse();
        assertThat(check("note", note + ",'group':'" + group + "','stacked':false}").data().has("stacked")).isFalse();
        assertThat(check("note", note + ",'group':'" + group + "','stacked':'yes'}").data().has("stacked")).isFalse();
        assertThat(check("shape",
                "{'x':0,'y':0,'w':10,'h':10,'shape':'diamond','color':'blue','fill':true,'text':'','group':'" + group
                        + "','stacked':true}")
            .data()
            .has("stacked")).isFalse();
    }

    @Test
    void keepsADotPoolWithItsColoursAndWhetherItIsNamed() {
        ObjectNode data = check("dotpool",
                "{'x':10,'y':20,'w':144,'h':144,'colors':['blue','pink'],'named':true,'text':'hi','locked':true}")
            .data();
        assertThat(data.get("colors").size()).isEqualTo(2);
        assertThat(data.get("colors").get(1).stringValue()).isEqualTo("pink");
        assertThat(data.get("named").booleanValue()).isTrue();
        assertThat(data.get("locked").booleanValue()).isTrue();
        assertThat(data.has("text")).isFalse();
        assertThat(check("dotpool", "{'x':0,'y':0,'w':144,'h':144,'colors':['red'],'named':false}").data()
            .has("named")).isFalse();
        refused("dotpool", "{'x':0,'y':0,'w':144,'h':144,'colors':[]}");
        refused("dotpool", "{'x':0,'y':0,'w':144,'h':144}");
        refused("dotpool", "{'x':0,'y':0,'w':144,'h':144,'colors':['blue','blue']}");
        refused("dotpool", "{'x':0,'y':0,'w':144,'h':144,'colors':['beige']}");
        refused("dotpool",
                "{'x':0,'y':0,'w':144,'h':144,'colors':['red','orange','yellow','green','blue','purple','pink']}");
    }

    @Test
    void keepsAMoodMeterWithItsSliders() {
        String key = "0123456789abcdef0123456789abcdef";
        ObjectNode data = check("mood", "{'x':10,'y':20,'w':360,'h':120,'named':true,'text':'hi','votes':[{'key':'"
                + key + "','value':42,'name':'Ada','extra':1}]}")
            .data();
        assertThat(data.get("named").booleanValue()).isTrue();
        assertThat(data.has("text")).isFalse();
        assertThat(data.get("votes").get(0).get("value").intValue()).isEqualTo(42);
        assertThat(data.get("votes").get(0).get("name").stringValue()).isEqualTo("Ada");
        assertThat(data.get("votes").get(0).has("extra")).isFalse();
        // Without sliders, a meter has none.
        assertThat(check("mood", "{'x':0,'y':0,'w':360,'h':120}").data().get("votes").isEmpty()).isTrue();
        refused("mood", "{'x':0,'y':0,'w':360,'h':120,'votes':[{'key':'" + key + "','value':140}]}");
        refused("mood", "{'x':0,'y':0,'w':360,'h':120,'votes':[{'key':'" + key + "','value':4.5}]}");
        refused("mood", "{'x':0,'y':0,'w':360,'h':120,'votes':[{'key':'nothex','value':4}]}");
        refused("mood", "{'x':0,'y':0,'w':360,'h':120,'votes':[{'key':'" + key + "','value':1},{'key':'" + key
                + "','value':2}]}");
        refused("mood", "{'x':0,'y':0,'w':360,'h':120,'votes':{}}");
    }

    @Test
    void keepsARankingAndDropsOrderIdsThatAreNoEntry() {
        String key = "0123456789abcdef0123456789abcdef";
        String a = "11111111-1111-1111-1111-111111111111";
        String b = "22222222-2222-2222-2222-222222222222";
        String gone = "33333333-3333-3333-3333-333333333333";
        ObjectNode data = check("ranking", "{'x':10,'y':20,'w':280,'color':'blue','title':'Prio','top':3,'own':true,"
                + "'named':false,'frozen':true,'entries':[{'id':'" + a + "','text':'A','color':'yellow'},{'id':'" + b
                + "','text':'B','extra':1}],'ranks':[{'key':'" + key + "','order':['" + b + "','" + gone + "','" + a
                + "'],'name':'Ada'}]}")
            .data();
        assertThat(data.get("own").booleanValue()).isTrue();
        assertThat(data.has("named")).isFalse();
        assertThat(data.get("frozen").booleanValue()).isTrue();
        assertThat(data.get("entries").get(0).get("color").stringValue()).isEqualTo("yellow");
        assertThat(data.get("entries").get(1).has("extra")).isFalse();
        assertThat(data.get("ranks").get(0).get("order").toString()).isEqualTo("[\"" + b + "\",\"" + a + "\"]");
        assertThat(data.get("ranks").get(0).get("name").stringValue()).isEqualTo("Ada");
        assertThat(ElementCheck.anonymousRanking("ranking", data)).isTrue();
        String plain = "'x':0,'y':0,'w':280,'color':'blue','title':'','entries':[]";
        assertThat(check("ranking", "{" + plain + ",'top':0}").data().get("ranks").isEmpty()).isTrue();
        refused("ranking", "{" + plain + ",'top':11}");
        refused("ranking", "{" + plain + "}");
        refused("ranking", "{'x':0,'y':0,'w':280,'color':'blue','title':'','top':3,'entries':[{'id':'" + a
                + "','text':'" + "x".repeat(201) + "'}]}");
        refused("ranking", "{'x':0,'y':0,'w':280,'color':'blue','title':'','top':3,'entries':[{'id':'" + a
                + "','text':'A'},{'id':'" + a + "','text':'B'}]}");
        refused("ranking", "{" + plain + ",'top':3,'ranks':[{'key':'nothex','order':[]}]}");
        refused("ranking", "{" + plain + ",'top':3,'ranks':[{'key':'" + key + "','order':['" + a + "','" + a
                + "']}]}");
    }

    @Test
    void keepsAPollWithItsAnswersAndVotes() {
        String key = "0123456789abcdef0123456789abcdef";
        String options = "'options':[{'id':'yes','text':'Yes'},{'id':'no','text':'No','extra':1}]";
        ObjectNode data = check("poll", "{'x':10,'y':20,'w':320,'h':200,'question':'Go?'," + options
                + ",'named':true,'hidden':true,'closed':false,'multi':true,'votes':[{'key':'" + key
                + "','choices':['no','gone','no','yes'],'name':'Ada'},{'key':'" + "1".repeat(32)
                + "','choices':['gone']}]}")
            .data();
        assertThat(data.get("question").stringValue()).isEqualTo("Go?");
        assertThat(data.get("options").get(1).has("extra")).isFalse();
        assertThat(data.get("named").booleanValue()).isTrue();
        assertThat(data.get("hidden").booleanValue()).isTrue();
        assertThat(data.has("closed")).isFalse();
        // Choices of answers that are gone are dropped, each choice is kept once, and a vote without any is dropped.
        assertThat(data.get("votes").size()).isEqualTo(1);
        assertThat(data.get("votes").get(0).get("choices").toString()).isEqualTo("[\"no\",\"yes\"]");
        assertThat(data.get("votes").get(0).get("name").stringValue()).isEqualTo("Ada");
        // A poll for one answer keeps the first choice.
        ObjectNode single = check("poll", "{'x':0,'y':0,'w':320,'h':200,'question':'Go?'," + options
                + ",'votes':[{'key':'" + key + "','choices':['no','yes']}]}")
            .data();
        assertThat(single.get("votes").get(0).get("choices").toString()).isEqualTo("[\"no\"]");
        assertThat(check("poll", "{'x':0,'y':0,'w':320,'h':200,'question':''," + options + "}").data()
            .get("votes").isEmpty()).isTrue();
        refused("poll", "{'x':0,'y':0,'w':320,'h':200,'question':'Go?','options':[{'id':'yes','text':'Yes'}]}");
        refused("poll", "{'x':0,'y':0,'w':320,'h':200,'question':'Go?','options':[{'id':'a','text':'A'},"
                + "{'id':'a','text':'B'}]}");
        refused("poll", "{'x':0,'y':0,'w':320,'h':200,'question':'Go?','options':[{'id':'a b','text':'A'},"
                + "{'id':'b','text':'B'}]}");
        refused("poll", "{'x':0,'y':0,'w':320,'h':200,'question':'" + "q".repeat(201) + "'," + options + "}");
        refused("poll", "{'x':0,'y':0,'w':320,'h':200,'question':'Go?','options':[{'id':'a','text':'"
                + "a".repeat(101) + "'},{'id':'b','text':'B'}]}");
        refused("poll", "{'x':0,'y':0,'w':320,'h':200," + options + "}");
        refused("poll", "{'x':0,'y':0,'w':320,'h':200,'question':'Go?'," + options + ",'votes':[{'key':'nothex',"
                + "'choices':['yes']}]}");
    }

    @Test
    void keepsAWheelWithItsEntriesAndItsLastSpin() {
        ObjectNode data = check("wheel", "{'x':10,'y':20,'w':360,'h':410,'once':true,'text':'hi','entries':["
                + "{'id':'a','text':' Ada ','extra':1},{'id':'b','text':'Bob'}],'out':['a'],"
                + "'spin':{'winner':'a','at':1700000000000,'turns':5,'offset':0.4,'extra':1}}")
            .data();
        assertThat(data.has("text")).isFalse();
        assertThat(data.get("once").booleanValue()).isTrue();
        assertThat(data.get("entries").get(0).get("text").stringValue()).isEqualTo("Ada");
        assertThat(data.get("entries").get(0).has("extra")).isFalse();
        assertThat(data.get("out").get(0).stringValue()).isEqualTo("a");
        assertThat(data.get("spin").get("at").longValue()).isEqualTo(1700000000000L);
        assertThat(data.get("spin").has("extra")).isFalse();
        assertThat(check("wheel", "{'x':0,'y':0,'w':360,'h':410}").data().get("entries").isEmpty()).isTrue();
        String many = "{'id':'x','text':'X'},".repeat(101);
        refused("wheel", "{'x':0,'y':0,'w':360,'h':410,'entries':[" + many.substring(0, many.length() - 1) + "]}");
        refused("wheel", "{'x':0,'y':0,'w':360,'h':410,'entries':[{'id':'a','text':'" + "x".repeat(81) + "'}]}");
        refused("wheel", "{'x':0,'y':0,'w':360,'h':410,'entries':[{'id':'a','text':'A'},{'id':'a','text':'B'}]}");
        refused("wheel", "{'x':0,'y':0,'w':360,'h':410,'entries':[{'id':'a b','text':'A'}]}");
        refused("wheel", "{'x':0,'y':0,'w':360,'h':410,'entries':[{'id':'a','text':'two\\nlines'}]}");
        refused("wheel", "{'x':0,'y':0,'w':360,'h':410,'spin':{'winner':'a','at':1,'turns':9,'offset':0.4}}");
        refused("wheel", "{'x':0,'y':0,'w':360,'h':410,'spin':{'winner':'a','at':1,'turns':5,'offset':0.95}}");
    }

    @Test
    void keepsAVotingDotRoundWithAnOptionalName() {
        ObjectNode named = check("dot", "{'x':10,'y':20,'w':36,'h':50,'color':'green','name':'Ada Lovelace'}").data();
        assertThat(named.get("h").doubleValue()).isEqualTo(36);
        assertThat(named.get("name").stringValue()).isEqualTo("Ada Lovelace");
        ObjectNode anonymous = check("dot", "{'x':10,'y':20,'w':36,'h':36,'color':'green','name':'  '}").data();
        assertThat(anonymous.has("name")).isFalse();
        refused("dot", "{'x':0,'y':0,'w':36,'h':36,'color':'teal2'}");
        refused("dot", "{'x':0,'y':0,'w':36,'h':36,'color':'red','name':'" + "a".repeat(81) + "'}");
        refused("dot", "{'x':0,'y':0,'w':36,'h':36,'color':'red','name':'two\\nlines'}");
    }

    @Test
    void keepsANotePadInANoteColourWithoutText() {
        String group = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";
        ObjectNode data = check("pad",
                "{'x':10,'y':20,'w':144,'h':144,'color':'green','text':'hi','locked':true,'group':'" + group
                        + "','rotation':30,'stacked':true}")
            .data();
        assertThat(data.get("color").stringValue()).isEqualTo("green");
        assertThat(data.get("w").doubleValue()).isEqualTo(144);
        assertThat(data.get("locked").booleanValue()).isTrue();
        assertThat(data.get("group").stringValue()).isEqualTo(group);
        assertThat(data.has("text")).isFalse();
        assertThat(data.has("rotation")).isFalse();
        assertThat(data.has("stacked")).isFalse();
        refused("pad", "{'x':0,'y':0,'w':144,'h':144,'color':'teal'}");
        refused("pad", "{'x':0,'y':0,'w':144,'color':'yellow'}");
    }

    @Test
    void keepsATableWithItsColumnsAndRows() {
        String column = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";
        String row = "7f1c2a3e-1b2c-4d5e-8f90-123456789abc";
        ObjectNode data = check("table", "{'x':0,'y':0,'w':400,'h':300,'columns':[{'id':'" + column
                + "','name':'To do','extra':1}],'rows':[{'id':'" + row + "','name':''}],'rotation':30,'color':'green'}")
            .data();
        assertThat(data.get("columns").get(0).get("id").stringValue()).isEqualTo(column);
        assertThat(data.get("columns").get(0).get("name").stringValue()).isEqualTo("To do");
        assertThat(data.get("columns").get(0).has("extra")).isFalse();
        assertThat(data.get("rows").get(0).get("name").stringValue()).isEmpty();
        assertThat(data.get("color").stringValue()).isEqualTo("green");
        assertThat(data.has("rotation")).isFalse();
        assertThat(check("table", "{'x':0,'y':0,'w':400,'h':300,'columns':[{'id':'" + column
                + "','name':'A'}],'rows':[],'color':'white'}")
            .data()
            .get("rows")
            .size()).isZero();
    }

    @Test
    void refusesTablesOutOfShape() {
        String box = "'x':0,'y':0,'w':400,'h':300,'color':'blue'";
        refused("table", "{" + box + ",'columns':[],'rows':[]}");
        refused("table", "{" + box + ",'columns':" + parts(21) + ",'rows':[]}");
        refused("table", "{" + box + ",'columns':" + parts(1) + ",'rows':" + parts(51) + "}");
        refused("table", "{" + box + ",'columns':[{'id':'nope','name':'A'}],'rows':[]}");
        refused("table", "{" + box + ",'columns':[{'id':'" + UUID.randomUUID() + "','name':'"
                + "x".repeat(81) + "'}],'rows':[]}");
        refused("table", "{" + box + ",'columns':[{'id':'" + UUID.randomUUID() + "','name':'a\\nb'}],'rows':[]}");
        String same = UUID.randomUUID().toString();
        refused("table", "{" + box + ",'columns':[{'id':'" + same + "','name':'A'},{'id':'" + same
                + "','name':'B'}],'rows':[]}");
        refused("table", "{" + box + ",'columns':" + parts(1) + "}");
        refused("table", "{'x':0,'y':0,'w':400,'h':300,'columns':" + parts(1) + ",'rows':[]}");
        refused("table", "{'x':0,'y':0,'w':400,'h':300,'color':'mauve','columns':" + parts(1) + ",'rows':[]}");
        // 20 columns and 50 rows are fine.
        assertThat(check("table", "{" + box + ",'columns':" + parts(20) + ",'rows':" + parts(50) + "}").data()
            .get("rows")
            .size()).isEqualTo(50);
    }

    @Test
    void keepsTheCellOfANoteOnlyWhenItIsWellFormed() {
        String note = "{'x':0,'y':0,'w':160,'h':160,'color':'yellow','text':''";
        String table = UUID.randomUUID().toString();
        String column = UUID.randomUUID().toString();
        String row = UUID.randomUUID().toString();
        ObjectNode cell = (ObjectNode) check("note", note + ",'cell':{'table':'" + table + "','column':'" + column
                + "','row':'" + row + "','order':2,'extra':true}}")
            .data()
            .get("cell");
        assertThat(cell.get("table").stringValue()).isEqualTo(table);
        assertThat(cell.get("column").stringValue()).isEqualTo(column);
        assertThat(cell.get("row").stringValue()).isEqualTo(row);
        assertThat(cell.get("order").doubleValue()).isEqualTo(2);
        assertThat(cell.has("extra")).isFalse();
        assertThat(check("note", note + ",'cell':{'table':'" + table + "','column':'" + column + "','order':0}}")
            .data()
            .get("cell")
            .has("row")).isFalse();
        assertThat(check("note", note + ",'cell':{'table':'x','column':'" + column + "','order':0}}").data()
            .has("cell")).isFalse();
        assertThat(check("note", note + ",'cell':{'table':'" + table + "','column':'" + column + "','row':'x',"
                + "'order':0}}")
            .data()
            .has("cell")).isFalse();
        assertThat(check("note", note + ",'cell':{'table':'" + table + "','column':'" + column + "'}}").data()
            .has("cell")).isFalse();
    }

    private static final String TIMELINE = "'x':0,'y':0,'w':400,'h':300,'color':'blue','scale':'month'";

    private static String milestones(int count) {
        StringBuilder list = new StringBuilder("[");
        for (int index = 0; index < count; index++) {
            list.append(index == 0 ? "" : ",")
                .append("{'id':'")
                .append(UUID.randomUUID())
                .append("','title':'M")
                .append(index)
                .append("','date':'2027-01-15'}");
        }
        return list.append("]").toString();
    }

    @Test
    void keepsATimelineWithItsMilestonesAndPhases() {
        String milestone = UUID.randomUUID().toString();
        String phase = UUID.randomUUID().toString();
        ObjectNode data = check("timeline", "{" + TIMELINE + ",'start':'2026-12-01','end':'2027-05-31','rotation':30,"
                + "'milestones':[{'id':'" + milestone + "','title':'Beta','date':'2027-02-10','extra':1}],"
                + "'phases':[{'id':'" + phase + "','title':'Build','from':'2027-01-01','to':'2027-03-31','lane':2}]}")
            .data();
        assertThat(data.get("start").stringValue()).isEqualTo("2026-12-01");
        assertThat(data.get("end").stringValue()).isEqualTo("2027-05-31");
        assertThat(data.get("scale").stringValue()).isEqualTo("month");
        assertThat(data.get("milestones").get(0).get("title").stringValue()).isEqualTo("Beta");
        assertThat(data.get("milestones").get(0).has("extra")).isFalse();
        assertThat(data.get("phases").get(0).get("lane").intValue()).isEqualTo(2);
        assertThat(data.get("phases").get(0).get("to").stringValue()).isEqualTo("2027-03-31");
        assertThat(data.has("rotation")).isFalse();
        // One day and ten years are fine.
        check("timeline", "{" + TIMELINE + ",'start':'2027-01-01','end':'2027-01-01','milestones':[],'phases':[]}");
        check("timeline", "{" + TIMELINE + ",'start':'2027-01-01','end':'2037-01-07','milestones':"
                + milestones(100) + ",'phases':[]}");
    }

    @Test
    void refusesTimelinesOutOfShape() {
        String range = ",'start':'2027-01-01','end':'2027-06-30'";
        String phase = "{'id':'" + UUID.randomUUID() + "','title':'P','from':'2027-02-01','to':'2027-03-01','lane':0}";
        refused("timeline", "{" + TIMELINE + ",'start':'2027-01-01','end':'2026-12-31','milestones':[],'phases':[]}");
        refused("timeline", "{" + TIMELINE + ",'start':'2027-01-01','end':'2037-01-08','milestones':[],'phases':[]}");
        refused("timeline", "{" + TIMELINE + ",'start':'2027-02-30','end':'2027-03-01','milestones':[],'phases':[]}");
        refused("timeline", "{" + TIMELINE + ",'start':'1.1.2027','end':'2027-03-01','milestones':[],'phases':[]}");
        refused("timeline", "{" + TIMELINE.replace("month", "year") + range + ",'milestones':[],'phases':[]}");
        refused("timeline", "{" + TIMELINE + range + ",'milestones':" + milestones(101) + ",'phases':[]}");
        refused("timeline", "{" + TIMELINE + range + ",'milestones':[{'id':'x','title':'M','date':'2027-01-02'}],"
                + "'phases':[]}");
        refused("timeline", "{" + TIMELINE + range + ",'milestones':[{'id':'" + UUID.randomUUID() + "','title':'"
                + "x".repeat(81) + "','date':'2027-01-02'}],'phases':[]}");
        refused("timeline", "{" + TIMELINE + range + ",'milestones':[],'phases':[" + phase.replace("'lane':0",
                "'lane':8") + "]}");
        refused("timeline", "{" + TIMELINE + range + ",'milestones':[],'phases':[" + phase.replace("2027-03-01",
                "2027-01-01") + "]}");
        refused("timeline", "{" + TIMELINE + range + ",'milestones':[]}");
    }

    @Test
    void keepsTheDateOfANoteOnlyWhenItIsWellFormed() {
        String note = "{'x':0,'y':0,'w':160,'h':160,'color':'yellow','text':''";
        String timeline = UUID.randomUUID().toString();
        ObjectNode dated = (ObjectNode) check("note", note + ",'dated':{'timeline':'" + timeline
                + "','date':'2027-03-10','extra':1}}")
            .data()
            .get("dated");
        assertThat(dated.get("timeline").stringValue()).isEqualTo(timeline);
        assertThat(dated.get("date").stringValue()).isEqualTo("2027-03-10");
        assertThat(dated.has("extra")).isFalse();
        assertThat(check("note", note + ",'dated':{'timeline':'x','date':'2027-03-10'}}").data().has("dated"))
            .isFalse();
        assertThat(check("note", note + ",'dated':{'timeline':'" + timeline + "','date':'2027-13-10'}}").data()
            .has("dated")).isFalse();
        // A note in a table is not on a timeline too.
        assertThat(check("note", note + ",'cell':{'table':'" + UUID.randomUUID() + "','column':'"
                + UUID.randomUUID() + "','order':0},'dated':{'timeline':'" + timeline + "','date':'2027-03-10'}}")
            .data()
            .has("dated")).isFalse();
    }

    private static String parts(int count) {
        StringBuilder parts = new StringBuilder("[");
        for (int index = 0; index < count; index++) {
            parts.append(index == 0 ? "" : ",")
                .append("{'id':'")
                .append(UUID.randomUUID())
                .append("','name':'P")
                .append(index)
                .append("'}");
        }
        return parts.append("]").toString();
    }

    @Test
    void keepsTheAngleOfRotatableTypesWithinOneTurn() {
        String note = "{'x':0,'y':0,'w':160,'h':160,'color':'yellow','text':''";
        assertThat(check("note", note + ",'rotation':30}").data().get("rotation").doubleValue()).isEqualTo(30);
        assertThat(check("note", note + ",'rotation':370}").data().get("rotation").doubleValue()).isEqualTo(10);
        assertThat(check("note", note + ",'rotation':-90}").data().get("rotation").doubleValue()).isEqualTo(270);
        assertThat(check("note", note + ",'rotation':12.5}").data().get("rotation").doubleValue()).isEqualTo(12.5);
        for (String other : new String[] { "0", "360", "'30'", "null", "true" }) {
            assertThat(check("note", note + ",'rotation':" + other + "}").data().has("rotation")).as(other)
                .isFalse();
        }
        assertThat(check("icon", "{'x':0,'y':0,'w':48,'h':48,'icon':'server','color':'blue','rotation':45}").data()
            .get("rotation")
            .doubleValue()).isEqualTo(45);
        assertThat(check("todo", "{'x':0,'y':0,'w':240,'color':'yellow','entries':[],'rotation':45}").data()
            .has("rotation")).isFalse();
        assertThat(check("pen", "{'points':[0,0,5,5],'color':'red','width':4,'rotation':45}").data().has("rotation"))
            .isFalse();
    }

    private static Incoming check(String type, String data) {
        return ElementCheck.check(element(type, data));
    }

    private static void refused(String type, String data) {
        assertThatThrownBy(() -> check(type, data)).isInstanceOf(Refused.class)
            .extracting((refused) -> ((Refused) refused).code())
            .isEqualTo("invalid_element");
    }

    private static ObjectNode element(String type, String data) {
        ObjectNode element = JSON.createObjectNode().put("id", ID).put("type", type).put("z", 3);
        element.set("data", JSON.readTree(data.replace('\'', '"')));
        return element;
    }
}
