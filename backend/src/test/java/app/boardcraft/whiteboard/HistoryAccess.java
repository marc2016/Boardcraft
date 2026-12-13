package app.boardcraft.whiteboard;

/** Lets tests change how often the history writes a frame. */
public final class HistoryAccess {

    private HistoryAccess() {
    }

    public static void frameEvery(int steps) {
        BoardHistory.FRAME_EVERY = steps;
    }
}
