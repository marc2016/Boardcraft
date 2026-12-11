package app.boardcraft.security;

import java.util.UUID;

/** Who is signed in. Everything else about the account is read from the database when needed. */
public record AccountPrincipal(UUID id, boolean admin) {
}
