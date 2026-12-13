package app.boardcraft.api;

import java.time.Instant;
import java.util.List;

import app.boardcraft.boards.Board;
import app.boardcraft.boards.BoardMembers.Member;
import app.boardcraft.boards.Boards;
import app.boardcraft.boards.FolderShares.FolderMember;
import app.boardcraft.boards.FolderShares.SharedFolder;
import app.boardcraft.boards.Folders.Folder;
import app.boardcraft.boards.InviteLinks.InviteLink;
import app.boardcraft.boards.Role;

/** What the web app learns about boards. */
final class BoardViews {

    private BoardViews() {
    }

    record PersonView(String id, String name) {

        static PersonView of(Board.Person person) {
            return person != null ? new PersonView(person.id().toString(), person.name()) : null;
        }
    }

    /**
     * {@code previewVersion} changes with the preview picture and is null while there is none.
     * {@code templateId} is the template the person published from the board, or null.
     * {@code viaFolder} is the shared folder the person is a member through, or null.
     */
    record BoardView(String id, String name, String role, PersonView owner, String folderId, int memberCount,
            Instant createdAt, Instant lastEditedAt, PersonView lastEditedBy, Instant lastOpenedByMeAt,
            String background, Long previewVersion, String templateId, String viaFolder) {

        static BoardView of(Board board) {
            return new BoardView(board.id().toString(), board.name(), board.role().key(),
                    PersonView.of(board.owner()), board.folderId() != null ? board.folderId().toString() : null,
                    board.memberCount(), board.createdAt(), board.lastEditedAt(),
                    PersonView.of(board.lastEditedBy()), board.lastOpenedByMeAt(), board.background(),
                    board.previewUpdatedAt() != null ? board.previewUpdatedAt().toEpochMilli() : null,
                    board.templateId() != null ? board.templateId().toString() : null,
                    board.viaFolder() != null ? board.viaFolder().toString() : null);
        }
    }

    /**
     * {@code owner} is null for the person's own folders and names the owner of a folder shared with them.
     * {@code sharedWith} counts the people an own folder is shared with.
     */
    /** Role is how a folder somebody shared with the person is shared: editor or viewer; null for own folders. */
    /** {@code boards} counts the boards the person filed in the folder; null where it is not counted. */
    record FolderView(String id, String name, String parentId, PersonView owner, int sharedWith, String role,
            Integer boards) {

        FolderView withBoards(int count) {
            return new FolderView(this.id, this.name, this.parentId, this.owner, this.sharedWith, this.role, count);
        }

        static FolderView of(Folder folder) {
            return of(folder, 0);
        }

        static FolderView of(Folder folder, int sharedWith) {
            return new FolderView(folder.id().toString(), folder.name(),
                    folder.parentId() != null ? folder.parentId().toString() : null, null, sharedWith, null, null);
        }

        static FolderView of(SharedFolder folder) {
            return new FolderView(folder.id().toString(), folder.name(),
                    folder.parentId() != null ? folder.parentId().toString() : null, PersonView.of(folder.owner()), 0,
                    folder.role().key(), null);
        }
    }

    /** The email address is left out for everybody but the owner of the folder. */
    record FolderMemberView(String id, String name, String email, String role, String picture) {

        static FolderMemberView of(FolderMember member, boolean withEmail) {
            return new FolderMemberView(member.id().toString(), member.name(), withEmail ? member.email() : null,
                    member.role().key(), member.picture());
        }
    }

    record Overview(List<BoardView> boards, List<FolderView> folders) {
    }

    /** One page of the boards a view of the overview shows, and how many it shows in all. */
    record BoardPage(List<BoardView> boards, int total) {
    }

    /** The folders the overview shows, each with its boards counted, and how many boards the person has. */
    record FolderOverview(List<FolderView> folders, int boards) {
    }

    record TrashedBoardView(String id, String name, Instant deletedAt, Instant purgeAt) {

        static TrashedBoardView of(Board board) {
            return new TrashedBoardView(board.id().toString(), board.name(), board.deletedAt(),
                    board.deletedAt().plus(Boards.TRASH_RETENTION));
        }
    }

    /** A shared folder somebody is a member of a board through. */
    record FolderRef(String id, String name) {
    }

    /**
     * The email address is left out for everybody but the owner of the board. {@code viaFolder} names the
     * shared folder the member is a member through, or is null.
     */
    record MemberView(String id, String name, String email, String role, String picture, FolderRef viaFolder) {

        static MemberView of(Member member, boolean withEmail) {
            return new MemberView(member.id().toString(), member.name(), withEmail ? member.email() : null,
                    member.role().key(), member.picture(), member.viaFolder() != null
                            ? new FolderRef(member.viaFolder().toString(), member.viaFolderName()) : null);
        }
    }

    record InviteLinkView(String id, String role, String url, Instant createdAt) {

        static InviteLinkView of(InviteLink link) {
            return new InviteLinkView(link.id().toString(), link.role().key(), link.url(), link.createdAt());
        }
    }

    /**
     * Everything the settings dialog shows, and the side of new sticky notes on the instance. The invite links are
     * null for everybody but the owner. {@code history} says whether the board keeps its history,
     * {@code historyAvailable} whether the instance does.
     */
    record BoardDetails(String id, String name, String role, PersonView owner, String folderId, int memberCount,
            Instant createdAt, Instant lastEditedAt, PersonView lastEditedBy, Instant lastOpenedByMeAt,
            String background, Long previewVersion, Instant lastOpenedAt, PersonView lastOpenedBy,
            List<MemberView> members,
            List<InviteLinkView> inviteLinks, int noteSize, boolean history, boolean historyAvailable) {

        static BoardDetails of(Board board, List<Member> members, List<InviteLink> links, int noteSize,
                boolean history, boolean historyAvailable) {
            boolean owner = board.role() == Role.OWNER;
            BoardView view = BoardView.of(board);
            return new BoardDetails(view.id(), view.name(), view.role(), view.owner(), view.folderId(),
                    view.memberCount(), view.createdAt(), view.lastEditedAt(), view.lastEditedBy(),
                    view.lastOpenedByMeAt(), view.background(), view.previewVersion(), board.lastOpenedAt(),
                    PersonView.of(board.lastOpenedBy()),
                    members.stream().map((member) -> MemberView.of(member, owner)).toList(),
                    owner ? links.stream().map(InviteLinkView::of).toList() : null, noteSize, history,
                    historyAvailable);
        }
    }
}
