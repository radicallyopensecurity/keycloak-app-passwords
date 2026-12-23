#!/usr/bin/env bash

set -euo pipefail

RELEASE_TAG=$1

git tag --points-at "refs/tags/$RELEASE_TAG" \
  | grep -E '^(console-addons|console-addons-js|app-passwords|account-dashboard|ros-theme)-[0-9]+\.[0-9]+\.[0-9]+$' \
  | jq -R . | jq -sc .
