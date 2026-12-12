package app.boardcraft.whiteboard;

import java.util.List;

/**
 * The landing zone of a note inbox: a strip at the top for the label and the QR
 * code, and below it a grid of cells, each the size of a new sticky note. The
 * browser draws the same grid; see {@code inbox.ts} in the frontend.
 */
final class InboxGrid {

    /** The side of a new sticky note, and of a cell. */
    static final double CELL = 168;

    static final double GAP = 16;

    /** The strip at the top that holds the label and the QR code. */
    static final double HEADER = 200;

    /** Two cells wide, so that the label has room beside the QR code. */
    static final double MIN_WIDTH = GAP + 2 * (CELL + GAP);

    static final double MIN_HEIGHT = HEADER + CELL + GAP;

    /** A box on the board. */
    record Box(double x, double y, double w, double h) {

        boolean overlaps(Box other) {
            return this.x < other.x + other.w && other.x < this.x + this.w && this.y < other.y + other.h
                    && other.y < this.y + this.h;
        }
    }

    /** Where a note goes, and how high the inbox has to be for it. */
    record Place(double x, double y, double inboxHeight) {
    }

    private InboxGrid() {
    }

    static int columns(double width) {
        return Math.max(1, (int) Math.floor((width - GAP) / (CELL + GAP)));
    }

    static int rows(double height) {
        return Math.max(0, (int) Math.floor((height - HEADER) / (CELL + GAP)));
    }

    static Box cell(Box inbox, int row, int column) {
        return new Box(inbox.x() + GAP + column * (CELL + GAP), inbox.y() + HEADER + row * (CELL + GAP), CELL, CELL);
    }

    /**
     * The first cell, row by row, that none of the notes covers; when every cell
     * is covered, the first cell of a new row below, with the inbox one row higher.
     */
    static Place place(Box inbox, List<Box> notes) {
        int columns = columns(inbox.w());
        int rows = rows(inbox.h());
        for (int row = 0; row < rows; row++) {
            for (int column = 0; column < columns; column++) {
                Box cell = cell(inbox, row, column);
                if (notes.stream().noneMatch(cell::overlaps)) {
                    return new Place(cell.x(), cell.y(), inbox.h());
                }
            }
        }
        Box cell = cell(inbox, rows, 0);
        return new Place(cell.x(), cell.y(), HEADER + (rows + 1) * (CELL + GAP));
    }
}
