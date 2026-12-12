## Decisions

- **Same containers as the smoke test.** The images job already builds both images and starts them with a database; the browser tests run inside that step, so no second build and no second compose project. They block publishing like the curl checks.
- **Accounts through the API.** Registration in the web app is passkey-only (#57); the tests register with the password API through the page's own request context, which shares the cookies, and then use the web app as a person would. A WebAuthn virtual authenticator would work in Chromium only and adds nothing the passkey unit tests do not cover.
- **Names unique per run**, so the tests can run again against a database that keeps its data.
- **One worker, Chromium only, one retry in CI.** Firefox and Safari come with #3.
- **Few, broad tests.** They prove that the web app and the server agree on the wire; behaviour in detail stays with the mocked e2e tests and the server's integration tests.
