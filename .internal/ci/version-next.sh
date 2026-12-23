#!/usr/bin/env bash

set -e

COMPONENT=$1
cd "$COMPONENT"

# Bare 1.x tags belong to the old repository. Start each component independently.
TAGS="$(git tag --list "$COMPONENT-[0-9]*")"
if [ -z "$TAGS" ]; then
  case "$COMPONENT" in
    console-addons-js) echo 1.0.0 ;;
    *) cz version -p ;;
  esac
  exit 0
fi

NO_COMMITS_FOUND=3
NO_INCREMENT=21

STATUS=0
cz bump --get-next --yes || STATUS=$?

case "$STATUS" in
  0 | "$NO_COMMITS_FOUND" | "$NO_INCREMENT") exit 0 ;;
  *) exit "$STATUS" ;;
esac
