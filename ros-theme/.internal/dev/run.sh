#!/usr/bin/env bash

set -euo pipefail

CONSOLE_ADDONS_JAR="${CONSOLE_ADDONS_JAR:-$(pwd)/../console-addons/target/keycloak-console-addons-DEV.jar}"
if [ ! -f "$CONSOLE_ADDONS_JAR" ]; then
  echo "No $CONSOLE_ADDONS_JAR: build console-addons first with make build-dev there, or set CONSOLE_ADDONS_JAR" >&2
  exit 1
fi
export CONSOLE_ADDONS_JAR

make build

trap 'kill $(jobs -p) 2>/dev/null; docker compose down' EXIT

./.internal/build/watch.sh &

docker compose up
