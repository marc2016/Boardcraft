## 1. Backend

- [x] 1.1 Migration with `server_instances` and `server_load_samples`
- [x] 1.2 `BoardRooms` tells connections, people, guests and open boards
- [x] 1.3 `ServerInstances`: heartbeat every 5 s, sample every minute, cleanup, remove on shutdown
- [x] 1.4 `GET /api/admin/cockpit` with instances, totals and history
- [x] 1.5 Integration tests: figures, unreachable instance, history, administrators only

## 2. Frontend

- [x] 2.1 API types and `fetchCockpit`; number and size formats in `format.ts`
- [x] 2.2 Section "Server" on the administration page: totals, chart of the last hour, one card per instance, refresh every 5 s
- [x] 2.3 Texts in all eight languages
- [x] 2.4 Unit and e2e tests; check the section in German and on a phone
