package app.boardcraft.whiteboard;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import tools.jackson.databind.JsonNode;

/**
 * The layout of timelines (#389), for changes that come without a browser: the
 * size of a timeline and the places of the sticky notes at its dates, as
 * {@code timelineLayout} in {@code frontend/src/whiteboard/timelineLayout.ts}
 * gives them. Both read the cases in {@code src/test/resources/layout-cases/timeline}.
 */
public final class TimelineLayout {

    /** How wide one day is in each scale. */
    public static final Map<String, Double> DAY_WIDTH = Map.of("day", 48.0, "week", 16.0, "month", 5.0, "quarter",
            2.0);

    /** The longest span in days each scale shows, so that a timeline stays below 12,000 wide. */
    public static final Map<String, Integer> MAX_SPAN = Map.of("day", 92, "week", 732, "month", 1830, "quarter", 3660);

    /** The scales from the finest. */
    public static final List<String> SCALES = List.of("day", "week", "month", "quarter");

    public static final int LANES = 8;

    static final double SIDE = 32;

    static final double TOP = 16;

    static final double LABEL_ROW = 30;

    static final double STEM = 14;

    static final double AXIS_BAND = 60;

    static final double LANE_HEIGHT = 36;

    static final double GAP = 16;

    static final double MIN_WIDTH = 320;

    static final double LABEL_MAX_WIDTH = 200;

    static final double LABEL_SIZE = 13;

    /** The size of a note the band of notes is made for. */
    static final double NOTE = 144;

    private TimelineLayout() {
    }

    /** A note at a date. */
    public record Note(UUID id, double w, double h, String date) {
    }

    /** The size of the timeline and the corner of each note. */
    public record Layout(double w, double h, Map<UUID, double[]> notes) {
    }

    /** The day a {@code YYYY-MM-DD} date is, counted from 1 January 1970; null for anything else. */
    public static Long dayOf(String date) {
        if (date == null || !date.matches("\\d{4}-\\d{2}-\\d{2}")) {
            return null;
        }
        try {
            return LocalDate.parse(date).toEpochDay();
        }
        catch (java.time.format.DateTimeParseException ex) {
            return null;
        }
    }

    /** How wide a milestone label is, estimated from its title as the app does. */
    static double labelWidth(String title) {
        return Math.min(LABEL_MAX_WIDTH, Math.max(48, Math.ceil(title.length() * LABEL_SIZE * 0.56) + 20));
    }

    /**
     * Where everything lies for the timeline's data (x, y, start, end, scale,
     * milestones, phases) and the notes at its dates.
     */
    public static Layout layout(JsonNode timeline, List<Note> notes) {
        double x = timeline.path("x").asDouble();
        double y = timeline.path("y").asDouble();
        long first = dayOf(timeline.path("start").asString(""));
        long last = Math.max(first, dayOf(timeline.path("end").asString("")));
        double dayWidth = DAY_WIDTH.getOrDefault(timeline.path("scale").asString(""), DAY_WIDTH.get("month"));
        double axisWidth = (last - first + 1) * dayWidth;
        double w = Math.max(MIN_WIDTH, axisWidth + 2 * SIDE);
        double axisLeft = x + Math.round((w - axisWidth) / 2);

        // Milestones in the range, in rows where their labels would overlap.
        record Shown(String id, long day, String title) {
        }
        List<Shown> shown = new ArrayList<>();
        for (JsonNode milestone : timeline.path("milestones")) {
            Long day = dayOf(milestone.path("date").asString(""));
            if (day != null && day >= first && day <= last) {
                shown.add(new Shown(milestone.path("id").asString(""), day, milestone.path("title").asString("")));
            }
        }
        shown.sort(Comparator.comparingLong(Shown::day).thenComparing(Shown::id));
        List<Double> rowEnds = new ArrayList<>();
        for (Shown milestone : shown) {
            double mx = xOfDay(axisLeft, first, last, dayWidth, milestone.day());
            double lw = labelWidth(milestone.title());
            double lx = Math.min(Math.max(mx - lw / 2, x + 4), x + w - 4 - lw);
            int row = -1;
            for (int i = 0; i < rowEnds.size(); i++) {
                if (rowEnds.get(i) + 8 <= lx) {
                    row = i;
                    break;
                }
            }
            if (row == -1) {
                rowEnds.add(lx + lw);
            }
            else {
                rowEnds.set(row, lx + lw);
            }
        }
        int rows = Math.max(1, rowEnds.size());
        double axisY = y + TOP + rows * LABEL_ROW + STEM;

        // Phases in the range take lanes below the axis.
        int lanes = 0;
        for (JsonNode phase : timeline.path("phases")) {
            Long from = dayOf(phase.path("from").asString(""));
            Long to = dayOf(phase.path("to").asString(""));
            if (from == null || to == null || Math.min(to, last) < Math.max(from, first)) {
                continue;
            }
            int lane = Math.min(LANES - 1, Math.max(0, phase.path("lane").asInt(0)));
            lanes = Math.max(lanes, lane + 1);
        }
        double bandTop = axisY + AXIS_BAND + lanes * LANE_HEIGHT;

        // Notes at their dates, dropped from the top of the band onto those below.
        record Dated(Note note, long day) {
        }
        List<Dated> sorted = new ArrayList<>();
        for (Note note : notes) {
            Long day = dayOf(note.date());
            if (day != null) {
                sorted.add(new Dated(note, day));
            }
        }
        sorted.sort(Comparator.comparingLong(Dated::day).thenComparing((dated) -> dated.note().id().toString()));
        Map<UUID, double[]> places = new LinkedHashMap<>();
        double bottom = bandTop + NOTE + 2 * GAP;
        for (Dated dated : sorted) {
            double nw = dated.note().w();
            double nh = dated.note().h();
            double middle = xOfDay(axisLeft, first, last, dayWidth, dated.day());
            double nx = Math.round(Math.min(Math.max(middle - nw / 2, x + GAP / 2),
                    Math.max(x + GAP / 2, x + w - GAP / 2 - nw)));
            double ny = bandTop + GAP;
            for (Map.Entry<UUID, double[]> entry : places.entrySet()) {
                double[] other = entry.getValue();
                if (other[0] < nx + nw + 4 && nx < other[0] + other[2] + 4) {
                    ny = Math.max(ny, other[1] + other[3] + GAP / 2);
                }
            }
            places.put(dated.note().id(), new double[] { nx, ny, nw, nh });
            bottom = Math.max(bottom, ny + nh + GAP);
        }
        Map<UUID, double[]> corners = new LinkedHashMap<>();
        places.forEach((id, box) -> corners.put(id, new double[] { box[0], box[1] }));
        return new Layout(w, bottom - y, corners);
    }

    /** The middle of a day on the axis; days outside the range sit at its ends. */
    private static double xOfDay(double axisLeft, long first, long last, double dayWidth, long day) {
        long kept = Math.min(last, Math.max(first, day));
        return axisLeft + (kept - first + 0.5) * dayWidth;
    }
}
