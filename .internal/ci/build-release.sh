#!/usr/bin/env bash

set -euo pipefail

COMPONENT=$1
VERSION=$2

mkdir -p release

case "$COMPONENT" in
  console-addons | app-passwords | account-dashboard)
    ./.internal/ci/docker-build.sh "$COMPONENT" build --build-arg REVISION="$VERSION" --output type=local,dest=release-out
    cp "release-out/$COMPONENT/target/keycloak-$COMPONENT-$VERSION.jar" release/
    ;;
  ros-theme)
    ./.internal/ci/docker-build.sh ros-theme build --output type=local,dest=release-out
    cp release-out/ros-theme/dist/keycloak-ros-theme.jar "release/keycloak-ros-theme-$VERSION.jar"
    ;;
  *)
    echo "build-release.sh: no jar for $COMPONENT" >&2
    exit 1
    ;;
esac
