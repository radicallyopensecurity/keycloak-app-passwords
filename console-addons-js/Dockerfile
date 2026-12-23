FROM docker.io/library/node:24.21.0-bookworm-slim AS sources
WORKDIR /src
COPY .prettierrc ./
COPY console-addons-js/package.json console-addons-js/package-lock.json \
    console-addons-js/
WORKDIR /src/console-addons-js
RUN --mount=type=cache,target=/root/.npm,id=npm,sharing=locked \
    npm ci --ignore-scripts
COPY console-addons-js ./

FROM sources AS lint
RUN npx prettier --check . \
    && npx tsc --noEmit -p tsconfig.lib.json

FROM sources AS compile
RUN mkdir -p /out/console-addons-js \
    && npm run build \
    && npm pack --ignore-scripts --pack-destination /out/console-addons-js

FROM compile AS test
RUN test -f dist/index.js \
    && node -e "require('./package.json')"

FROM scratch AS build
COPY --from=compile /out /
