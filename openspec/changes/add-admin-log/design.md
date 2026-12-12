# Design

## Decisions

- **One table `admin_log`** with an identity id (the order and the cursor), `at`, `actor_id` (set null when the account goes), `actor_name`, `action` (a short key), `target_id`, `target_name` and `details` as JSONB. Names are stored as "Name (email)" at the time of the action.
- **Logged in the controller after success.** The services stay as they are; a refused request throws before the log call. The log write is not in the same transaction as the action; a lost entry after a successful action is accepted for this simple first step.
- **Settings log only real changes**: a request that sets a value to what it already is writes nothing.
- **Paging by id:** `before` is the id of the oldest entry shown; `limit` defaults to 50 and is capped at 100.
- **No retention rule yet:** entries are small and few; deleting old ones can follow when needed.
- **No logging of reading** (opening the list of accounts) and of the own account deletion, which is not an administrator action.

## Risks

- The log is only as trustworthy as the database: an administrator with database access can change it. It guards against mistakes and gives answers, not against a malicious operator.
