#!/usr/bin/env bash

set -euo pipefail

COMPONENT=$1
ROOT="$(git rev-parse --show-toplevel)"
REPOSITORY="${GITHUB_REPOSITORY:-radicallyopensecurity/keycloak-extensions}"

cd "$ROOT"

if [ -z "${KEYCLOAK_VERSION:-}" ]; then
  KEYCLOAK_VERSION="$(sed -n 's|.*<keycloak.version>\(.*\)</keycloak.version>.*|\1|p' pom.xml)"
fi
export KEYCLOAK_VERSION

version_of() {
  local var
  var="$(echo "$1" | tr 'a-z-' 'A-Z_')_VERSION"
  echo "${!var:-}"
}

build_jar() {
  local args=()
  if [ "$1" = console-addons ] && [ "$COMPONENT" = console-addons ]; then
    args+=(--build-arg EXAMPLES=true)
  fi
  ./.internal/ci/docker-build.sh "$1" build-dev "${args[@]}" --output type=local,dest=.
}

provide_jar() {
  local name=$1
  local version
  version="$(version_of "$name")"
  if [ -n "$version" ]; then
    mkdir -p "$name/target"
    curl --fail --silent --show-error --location \
      -o "$name/target/keycloak-$name-DEV.jar" \
      "https://github.com/$REPOSITORY/releases/download/$name-$version/keycloak-$name-$version.jar"
  elif [ "$name" != console-addons ]; then
    build_jar "$name"
  fi
}

build_jar console-addons
provide_jar console-addons
if [ "$COMPONENT" != console-addons ]; then
  provide_jar "$COMPONENT"
fi

IMAGE="keycloak-extensions-$COMPONENT-e2e"
./.internal/ci/docker-build.sh "$COMPONENT" e2e --load -t "$IMAGE"

cd "$COMPONENT/e2e"
trap 'docker compose down --volumes' EXIT
docker compose up -d

for FILE in realms/*-realm.json; do
  REALM="$(basename "$FILE" -realm.json)"
  for ATTEMPT in $(seq 120); do
    if curl -sf -o /dev/null "http://localhost:8080/realms/$REALM"; then
      break
    fi
    if [ "$ATTEMPT" -eq 120 ]; then
      echo "e2e.sh: Keycloak did not serve realm $REALM" >&2
      exit 1
    fi
    sleep 2
  done
done

docker run --rm --network host -v "$PWD/screenshots:/e2e/screenshots" "$IMAGE"
