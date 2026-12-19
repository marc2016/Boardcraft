package app.boardcraft.whiteboard;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * The layout of tables, for changes that come without a browser: the same
 * places as {@code tableLayout} in {@code frontend/src/whiteboard/tableLayout.ts}.
 * Both read the cases in {@code src/test/resources/layout-cases/table}.
 */
public final class TableCells {

    /** The room between notes, and between notes and the edges of their cell. */
    static final double GAP = 16;

    /** The strip at the top with the names of the columns. */
    static final double HEADER = 48;

    /** The strip at the left with the names of the rows, when the table has rows. */
    static final double ROW_NAME_WIDTH = 128;

    /** The size of a note the widths of columns are made for. */
    static final double NOTE = 144;

    /** A column holds two notes of the default size side by side. */
    public static final double COLUMN_WIDTH = 2 * NOTE + 3 * GAP;

    /** A cell is never lower than one note of the default size. */
    static final double MIN_ROW_HEIGHT = NOTE + 2 * GAP;

    private TableCells() {
    }

    /** A note sorted into a cell. {@code row} is null in a table without rows. */
    public record Note(UUID id, double w, double h, UUID column, UUID row, double order) {
    }

    /** The size of the table and the place of each of its notes, as x and y. */
    public record Layout(double w, double h, Map<UUID, double[]> notes) {
    }

    /**
     * Where everything of a table lies: each cell flows its notes in reading
     * order, each row is as high as its highest cell and at least one note.
     * Notes whose cell does not exist in the table are left out.
     */
    public static Layout layout(double x, double y, List<UUID> columns, List<UUID> rows, List<Note> notes) {
        boolean hasRows = !rows.isEmpty();
        double left = x + (hasRows ? ROW_NAME_WIDTH : 0);
        Map<String, List<Note>> byCell = new HashMap<>();
        for (Note note : notes) {
            boolean inTable = columns.contains(note.column())
                    && (hasRows ? note.row() != null && rows.contains(note.row()) : note.row() == null);
            if (inTable) {
                byCell.computeIfAbsent(key(note.column(), note.row()), (key) -> new ArrayList<>()).add(note);
            }
        }
        Map<UUID, double[]> places = new LinkedHashMap<>();
        double top = y + HEADER;
        List<UUID> rowIds = new ArrayList<>(rows);
        if (!hasRows) {
            rowIds.add(null);
        }
        for (UUID row : rowIds) {
            double height = MIN_ROW_HEIGHT;
            List<Map<UUID, double[]>> flows = new ArrayList<>();
            for (UUID column : columns) {
                List<Note> cell = new ArrayList<>(byCell.getOrDefault(key(column, row), List.of()));
                cell.sort(Comparator.comparingDouble(Note::order).thenComparing((note) -> note.id().toString()));
                Map<UUID, double[]> flow = new LinkedHashMap<>();
                double fx = GAP;
                double fy = GAP;
                double lineHeight = 0;
                for (Note note : cell) {
                    if (lineHeight > 0 && fx + note.w() > COLUMN_WIDTH - GAP) {
                        fx = GAP;
                        fy += lineHeight + GAP;
                        lineHeight = 0;
                    }
                    flow.put(note.id(), new double[] { fx, fy });
                    fx += note.w() + GAP;
                    lineHeight = Math.max(lineHeight, note.h());
                }
                height = Math.max(height, lineHeight > 0 ? fy + lineHeight + GAP : 0);
                flows.add(flow);
            }
            for (int i = 0; i < columns.size(); i++) {
                double columnX = left + i * COLUMN_WIDTH;
                double rowTop = top;
                flows.get(i).forEach((id, at) -> places.put(id, new double[] { columnX + at[0], rowTop + at[1] }));
            }
            top += height;
        }
        return new Layout(left - x + columns.size() * COLUMN_WIDTH, top - y, places);
    }

    private static String key(UUID column, UUID row) {
        return row == null ? column.toString() : column + "/" + row;
    }
}
