#!/usr/bin/env bash

set -euo pipefail

DEV="$(pwd)/js/.dev"
DEV_THEME="$DEV/keycloak-console-addons-dev"
DEV_OUT="$DEV/out"
EXAMPLE_THEME="$DEV/example-css-only-dev"
EXAMPLES=(react-shared react-bundled vue)

declare -A PORTS=([react-shared]=5173 [react-bundled]=5174 [vue]=5175)

./.internal/prod/build-js.sh
mvn clean package -Pdev
touch target/.hotswap

./.internal/ci/build-examples.sh --keep-installed

mkdir -p "$DEV_OUT"
DEV_SERVERS=()
for EXAMPLE in "${EXAMPLES[@]}"; do
  DEV_SERVERS+=("example-$EXAMPLE=http://localhost:${PORTS[$EXAMPLE]}")
done
node ../console-addons-js/dist/bin/init-dev-theme.js "$DEV_THEME" "${DEV_SERVERS[@]}"
for TYPE in account admin; do
  mkdir -p "$DEV_THEME/$TYPE/resources/console-addons"

  mkdir -p "$EXAMPLE_THEME/$TYPE/resources/css"
  printf 'parent=keycloak-console-addons-dev\nstyles=css/example-css-only.css\n' > "$EXAMPLE_THEME/$TYPE/theme.properties"
done

trap 'kill $(jobs -p) 2>/dev/null; docker compose down' EXIT

(cd js; CONSOLE_ADDONS_OUT="$DEV_OUT" npm run watch) &
(cd ../console-addons-js; npx tsc -p tsconfig.lib.json --watch --preserveWatchOutput > /dev/null) &
for EXAMPLE in "${EXAMPLES[@]}"; do
  (cd "examples/$EXAMPLE"; npx vite --clearScreen false) &
done

(
  touch target/.hotswap-check
  while sleep 2; do
    if [ -n "$(find src/main/java -name '*.java' -newer target/.hotswap-check -print -quit)" ]; then
      touch target/.hotswap-check
      ../.internal/dev/hotswap.sh || true
    fi
  done
) &

docker compose -f docker-compose.yml ${COMPOSE_FILES:-} up
