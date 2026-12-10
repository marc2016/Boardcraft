<p align="center">
  <img src="frontend/public/favicon.svg" width="72" height="72" alt="">
</p>

<h1 align="center">Boardcraft</h1>

<p align="center">
  <strong>The whiteboard your team hosts itself.</strong><br>
  An infinite canvas with sticky notes, shapes, connected arrows and live cursors,<br>
  delivered as two small containers next to a PostgreSQL database.
</p>

<p align="center">
  <a href="https://github.com/marc2016/Boardcraft/actions/workflows/ci.yml"><img src="https://github.com/marc2016/Boardcraft/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  &nbsp;·&nbsp;
  <a href="https://marc2016.github.io/Boardcraft/">Website</a>
  &nbsp;·&nbsp;
  <a href="#try-it">Try it</a>
  &nbsp;·&nbsp;
  <a href="#roadmap">Roadmap</a>
</p>

<p align="center">
  <img src="docs/screenshots/start.png" width="860" alt="The Boardcraft start page: a floating sidebar and a card that reports the server as connected, on a drafting-board backdrop">
</p>

> **Status: early development.** The foundation and the look of the app are in place.
> Sign-in, boards and the whiteboard itself are not built yet; the
> [roadmap](#roadmap) shows what comes next.

## Contents

- [What works today](#what-works-today)
- [Roadmap](#roadmap)
- [Try it](#try-it)
- [Stack](#stack)
- [Repository layout](#repository-layout)
- [Development](#development)
- [Running a published image](#running-a-published-image)
- [Website](#website)
- [Screenshots](#screenshots)

## What works today

The current build is the ground everything else stands on: an application that
starts, looks like Boardcraft and is delivered as two images.

- **Two small containers.** One delivers the web app, one runs the server. Both
  images exist for `linux/amd64` and `linux/arm64`, run as a non-root user and
  report their health.
- **Database looked after.** Point it at PostgreSQL; the schema is created and
  updated when the application starts.
- **A look of its own.** A drafting board behind every page, and floating surfaces
  in a glass look that each person can switch off.
- **Readable and considerate.** Text keeps a contrast of at least 4.5:1, measured
  on the rendered page. The app follows the system's wish for less motion and less
  transparency.
- **Phone to desktop.** The sidebar folds away on narrow screens, and everything
  works with a keyboard alone.
- **Nothing phones home.** Typeface and icons ship with the app. It makes no
  request to any other service.

### The glass look, on and off

The setting lives under _Settings → Appearance_ and is remembered per browser.

| Glass look on | Glass look off |
| --- | --- |
| <img src="docs/screenshots/settings-glass.png" alt="The settings page with translucent surfaces that let the drafting board show through"> | <img src="docs/screenshots/settings-plain.png" alt="The same settings page with solid white surfaces"> |

### On a phone

<p>
  <img src="docs/screenshots/phone-start.png" width="260" alt="The start page on a phone: a header with the logo and a button that opens the navigation">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-navigation.png" width="260" alt="The navigation opened as a panel over the page on a phone">
</p>

All pictures are taken from the real app by `npm run screenshots` in `frontend/`.

## Roadmap

Boardcraft is built in five steps. The plans for the open ones are written down in
[`openspec/`](openspec/) and may still change.

| Step | What it brings | State |
| --- | --- | --- |
| Foundation | Application skeleton, database migrations, health and version endpoints, the container images, and a pipeline that tests every change before an image is published | Done |
| Look and app shell | The design language, the glass look and its setting, the sidebar, the settings page and the motion of buttons, covered by end-to-end tests in a real browser | Done |
| Accounts | Registration with email and password, passkeys, and optional single sign-on through an OpenID Connect provider | Planned |
| Boards and sharing | An overview of your boards, the roles owner, editor and viewer, and invite links that carry a role and can be revoked | Planned |
| The real-time whiteboard | The canvas with sticky notes, shapes, text, a pen and connected arrows, live cursors, undo and redo per person, and export as an image | Planned |

Every step starts as a written proposal with requirements, a design and a task list.
They live in [`openspec/`](openspec/) next to the code.

## Try it

You need Git and Docker. This builds the two images from the source, the frontend and
the server, and starts them together with a database:

```bash
git clone https://github.com/marc2016/Boardcraft.git
cd Boardcraft
docker compose --profile app up --build
```

Then open <http://localhost:8080>. To run it on a server, see
[Running a published image](#running-a-published-image).

## Stack

| Part       | Technology                                                    |
| ---------- | ------------------------------------------------------------- |
| Frontend   | React, TypeScript, Vite, Tailwind CSS, shadcn/ui              |
| Backend    | Java 25, Spring Boot 4.1, Flyway                              |
| Database   | PostgreSQL                                                    |
| Delivery   | Two container images on GitHub Container Registry, built by CI |

Boardcraft runs as two containers plus a PostgreSQL database:

```
browser ──▶ frontend ──▶ server ──▶ PostgreSQL
            web app      API
```

- The **frontend** container is a web server (nginx) that delivers the built web app.
  It is the only entry point for browsers and forwards everything under `/api/` to the
  server, so the web app and the API share one origin.
- The **server** container is the Spring Boot application with the API, the health
  endpoint and the database migrations. It does not deliver the web app.

## Repository layout

```
backend/             Spring Boot application (Maven) and the Dockerfile of the server image
frontend/            React web app (Vite), the Dockerfile of the frontend image and its
                     web server rules (nginx/)
compose.yaml         PostgreSQL for development, plus both containers behind a profile
.env.example         The settings of compose.yaml; copy to .env to change them
deploy/              Runs the published images on a server: install.sh, compose.yaml
                     and .env.example
scripts/             Smoke test that starts both containers and checks them together
website/             Product website, published to GitHub Pages
docs/screenshots/    Pictures of the app used in this README
.github/workflows/   CI, image publishing and the website
openspec/            Specifications, designs and task lists
```

## Development

Requirements: JDK 25, Node.js 24 and Docker.

Start the backend. It starts PostgreSQL from `compose.yaml` by itself and listens on
port 8080:

```bash
cd backend
./mvnw spring-boot:run
```

Start the frontend in a second terminal. The dev server proxies `/api` to the
backend:

```bash
cd frontend
npm install
npm run dev
```

Then open <http://localhost:5173>.

### Settings and data

All settings of `compose.yaml` (database name, user, password and port, the port of
the application, the image names) come from a file `.env` next to it. The file is
optional: without it the values in [`.env.example`](.env.example) apply. Copy that
file to `.env` to change them; `.env` is not committed.

The development database keeps its files in `./data`, which is not committed
either. Delete that folder to start with an empty database.

### Checks

Backend, including integration tests against a real PostgreSQL (needs Docker):

```bash
cd backend
./mvnw verify
```

Frontend:

```bash
cd frontend
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm run test:e2e
```

`npm run test:e2e` runs the end-to-end tests in `frontend/e2e/` with Playwright: the
built app in a real browser, with the server's answers mocked, so no backend is
needed. They cover what the unit tests cannot see, such as styles, motion, contrast
and layout. Install the browser once with `npx playwright install chromium`.

### Design conventions

The look of the web app is defined once, in `frontend/src/index.css`, and reused
everywhere else:

- **Icons**: [Material Design Icons](https://pictogrammers.com/library/mdi/) only,
  in their outline variants, imported from `@mdi/js` and rendered with
  `frontend/src/components/Icon.tsx`. The shadcn/ui CLI ships its components with
  Lucide icons, and `lucide-react` is not installed: replace the icons of every
  component you add.
- **Surfaces**: anything that floats above the page (cards, the sidebar, later
  toolbars and tiles) uses the `surface` utility class. It carries the radius, the
  shadow and the glass look, which is switched by the `data-glass` attribute on
  `<html>`; components never check that state themselves.
- **Accent colour**: the `--primary` token in `frontend/src/index.css`. The browser
  tab icon cannot read it, so `frontend/public/favicon.svg` repeats the value;
  change both together.
- **Buttons**: the `Button` component brings the hover, press and selection motion
  with it. Other clickable elements get it from the `pressable` utility class.

### Running the whole application locally

This builds the server image from `backend/Dockerfile` and the frontend image from
`frontend/Dockerfile`, starts both with a database and serves the application on
<http://localhost:8080>:

```bash
docker compose --profile app up --build
```

To check that the two containers work together, the way CI does:

```bash
scripts/smoke-test.sh
```

It builds both images, starts them as a Compose project of its own next to your
development setup, and checks the start page, a deep link, the forwarded API, the
cache rules and the health of both containers through the frontend's port.

## Running a published image

Boardcraft is published as two images that belong together, plus the PostgreSQL
database they need:

| Image | What it is |
| --- | --- |
| `ghcr.io/marc2016/boardcraft-frontend` | The web app and the web server in front of the API. Browsers talk to this container. |
| `ghcr.io/marc2016/boardcraft-server` | The API, the health endpoint and the database migrations. |

The quickest way is the setup script in [`deploy/`](deploy/). Run it in a terminal on
your server, with Docker installed:

```bash
curl -fsSLO https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/install.sh
sh install.sh
```

It asks for a folder, downloads `compose.yaml` and the settings template into it,
creates the `data` folder for the database, asks for the version, the port and the
database password (or generates one), writes them to `.env` and offers to start
Boardcraft. It can be run again to change the settings or to fetch a newer
`compose.yaml`; an existing `.env` and its password are kept.

To do the same by hand:

```bash
mkdir -p boardcraft/data && cd boardcraft
curl -fsSLO https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/compose.yaml
curl -fsSL -o .env https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/.env.example

nano .env               # set POSTGRES_PASSWORD
docker compose up -d
```

Until the first release exists there is no `latest` tag: run the version `edge`, the
latest build of the default branch. The script suggests it by itself; by hand, set
`BOARDCRAFT_VERSION=edge` in `.env`. While the two packages are private, sign in first
with `docker login ghcr.io` (see [Making the images public](#making-the-images-public)).

Boardcraft then answers on port 8080. Put your reverse proxy with TLS in front of it.

All settings live in `.env`; `compose.yaml` itself does not have to be changed:

| Setting              | Purpose                              | Default  |
| -------------------- | ------------------------------------ | -------- |
| `POSTGRES_PASSWORD`  | Password of the database user        | none, required |
| `POSTGRES_DB`        | Name of the database                 | `boardcraft` |
| `POSTGRES_USER`      | Database user                        | `boardcraft` |
| `BOARDCRAFT_VERSION` | Image tag of both images             | `latest` |
| `BOARDCRAFT_PORT`    | Port on the machine                  | `8080`   |

The database keeps its files in `data` next to `compose.yaml`. Back up that
folder, and keep it when you move the installation. The password is set when the
database is created on first start; changing it in `.env` later does not change it in
an existing database.

### Running the containers yourself

If you do not use the Compose file, these are the settings of each container.

Server (`boardcraft-server`), listens on port 8080:

| Variable                     | Purpose                                             | Default |
| ---------------------------- | --------------------------------------------------- | ------- |
| `SPRING_DATASOURCE_URL`      | JDBC URL, e.g. `jdbc:postgresql://db:5432/boardcraft` | none    |
| `SPRING_DATASOURCE_USERNAME` | Database user                                       | none    |
| `SPRING_DATASOURCE_PASSWORD` | Database password                                   | none    |
| `SERVER_PORT`                | HTTP port inside the container                      | `8080`  |

Frontend (`boardcraft-frontend`), listens on port 8080:

| Variable                | Purpose                                                    | Default |
| ----------------------- | ---------------------------------------------------------- | ------- |
| `BOARDCRAFT_SERVER_URL` | Address of the server container, e.g. `http://server:8080` | none, required |

```bash
docker network create boardcraft

docker run -d --name server --network boardcraft \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://db.example.internal:5432/boardcraft \
  -e SPRING_DATASOURCE_USERNAME=boardcraft \
  -e SPRING_DATASOURCE_PASSWORD=change-me \
  ghcr.io/marc2016/boardcraft-server:latest

docker run -d --name frontend --network boardcraft -p 8080:8080 \
  -e BOARDCRAFT_SERVER_URL=http://server:8080 \
  ghcr.io/marc2016/boardcraft-frontend:latest
```

Things to know:

- **Same version for both.** The two images are published together with the same
  tags. Always run the frontend and the server with the same tag.
- **Publish only the frontend's port.** Browsers reach the API through the frontend
  under `/api/`. The server does not deliver the web app and does not need to be
  reachable from outside.
- **The frontend starts without the server.** It delivers the web app right away and
  answers API requests with `502` or `504` until the server is reachable. Without
  `BOARDCRAFT_SERVER_URL` it exits with an error that names the variable.
- **The database schema** is created and updated automatically when the server
  starts. If the database cannot be reached, the server exits with an error that
  names the connection.
- **Server names.** The frontend looks up the server's name with the container's DNS
  servers and does not apply DNS search domains. Where short names rely on those,
  as in Kubernetes, use the fully qualified name, e.g.
  `http://boardcraft-server.my-namespace.svc.cluster.local:8080`.

Health and version:

- Server: `GET /actuator/health` on the server container answers `200` with status
  `UP`, or `503` with `DOWN`. It is not reachable through the frontend.
- Frontend: `GET /healthz` answers `200` as long as the web app can be delivered,
  whatever the state of the server.
- Both images declare a container health check based on these.
- Version: `GET /api/info` reports the name, version and commit of the running server.
- Both containers run as a non-root user and support `linux/amd64` and `linux/arm64`.

### Image tags

Both images always get the same tags:

| Tag            | Built from                                  |
| -------------- | ------------------------------------------- |
| `edge`         | Latest commit on the default branch         |
| `sha-<commit>` | A specific commit on the default branch     |
| `X.Y.Z`        | Release tag `vX.Y.Z`                        |
| `X.Y`          | Latest release of that minor version        |
| `latest`       | Latest release (pre-releases are excluded)  |

Images are only published after all checks of the same CI run have passed, including
a smoke test that starts both images together with a database. Both images are built
for all platforms before either is pushed.

The single image `ghcr.io/marc2016/boardcraft` of earlier builds is no longer
published.

### Releasing

Push a version tag. CI publishes both images, and the server reports that version:

```bash
git tag v0.1.0
git push origin v0.1.0
```

### Making the images public

GitHub creates each container package as private on first publish. To allow pulling
without authentication, open both packages on GitHub (`Packages` on the repository
page), go to `Package settings` and change the visibility to public.

## Website

The product website lives in [`website/`](website/) as plain HTML, CSS and a few lines
of JavaScript; there is no build step. It uses the same design language as the app and
makes no request to any other service. To look at it locally:

```bash
python3 -m http.server 4180 --directory website   # http://localhost:4180
```

Every push to `main` that changes `website/` publishes it to GitHub Pages at
<https://marc2016.github.io/Boardcraft/>. This needs the repository setting
`Settings → Pages → Source` to be `GitHub Actions`.

The two pictures under "What you can run right now" are screenshots of the real app.

## Screenshots

The pictures in this README (`docs/screenshots/`) and on the website are taken by a
script. Retake them after the look of the app has changed:

```bash
cd frontend
npm run screenshots
```

It builds the app, opens it in Chromium and mocks the server's answer with what a
build from source reports, so no backend is needed.
