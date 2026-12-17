## 1. Backend

- [x] 1.1 Bundle the list of disposable email domains and a script that refreshes it
- [x] 1.2 `DisposableEmailDomains`: pool from the bundled list, daily refresh from the source, own and allowed domains, subdomains
- [x] 1.3 Store added and allowed domains in the instance settings
- [x] 1.4 Refuse addresses in the pool at registration, invitation, the administrator's edit and the own address change (`disposable_email`)
- [x] 1.5 Admin settings API: read and change the domains, count of listed domains, log entry, `invalid_email_domain`
- [x] 1.6 Unit tests for the pool and integration tests for the API

## 2. Frontend

- [x] 2.1 Section "Disposable email addresses" on the administration page
- [x] 2.2 Error and log texts in all eight languages
- [x] 2.3 Tests for the section
