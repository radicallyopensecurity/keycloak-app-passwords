#!/usr/bin/env bash

set -e

VERSION=${1:-$CZ_PRE_NEW_VERSION}

if [ -z "$VERSION" ]; then
  echo "badges-update.sh: no version given" >&2
  exit 1
fi

ROOT="$(git rev-parse --show-toplevel)"
KEYCLOAK=$(sed -n 's|.*<keycloak.version>\(.*\)</keycloak.version>.*|\1|p' "$ROOT/pom.xml")
JAVA=$(sed -n 's|.*<maven.compiler.target>\(.*\)</maven.compiler.target>.*|\1|p' "$ROOT/pom.xml")
NODE=$(sed -n "s|.*node-version: '\(.*\)'|\1|p" "$ROOT/.github/actions/setup-node/action.yml")

for name in KEYCLOAK JAVA NODE; do
  if [ -z "${!name}" ]; then
    echo "badges-update.sh: no $name version found" >&2
    exit 1
  fi
done

KEYCLOAK_MINOR=$(echo "$KEYCLOAK" | cut -d. -f1-2)

sed -i \
  -e "s|\[!\[Version [^]]*\](https://img.shields.io/badge/Version-[^-]*-|[![Version $VERSION](https://img.shields.io/badge/Version-$VERSION-|I" \
  -e "s|\[!\[Java [^]]*\](https://img.shields.io/badge/Java-[^-]*-|[![Java $JAVA](https://img.shields.io/badge/Java-$JAVA-|I" \
  -e "s|adoptium.net/temurin/releases/?version=[0-9]*|adoptium.net/temurin/releases/?version=$JAVA|" \
  -e "s|\[!\[Node [^]]*\](https://img.shields.io/badge/Node-[^-]*-|[![Node $NODE](https://img.shields.io/badge/Node-$NODE-|I" \
  -e "s|nodejs.org/en/download/archive/v[0-9]*|nodejs.org/en/download/archive/v$NODE|" \
  -e "s|\[!\[Keycloak [^]]*\](https://img.shields.io/badge/Keycloak-[^-]*-|[![Keycloak $KEYCLOAK_MINOR](https://img.shields.io/badge/Keycloak-$KEYCLOAK_MINOR-|I" \
  -e "s|keycloak.org/archive/downloads-[^)]*\.html|keycloak.org/archive/downloads-$KEYCLOAK.html|" \
  README.md
