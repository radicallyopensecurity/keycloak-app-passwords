#!/usr/bin/env bash

set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

PLANNED="$(./.internal/ci/changed-components.sh)"

if [ -z "$PLANNED" ]; then
  echo "release-commit.sh: nothing to release" >&2
  exit 0
fi

MESSAGE="bump: release new versions"$'\n'
TAGS=()

while IFS='=' read -r COMPONENT VERSION; do
  (
    cd "$COMPONENT"
    CURRENT="$(cz version -p)"
    if [ "$CURRENT" = "$VERSION" ]; then
      # The initial JAR versions are already configured. Commitizen rejects a zero bump.
      ../.internal/ci/badges-update.sh "$VERSION"
    else
      cz bump --files-only --yes "$VERSION"
    fi
    # The template displays bare versions, so incremental matching cannot find prefixed tags.
    cz changelog --unreleased-version "$COMPONENT-$VERSION"
  ) >&2
  git add -- "$COMPONENT"
  MESSAGE+=$'\n'"- $COMPONENT -> $VERSION"
  TAGS+=("$COMPONENT-$VERSION")
done <<< "$PLANNED"

git commit --quiet -m "$MESSAGE"

DATE="$(date -u +%Y-%m-%d)"
RELEASE_TAG="release-$DATE"
N=2
while git rev-parse --verify --quiet "refs/tags/$RELEASE_TAG" >/dev/null; do
  RELEASE_TAG="release-$DATE-$N"
  N=$((N + 1))
done

for TAG in "${TAGS[@]}" "$RELEASE_TAG"; do
  git tag "$TAG"
done

printf '%s\n' "${TAGS[@]}" "$RELEASE_TAG"
