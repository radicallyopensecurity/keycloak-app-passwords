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
COPY console-addons/js/package.json console-addons/js/package-lock.json \
    console-addons/js/
RUN --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    cd console-addons/js && npm ci
COPY pom.xml ./
COPY console-addons/pom.xml console-addons/
COPY app-passwords/pom.xml app-passwords/
COPY account-dashboard/pom.xml account-dashboard/
COPY addon-template/pom.xml addon-template/
COPY console-addons console-addons

FROM sources AS lint
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    cd console-addons/js \
    && ../../console-addons-js/node_modules/.bin/prettier --check src \
    && npx tsc --noEmit -p . \
    && cd /src && mvn -B -q -pl console-addons spotless:check

FROM sources AS compile
ARG REVISION=0.0.0-SNAPSHOT
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    ref="console-addons-$REVISION" \
    && if [ "$REVISION" = 0.0.0-SNAPSHOT ]; then ref=main; fi \
    && export CONSOLE_ADDONS_SOURCE_REF="$ref" \
    && (cd console-addons/js && npm run build) \
    && mvn -B -q -pl console-addons -Drevision="$REVISION" package -DskipTests \
    && mkdir -p /out/console-addons/target \
    && cp console-addons/target/keycloak-console-addons-*.jar \
        /out/console-addons/target/

FROM sources AS test
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    mvn -B -ntp -pl console-addons verify

FROM scratch AS build
COPY --from=compile /out /

FROM sources AS compile-dev
ARG EXAMPLES=false
RUN --mount=type=cache,target=/root/.m2,id=m2,sharing=locked \
    --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    export CONSOLE_ADDONS_SOURCE_REF=main \
    && (cd console-addons/js && npm run build) \
    && mkdir -p /out/console-addons/target /out/console-addons/examples/target \
    && if [ "$EXAMPLES" = true ]; then \
        (cd /src/console-addons && ./.internal/ci/build-examples.sh) \
        && cp console-addons/examples/target/*.jar \
            /out/console-addons/examples/target/; \
    fi \
    && mvn -B -q -pl console-addons -Pdev package -DskipTests \
    && cp console-addons/target/keycloak-console-addons-DEV.jar \
        /out/console-addons/target/

FROM scratch AS build-dev
COPY --from=compile-dev /out /

FROM docker.io/cypress/included:16.7.0 AS e2e
WORKDIR /e2e
COPY console-addons/e2e/package.json console-addons/e2e/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    CYPRESS_INSTALL_BINARY=0 npm ci
COPY console-addons/e2e ./
ENTRYPOINT ["npm", "test", "--"]
