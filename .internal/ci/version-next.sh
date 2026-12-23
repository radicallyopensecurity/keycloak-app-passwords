#!/usr/bin/env bash

set -e

cd "$1"

NO_COMMITS_FOUND=3
NO_INCREMENT=21

STATUS=0
cz bump --get-next --yes || STATUS=$?

case "$STATUS" in
  0 | "$NO_COMMITS_FOUND" | "$NO_INCREMENT") exit 0 ;;
  *) exit "$STATUS" ;;
esac
