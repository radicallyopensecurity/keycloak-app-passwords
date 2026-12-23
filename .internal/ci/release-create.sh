#!/usr/bin/env bash

set -eo pipefail

TAG=$1
shift

if [[ ! "$TAG" =~ ^([a-z-]+)-([0-9]+\.[0-9]+\.[0-9]+)$ ]]; then
  echo "release-create.sh: $TAG is not a component-version tag" >&2
  exit 1
fi

COMPONENT="${BASH_REMATCH[1]}"
VERSION="${BASH_REMATCH[2]}"

if gh release view "$TAG" >/dev/null 2>&1; then
  echo "release-create.sh: release $TAG already exists"
  if [ $# -gt 0 ]; then
    gh release upload "$TAG" "$@" --clobber
  fi
  exit 0
fi

NOTES=$(mktemp)
trap 'rm -f "$NOTES"' EXIT

(cd "$COMPONENT"; cz changelog "$VERSION" --dry-run) \
  | sed '/^## /d' \
  | sed '/./,$!d' > "$NOTES"

gh release create "$TAG" "$@" --title "$COMPONENT $VERSION" --notes-file "$NOTES" --verify-tag
