FROM docker.io/library/node:24.24.0-bookworm-slim AS sources
RUN apt-get update \
    && apt-get install -y --no-install-recommends make unzip zip \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY .prettierrc ./
COPY ros-theme ros-theme
WORKDIR /src/ros-theme

FROM sources AS lint
RUN --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    npx --yes prettier@3.9.10 --check "src/**/*.{css,json}"

FROM sources AS compile
RUN make \
    && mkdir -p /out/ros-theme/dist \
    && cp dist/keycloak-ros-theme.jar /out/ros-theme/dist/

FROM compile AS test
RUN unzip -l dist/keycloak-ros-theme.jar \
    | grep -q META-INF/keycloak-themes.json

FROM scratch AS build
COPY --from=compile /out /
