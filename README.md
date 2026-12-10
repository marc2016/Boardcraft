# Boardcraft

Boardcraft is a collaborative real-time whiteboard: an infinite canvas with sticky
notes, shapes, connected arrows and live cursors, for teams that host it themselves.

> **Status:** early development. The technical foundation is in place (application
> skeleton, database, container image, CI). Sign-in, boards and the whiteboard itself
> are planned next; see [`openspec/`](openspec/) for the specifications and the roadmap.

## Stack

| Part       | Technology                                                    |
| ---------- | ------------------------------------------------------------- |
| Frontend   | React, TypeScript, Vite, Tailwind CSS, shadcn/ui              |
| Backend    | Java 25, Spring Boot 4.1, Flyway                              |
| Database   | PostgreSQL                                                    |
| Delivery   | One container image on GitHub Container Registry, built by CI |

The backend serves the built frontend, so the whole product is a single container
plus a PostgreSQL database.

## Repository layout

```
backend/             Spring Boot application (Maven)
frontend/            React web app (Vite)
docker/              Files used only by the container image
Dockerfile           Builds frontend and backend into one image
compose.yaml         PostgreSQL for development, plus the full app behind a profile
website/             Product website, published to GitHub Pages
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

This builds the image from the `Dockerfile` and serves the application on
<http://localhost:8080>:

```bash
docker compose --profile app up --build
```

## Running a published image

Boardcraft needs a PostgreSQL database and is configured through environment
variables:

| Variable                     | Purpose                                             | Default |
| ---------------------------- | --------------------------------------------------- | ------- |
| `SPRING_DATASOURCE_URL`      | JDBC URL, e.g. `jdbc:postgresql://db:5432/boardcraft` | none    |
| `SPRING_DATASOURCE_USERNAME` | Database user                                       | none    |
| `SPRING_DATASOURCE_PASSWORD` | Database password                                   | none    |
| `SERVER_PORT`                | HTTP port inside the container                      | `8080`  |

```bash
docker run --rm -p 8080:8080 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://db.example.internal:5432/boardcraft \
  -e SPRING_DATASOURCE_USERNAME=boardcraft \
  -e SPRING_DATASOURCE_PASSWORD=change-me \
  ghcr.io/marc2016/boardcraft:latest
```

The database schema is created and updated automatically on startup. If the database
cannot be reached, the application exits with an error that names the connection.

- Health: `GET /actuator/health` answers `200` with status `UP`, or `503` with `DOWN`.
  The image declares a container health check based on it.
- Version: `GET /api/info` reports the name, version and commit of the running build.
- The container runs as a non-root user and supports `linux/amd64` and `linux/arm64`.

### Image tags

| Tag            | Built from                                  |
| -------------- | ------------------------------------------- |
| `edge`         | Latest commit on the default branch         |
| `sha-<commit>` | A specific commit on the default branch     |
| `X.Y.Z`        | Release tag `vX.Y.Z`                        |
| `X.Y`          | Latest release of that minor version        |
| `latest`       | Latest release (pre-releases are excluded)  |

Images are only published after all checks of the same CI run have passed.

### Releasing

Push a version tag. CI publishes the image, and the application reports that version:

```bash
git tag v0.1.0
git push origin v0.1.0
```

### Making the image public

GitHub creates the container package as private on first publish. To allow pulling
without authentication, open the package on GitHub (`Packages` on the repository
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

The two pictures under "What you can run right now" are screenshots of the real app and
have to be retaken by hand when its look changes.
