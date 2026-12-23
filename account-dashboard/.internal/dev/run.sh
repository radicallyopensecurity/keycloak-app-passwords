#!/usr/bin/env bash

set -euo pipefail

CONSOLE_ADDONS_JAR="${CONSOLE_ADDONS_JAR:-$(pwd)/../console-addons/target/keycloak-console-addons-DEV.jar}"
DEV_THEME="$(pwd)/js/.dev/keycloak-account-dashboard-dev"

if [ ! -f "$CONSOLE_ADDONS_JAR" ]; then
  echo "No $CONSOLE_ADDONS_JAR: build console-addons first with make build-dev there, or set CONSOLE_ADDONS_JAR" >&2
  exit 1
fi
export CONSOLE_ADDONS_JAR

(cd js; npx vite build)
mvn clean package -Pdev
touch target/.hotswap

(cd js; npx init-dev-theme "$DEV_THEME" keycloak-account-dashboard)

trap 'kill $(jobs -p) 2>/dev/null; docker compose down' EXIT

(cd js; npx vite) &

(
  touch target/.hotswap-check
  while sleep 2; do
    if [ -n "$(find src/main/java -name '*.java' -newer target/.hotswap-check -print -quit)" ]; then
      touch target/.hotswap-check
      ../.internal/dev/hotswap.sh || true
    fi
  done
) &

docker compose -f docker-compose.yml ${COMPOSE_FILES:-} up keycloak
