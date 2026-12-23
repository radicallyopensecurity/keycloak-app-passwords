#!/usr/bin/env bash

set -e

BASE="${1:-origin/main}"

if ! git rev-parse --verify --quiet "$BASE^{commit}" >/dev/null; then
  BASE="HEAD^"
fi

if [ -z "$(git rev-list "$BASE"..HEAD)" ]; then
  echo "No commits since $BASE."
  exit 0
fi

cd "$(git rev-parse --show-toplevel)/console-addons"
cz check --rev-range "$BASE"..HEAD
