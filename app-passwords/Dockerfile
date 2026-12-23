FROM docker.io/library/node:24.24.0-bookworm-slim AS node

FROM docker.io/library/maven:3.10.3-eclipse-temurin-21 AS toolchain
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx \
    && apt-get update \
    && apt-get install -y --no-install-recommends zip \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src

FROM toolchain AS package
COPY .prettierrc ./
COPY console-addons-js/package.json console-addons-js/package-lock.json \
    console-addons-js/
RUN --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    cd console-addons-js && npm ci --ignore-scripts
COPY console-addons-js console-addons-js
RUN cd console-addons-js && npm run build

FROM package AS sources
COPY app-passwords/js/package.json app-passwords/js/package-lock.json \
    app-passwords/js/
RUN --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    cd app-passwords/js && npm ci
COPY pom.xml ./
COPY console-addons/pom.xml console-addons/
COPY app-passwords/pom.xml app-passwords/
COPY account-dashboard/pom.xml account-dashboard/
COPY addon-template/pom.xml addon-template/
COPY app-passwords app-passwords

FROM sources AS lint
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    cd app-passwords/js \
    && npx prettier --check . \
    && npx tsc --noEmit -p . \
    && cd /src && mvn -B -q -pl app-passwords spotless:check

FROM sources AS compile
ARG REVISION=0.0.0-SNAPSHOT
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    ref="app-passwords-$REVISION" \
    && if [ "$REVISION" = 0.0.0-SNAPSHOT ]; then ref=main; fi \
    && export CONSOLE_ADDONS_SOURCE_REF="$ref" \
    && (cd app-passwords/js && npm run build) \
    && mvn -B -q -pl app-passwords -Drevision="$REVISION" package -DskipTests \
    && mkdir -p /out/app-passwords/target \
    && cp app-passwords/target/keycloak-app-passwords-*.jar \
        /out/app-passwords/target/

FROM sources AS test
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    mvn -B -ntp -pl app-passwords verify

FROM scratch AS build
COPY --from=compile /out /

FROM sources AS compile-dev
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    export CONSOLE_ADDONS_SOURCE_REF=main \
    && (cd app-passwords/js && npm run build) \
    && mvn -B -q -pl app-passwords -Pdev package -DskipTests \
    && mkdir -p /out/app-passwords/target \
    && cp app-passwords/target/keycloak-app-passwords-DEV.jar /out/app-passwords/target/

FROM scratch AS build-dev
COPY --from=compile-dev /out /

FROM docker.io/cypress/included:16.6.0 AS e2e
WORKDIR /e2e
COPY app-passwords/e2e/package.json app-passwords/e2e/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    CYPRESS_INSTALL_BINARY=0 npm ci
COPY app-passwords/e2e ./
ENTRYPOINT ["npm", "test", "--"]
