package app.boardcraft.whiteboard;

import java.util.UUID;

import tools.jackson.databind.node.ObjectNode;

/** One thing on a board as it is stored: what it is, where it lies in the order, and how often it changed. */
public record Element(UUID id, String type, double z, ObjectNode data, long version, boolean deleted) {
}
