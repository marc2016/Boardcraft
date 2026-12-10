# syntax=docker/dockerfile:1

# The two build stages run on the build machine's own architecture: their output
# (static files and a jar) is the same for every target platform, so only the
# small runtime stage has to be built per architecture.

# ---- Frontend: static files -------------------------------------------------
FROM --platform=$BUILDPLATFORM node:24-alpine AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- Backend: jar with the frontend inside ----------------------------------
FROM --platform=$BUILDPLATFORM eclipse-temurin:25-jdk AS backend
WORKDIR /build
COPY backend/.mvn/ .mvn/
COPY backend/mvnw backend/pom.xml ./
# Downloads dependencies in a layer of its own, so it is reused until pom.xml changes.
RUN ./mvnw --batch-mode --quiet dependency:go-offline
COPY backend/src/ src/
COPY --from=frontend /build/dist/ src/main/resources/static/
COPY docker/HealthCheck.java ./
# Tests are not run here; CI runs them before the image is built.
ARG APP_VERSION=0.0.0-dev
ARG GIT_COMMIT=unknown
RUN ./mvnw --batch-mode --quiet package -DskipTests "-Drevision=${APP_VERSION}" "-Dgit.commit=${GIT_COMMIT}" \
    && java -Djarmode=tools -jar target/boardcraft.jar extract --layers --destination extracted \
    && javac -d healthcheck HealthCheck.java

# ---- Runtime ----------------------------------------------------------------
FROM eclipse-temurin:25-jre
RUN groupadd --system --gid 10001 boardcraft \
    && useradd --system --uid 10001 --gid boardcraft --no-create-home --shell /usr/sbin/nologin boardcraft
WORKDIR /app
# Ordered from rarely to frequently changing, so that most layers are reused between releases.
COPY --from=backend /build/extracted/dependencies/ ./
COPY --from=backend /build/extracted/spring-boot-loader/ ./
COPY --from=backend /build/extracted/snapshot-dependencies/ ./
COPY --from=backend /build/healthcheck/ ./healthcheck/
COPY --from=backend /build/extracted/application/ ./
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s --retries=3 \
    CMD ["java", "-XX:TieredStopAtLevel=1", "-cp", "/app/healthcheck", "HealthCheck"]
ENTRYPOINT ["java", "-jar", "boardcraft.jar"]
