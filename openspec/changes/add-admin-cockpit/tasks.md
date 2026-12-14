## 1. Backend

- [ ] 1.1 Migration with `server_instances` and `server_load_samples`
- [ ] 1.2 `BoardRooms` tells connections, people, guests and open boards
- [ ] 1.3 `ServerInstances`: heartbeat every 5 s, sample every minute, cleanup, remove on shutdown
- [ ] 1.4 `GET /api/admin/cockpit` with instances, totals and history
- [ ] 1.5 Integration tests: figures, unreachable instance, history, administrators only

## 2. Frontend

- [ ] 2.1 API types and `fetchCockpit`; number and size formats in `format.ts`
- [ ] 2.2 Section "Server" on the administration page: totals, chart of the last hour, one card per instance, refresh every 5 s
- [ ] 2.3 Texts in all eight languages
- [ ] 2.4 Unit and e2e tests; check the section in German and on a phone
