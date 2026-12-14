## Context

The live rooms of the boards are held in memory by `BoardRooms` in each server process. The
administration page manages accounts and settings, but shows nothing about the server. Issue
#95 asks for a cockpit per instance that works with one instance today and with several once
#19 is done. #92 (Micrometer metrics, load test) is still open.

## Goals / Non-Goals

**Goals:** see at a glance per instance whether it runs, its version, since when, its live
load and basic health; totals across instances; refresh without reload; a short history.

**Non-Goals:** export of metrics to Prometheus or Cloud Monitoring (#92); alerts; who is on
which board.

## Decisions

### Instances report by a heartbeat in the database

Each instance writes its row into `server_instances` every 5 seconds (upsert by its id, a
random UUID chosen at start). The cockpit reads the table. This needs nothing new: the
database is already shared by every instance, while the channel between instances of #19
does not exist yet. A heartbeat every 5 seconds is a single small write per instance.

Alternative: share the figures over the channel #19 introduces. Rejected for now, as it does
not exist; the cockpit only reads the table, so the source can change later.

### Unreachable, stopped and forgotten

An instance whose last heartbeat is older than 30 seconds (six missed beats) is shown as
unreachable. On a clean shutdown the instance deletes its row, so a deployment does not leave
ghosts. Rows without a heartbeat for a day are deleted by every instance's minute job.

### History of the last hour

Once a minute each instance upserts a sample into `server_load_samples` keyed by instance and
minute: connections, people, open boards and heap use. Samples older than two hours are
deleted. The cockpit sums the samples per minute over the instances and returns the last 60
minutes, which the page draws as a small line chart of the people online. One minute is fine
enough to see peaks and keeps the table at 60 to 120 rows per instance.

### Figures

- connections: open WebSocket connections (browser tabs on boards), guests included;
- people: distinct people over those connections, accounts and guests; guests also on their own;
- open boards: rooms with at least one connection;
- JVM heap used and maximum, from the `MemoryMXBean`;
- database pool: active and maximum connections of Hikari, when the data source is Hikari.

Totals add the figures of the reachable instances. Once a person is on two instances they are
counted twice; with one instance the numbers are exact. Registered accounts come from the
accounts table.

### Name of an instance

The host name of the process (`HOSTNAME`, else the local host name). In a container this is
the container's name or id, which is what an administrator finds in `docker ps`.

### Refresh

The section asks `GET /api/admin/cockpit` every 5 seconds while the page is visible and stops
when the tab is hidden. Plain polling is enough for a page few people have open.

## Risks / Trade-offs

- A clock skew between instances could mark a running instance as unreachable: the 30 seconds
  of tolerance covers ordinary skew, and the time of the database is not used on purpose to
  keep the tests' movable clock in charge.
- Several instances double count a person on two of them: stated in the design, exact once #19
  shares rooms.
