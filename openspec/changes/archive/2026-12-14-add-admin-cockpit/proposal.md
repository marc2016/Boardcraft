# Admin cockpit with the load of each server instance

Issue: #95

## Why

Administrators cannot see how the server is doing: how many people are on boards right now,
how many boards are open and how much memory and database connections are in use. The live
rooms of the boards live in the memory of the server process, so nobody inside the app sees
the load. Once Boardcraft runs on several instances (#19), this is needed per instance.

## What Changes

- Every server instance reports itself every 5 seconds with a heartbeat in the database:
  name (host), version, running since, live connections, people connected, guests among
  them, open boards, JVM heap and database pool use. Once a minute it also keeps a sample of
  its load for the history of the last hour.
- A new administration endpoint `GET /api/admin/cockpit` returns the instances, totals across
  them (people online, guests, connections, open boards, registered accounts) and the history
  of the last hour, summed per minute.
- An instance that has not reported for 30 seconds is shown as unreachable; one that stopped
  cleanly removes itself, and one that has not reported for a day is forgotten.
- A new section "Server" at the top of the administration page shows the totals, a small chart
  of the last hour and one card per instance, and refreshes every 5 seconds while it is open.
- Works with one instance: the cockpit shows that one, so it is useful before #19.
- No personal data: only counts per instance, never who is on which board.

Not in this change: metrics for Prometheus or Google Cloud Monitoring and a load test (#92),
running several instances (#19), tuning the limits (#91). The cockpit reads only the app's own
figures; a link to an external monitoring can follow with #92.

## Capabilities

### New Capabilities

- `server-cockpit`: the heartbeat of each server instance and what the cockpit shows of it.

## Impact

- Database: migration with `server_instances` and `server_load_samples`.
- Backend: new package `app.boardcraft.instances`; `BoardRooms` tells how many connections,
  people and rooms it holds; new endpoint in `AdminController`.
- Frontend: `AdminCockpitSection.tsx` on the administration page, API types, number formats,
  texts in all eight languages.
- Tests: backend integration test, frontend unit and e2e test of the section.
