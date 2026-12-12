# syntax=docker/dockerfile:1

# The frontend image: a web server that delivers the built web app and forwards
# the API to the server container. See nginx/default.conf.template for the rules.
#
# Build context: this folder (frontend/).

# The build stage runs on the build machine's own architecture: the static files
# are the same for every target platform.

# ---- Build: static files ----------------------------------------------------
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . ./
# Which build this is, the same values the server image gets. The web app reports
# them as its own and in /version.json.
ARG APP_VERSION=0.0.0-dev
ARG GIT_COMMIT=unknown
RUN BOARDCRAFT_VERSION="${APP_VERSION}" BOARDCRAFT_COMMIT="${GIT_COMMIT}" npm run build

# ---- Runtime ----------------------------------------------------------------
# Runs as a non-root user and listens on port 8080.
FROM nginxinc/nginx-unprivileged:1.30-alpine
USER root
RUN rm -rf /usr/share/nginx/html/*
USER 101
# Lets the configuration use the container's own DNS servers.
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
COPY --chmod=755 nginx/05-boardcraft-server-url.envsh /docker-entrypoint.d/
COPY nginx/default.conf.template /etc/nginx/templates/
COPY --from=build /build/dist/ /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=1s --retries=3 \
    CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/healthz"]
