package app.boardcraft.boards;

import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;
import app.boardcraft.accounts.MailTexts;
import app.boardcraft.accounts.Mailer;
import app.boardcraft.config.BoardcraftSettings;

/**
 * Tells people by email that the owner of a board added them or that the owner of a
 * folder shared it with them, if email delivery is configured and their address is
 * confirmed. Sent once the change is committed.
 */
@Component
class MemberMails {

    /** Someone was added to a board by its owner. */
    record MemberAdded(UUID boardId, UUID accountId, UUID ownerId, Role role) {
    }

    /** The owner of a folder shared it with someone. */
    record FolderShared(UUID folderId, UUID accountId, UUID ownerId, Role role) {
    }

    private final Mailer mailer;

    private final AccountRepository accounts;

    private final JdbcClient jdbc;

    private final BoardcraftSettings settings;

    MemberMails(Mailer mailer, AccountRepository accounts, JdbcClient jdbc, BoardcraftSettings settings) {
        this.mailer = mailer;
        this.accounts = accounts;
        this.jdbc = jdbc;
        this.settings = settings;
    }

    @TransactionalEventListener(fallbackExecution = true)
    void added(MemberAdded added) {
        Account account = recipient(added.accountId());
        if (account == null) {
            return;
        }
        String language = account.language();
        String owner = ownerName(added.ownerId(), language);
        String board = this.jdbc.sql("SELECT name FROM boards WHERE id = ?")
            .param(added.boardId())
            .query(String.class)
            .optional()
            .orElse(null);
        if (board == null) {
            return;
        }
        String role = MailTexts.text(language, added.role() == Role.EDITOR ? "member.editor" : "member.viewer");
        this.mailer.send(account.email(), MailTexts.text(language, "member.subject", owner, oneLine(board)),
                MailTexts.text(language, "member.body", account.displayName(), owner, board, role,
                        this.settings.link("/b/" + added.boardId())));
    }

    @TransactionalEventListener(fallbackExecution = true)
    void shared(FolderShared shared) {
        Account account = recipient(shared.accountId());
        if (account == null) {
            return;
        }
        String language = account.language();
        String owner = ownerName(shared.ownerId(), language);
        String folder = this.jdbc.sql("SELECT name FROM folders WHERE id = ?")
            .param(shared.folderId())
            .query(String.class)
            .optional()
            .orElse(null);
        if (folder == null) {
            return;
        }
        String role = MailTexts.text(language, shared.role() == Role.EDITOR ? "member.editor" : "member.viewer");
        this.mailer.send(account.email(), MailTexts.text(language, "folder.subject", owner, oneLine(folder)),
                MailTexts.text(language, "folder.body", account.displayName(), owner, folder, role,
                        this.settings.link("/folders/" + shared.folderId())));
    }

    /** The account to tell, or null when there is no email or it should get none. */
    private Account recipient(UUID accountId) {
        if (!this.mailer.enabled()) {
            return null;
        }
        Account account = this.accounts.findById(accountId).orElse(null);
        return account == null || !account.emailConfirmed() || account.disabled() ? null : account;
    }

    private String ownerName(UUID ownerId, String language) {
        return this.accounts.findById(ownerId)
            .map(Account::displayName)
            .orElseGet(() -> MailTexts.text(language, "member.someone"));
    }

    /** A subject keeps to one line, whatever the name holds. */
    private static String oneLine(String text) {
        return text.replaceAll("[\\r\\n]+", " ");
    }
}
