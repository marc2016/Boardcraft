# Tasks

Paths are relative to the repository root. Building images and running the smoke test need Docker; the backend checks need JDK 25.

## 1. Server without the web app

- [x] 1.1 Delete `backend/src/main/java/app/boardcraft/WebAppConfiguration.java`, `backend/src/test/java/app/boardcraft/WebAppTests.java` and `backend/src/test/resources/static/`; correct the comment at `spring.web.resources.add-mappings` in `application.yaml`; verify the backend still compiles
- [x] 1.2 Add an integration test asserting that the server answers 404 for `/` and for `/settings`, and 404 for an unknown path under `/api/`; verify with `./mvnw verify` in `backend/` that it passes together with the existing health, info, configuration and migration tests

## 2. Server image

- [x] 2.1 Create `backend/Dockerfile` from the root `Dockerfile` without the frontend stage and without the copy into the static resources, move `docker/HealthCheck.java` to `backend/docker/` and add `backend/.dockerignore`; verify `docker build backend` succeeds
  - Note: in the development sandbox the build ran from a copy of the `Dockerfile` that additionally trusts the sandbox's network proxy; the file as committed is built by CI.
- [x] 2.2 Verify the server image on its own: started with a PostgreSQL it becomes healthy, runs as a non-root user, answers `/api/info` with the version passed as `APP_VERSION` and answers 404 for `/`

## 3. Frontend image

- [x] 3.1 Add `frontend/nginx/default.conf.template` with the delivery rules from design.md (health path, forwarding of `/api/` and `/ws` through a variable with a resolver, 404 for `/actuator`, cache rules, entry page fallback, forwarding headers, compression, no server tokens)
- [x] 3.2 Add the entrypoint script that stops the container with an error naming `BOARDCRAFT_SERVER_URL` when it is not set; verify by starting the image without the variable that it exits with a non-zero status and prints that name
- [x] 3.3 Add `frontend/Dockerfile` (Node build stage on the build platform, unprivileged nginx runtime pinned to a minor version, health check against `/healthz`) and `frontend/.dockerignore`; verify `docker build frontend` succeeds and the container runs as a non-root user
  - Note: as for 2.1, the local build used a copy that trusts the sandbox's network proxy; the file as committed is built by CI.
- [x] 3.4 Verify the frontend image on its own, with a server address that does not resolve: it starts, becomes healthy, returns the entry page for `/` and `/settings`, 404 for `/assets/missing.js` and `/actuator/health`, and 502 or 504 for `/api/info`

## 4. Running both together

- [x] 4.1 Replace the `app` service in `compose.yaml` with `server` and `frontend` behind the `app` profile as in design.md (image names overridable, only the frontend's port published), and update the comment at the top of the file; verify `docker compose --profile app config` is valid and that `./mvnw spring-boot:run` still starts only `postgres`
  - Note: `./mvnw spring-boot:run` was not started in the sandbox. Checked instead: without the `app` profile, `docker compose config --services` lists only `postgres`, which is what Spring Boot's Compose support starts.
- [x] 4.2 Remove the root `Dockerfile`, the `docker/` folder and the root `.dockerignore`; verify nothing in the repository refers to them any more
- [x] 4.3 Add `scripts/smoke-test.sh` with every check listed in design.md, including the checks with the server stopped and started again and the start without a server address; verify it passes against `docker compose --profile app up --build` and fails when the forwarding rule for `/api/` is removed from the template
- [x] 4.4 Stop forwarding `/actuator` in the Vite dev proxy and correct the comment in `frontend/vite.config.ts` that describes production; verify `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e` in `frontend/` pass
- [x] 4.5 Update the README sections Stack, Repository layout, Try it and Running the whole application locally to describe two containers; verify every command in them against the changed files

## 5. Pipeline

- [x] 5.1 Rework the image job in `.github/workflows/ci.yml` as in design.md: build both images for the runner and load them, run `scripts/smoke-test.sh` against them, build both for `linux/amd64` and `linux/arm64`, and push both only when publishing, with tags and labels derived once per image name; update the comment at the top of the workflow
- [x] 5.2 Verify on a push to a branch that is not the default branch that the job builds both images, runs the smoke test and pushes nothing
- [x] 5.3 Update the README section Image tags and the notes on releasing and on making the images public for two image names

## 6. Operators and product website

- [x] 6.1 Add `deploy/compose.yaml` that starts PostgreSQL, the server and the frontend from the published images, with one version variable for both images and a database password that must be provided; verify `docker compose -f deploy/compose.yaml config` fails without the password and succeeds with it
- [x] 6.2 Rewrite the README section Running a published image around `deploy/compose.yaml`: a settings table per container, the health paths of both, the rule to deploy both images with the same tag, the note that only the frontend's port is published, and the hint to use a fully qualified server name where DNS search domains are needed
- [x] 6.3 Update `website/index.html` where it says one container or one image (meta descriptions, lead, first fact under "What you can run right now") and the same wording at the top of the README; verify the website locally at 1440 px and 390 px without layout overflow and without console errors
- [x] 6.4 Verify after the change is on the default branch that `ghcr.io/marc2016/boardcraft-frontend` and `ghcr.io/marc2016/boardcraft-server` exist with the tags `edge` and `sha-<short>`, for both architectures, and that their labels carry the same version and revision
  - Note: confirmed from the push log of the CI run on the default branch for commit `5a7c694`: both images were pushed with the tags `edge` and `sha-5a7c694`, built for `linux/amd64` and `linux/arm64`, with version `edge` and that commit as revision in their labels. The registry itself was not inspected, because the new packages are private.

## 7. Settings in `.env`, database under `./data`

- [x] 7.1 Take every setting of `compose.yaml` and `deploy/compose.yaml` from a `.env` file next to them (development defaults in the root file, a required password in `deploy/`), add `.env.example` to both and ignore `.env` in Git; verify the root file is valid without a `.env`, and that `deploy/` refuses to start without a password and starts with one
- [x] 7.2 Keep the database in `./data` next to each Compose file instead of a named volume, and give the smoke test a throwaway volume; verify that the data survives stopping and starting `deploy/`, that the smoke test passes and leaves `./data` untouched
- [x] 7.3 Describe `.env` and the data folder in the README (development and running published images)
- [x] 7.4 Add `deploy/install.sh`, which downloads the two deployment files, creates `data`, asks for folder, version, port and database password, writes `.env` and offers to start; describe it in the README; verify a first run, a second run that keeps the password, a password with special characters (taken literally by `docker compose config`), a rejected password with a single quote, and a piped run without a terminal

## Workflow follow-up

- Archive `project-foundation` before this change: the capabilities modified here are added to `openspec/specs/` by it. Its open tasks 5.4, 5.5 and 6.2 concern the single image; the owner decides whether to finish them first or close them as superseded.
- The owner decided that the two registry packages are public, so that images are pulled without signing in. The visibility can only be changed in the GitHub web interface (package settings); it is the owner's step and was not confirmed as done when this was written. Until then `deploy/install.sh` needs `docker login ghcr.io` first.
