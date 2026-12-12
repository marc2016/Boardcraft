# syntax=docker/dockerfile:1

# The server image: the Spring Boot application with the API, the health endpoint
# and the database migrations. The web app is delivered by the frontend image.
#
# Build context: this folder (backend/).

# The build stage runs on the build machine's own architecture: the jar is the
# same for every target platform, so only the small runtime stage has to be built
# per architecture.

# ---- Build: the jar ---------------------------------------------------------
FROM --platform=$BUILDPLATFORM eclipse-temurin:25-jdk AS build
WORKDIR /build
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
# Downloads dependencies in a layer of its own, so it is reused until pom.xml changes.
RUN ./mvnw --batch-mode --quiet dependency:go-offline
COPY src/ src/
COPY docker/HealthCheck.java ./
# Tests are not run here; CI runs them before the image is built.
ARG APP_VERSION=0.0.0-dev
ARG GIT_COMMIT=unknown
RUN ./mvnw --batch-mode --quiet package -DskipTests "-Drevision=${APP_VERSION}" "-Dgit.commit=${GIT_COMMIT}" \
    && java -Djarmode=tools -jar target/boardcraft.jar extract --layers --destination extracted \
    && javac -d healthcheck HealthCheck.java

# ---- Runtime ----------------------------------------------------------------
FROM eclipse-temurin:25-jre
# The folder for uploaded images belongs to the user, so that a new volume mounted
# there is writable.
RUN groupadd --system --gid 10001 boardcraft \
    && useradd --system --uid 10001 --gid boardcraft --no-create-home --shell /usr/sbin/nologin boardcraft \
    && mkdir -p /var/lib/boardcraft/files \
    && chown -R 10001:10001 /var/lib/boardcraft
WORKDIR /app
# Ordered from rarely to frequently changing, so that most layers are reused between releases.
COPY --from=build /build/extracted/dependencies/ ./
COPY --from=build /build/extracted/spring-boot-loader/ ./
COPY --from=build /build/extracted/snapshot-dependencies/ ./
COPY --from=build /build/healthcheck/ ./healthcheck/
COPY --from=build /build/extracted/application/ ./
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s --retries=3 \
    CMD ["java", "-XX:TieredStopAtLevel=1", "-cp", "/app/healthcheck", "HealthCheck"]
ENTRYPOINT ["java", "-jar", "boardcraft.jar"]
