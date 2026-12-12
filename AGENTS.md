# Working on Boardcraft

Two people work on Boardcraft, each with their own AI agent. The to-do list is kept in
[GitHub Issues](https://github.com/marc2016/boardcraft/issues), so that everyone sees
at once who works on what, independent of branches.

## The to-do list

Each task is one issue. Its state is shown by labels:

| State        | How it shows                                        |
| ------------ | --------------------------------------------------- |
| Open         | Label `status: open`, nobody assigned               |
| In progress  | Label `status: in progress`, the person assigned    |
| In review    | Label `status: in review`, set when a PR that closes it opens |
| Done         | Issue closed, normally by the pull request          |

Every issue also has one area label: `area: release`, `area: board` or `area: around`.
Bugs additionally get `bug`.

### The project board

The workflow [`Issue status`](.github/workflows/issue-status.yml) keeps the Status field
of the GitHub Projects board in step with the labels: Todo, In Progress, In Review and
Done. The labels lead and the board follows, so change the label, not the card; a card
moved by hand goes back on the next change of its issue. New issues are added to the
board on their own. A pull request that says `Closes #<n>` sets `status: in review` while
it is open and not a draft, and sets `status: in progress` again if it is closed without
merging.

One-time setup by the board's owner:

1. Add an option `In Review` to the board's Status field (next to Todo, In Progress
   and Done).
2. Create a token that may read and write Projects (fine-grained: account permission
   Projects, read and write; classic: scope `project`) and store it as the repository
   secret `PROJECT_TOKEN`.
3. Store the board's address, such as `https://github.com/users/marc2016/projects/1`,
   as the repository variable `PROJECT_URL`.
4. Start the workflow `Issue status` by hand once, to put every issue on the board. The
   run also corrects the labels of older issues: an open issue without a status label
   gets `status: open`, and one that an open pull request closes gets `status: in review`.

Without the secret or the variable the labels are still kept, and each run says what
is missing.

## Rules for agents

Follow these steps for every task that changes the code or the documentation. Skip
them only for questions, reviews and other work that changes nothing.

1. **Look before you start.** Search the open issues for the task:
   `gh api -X GET search/issues -f q='repo:marc2016/boardcraft is:issue is:open <words>'`
   or list them with `gh api 'repos/marc2016/boardcraft/issues?state=open&per_page=100'`.
2. **If someone already works on it** (label `status: in progress` or `status: in review`), stop and tell the
   user who is assigned and which branch or pull request is linked. Do not work on it
   in parallel unless the user says so.
3. **If no issue exists, create one** with a short English title, a sentence or two on
   what and why, an area label and `status: open`.
4. **Mark it as in progress** when you start: replace `status: open` with
   `status: in progress`, assign the user, and comment with the branch you work on.
   The user's GitHub login is the one the session acts as: `gh api user --jq .login`.
   ```bash
   gh api -X DELETE 'repos/marc2016/boardcraft/issues/<n>/labels/status:%20open'
   gh api repos/marc2016/boardcraft/issues/<n>/labels -f 'labels[]=status: in progress'
   gh api repos/marc2016/boardcraft/issues/<n>/assignees -f 'assignees[]=<login>'
   ```
5. **Link the work.** Commit messages and the pull request reference the issue, and the
   pull request says `Closes #<n>`, so that the merge closes it.
6. **If you stop without finishing**, leave a comment with what is done and what is
   missing, and set the label back to `status: open` if nobody continues.
7. **New ideas** that come up along the way become new issues with `status: open`,
   instead of being done on the side.

## Issues and OpenSpec

Every task is done as an OpenSpec change in [`openspec/`](openspec/), and every change
belongs to an issue. The issue says who works on what; the change holds the proposal,
the design and the tasks.

| OpenSpec step                     | What happens to the issue                               |
| --------------------------------- | ------------------------------------------------------- |
| Before `openspec-propose`         | Find or create the issue (steps 1 to 3 above)           |
| `openspec-propose`                | Set `status: in progress`, assign the user, comment with the change name and the branch |
| Proposal                          | Names the issue as `#<n>` at the top                    |
| `openspec-apply-change`           | Commits reference `#<n>`                                |
| `openspec-archive-change` and PR  | The pull request says `Closes #<n>`; the merge closes it |

One issue is one change. If a proposal turns out to cover several issues, name all of
them in the proposal and close each in the pull request.
