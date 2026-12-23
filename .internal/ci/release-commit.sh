#!/usr/bin/env bash

set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

mapfile -t RELEASES < <(./.internal/ci/changed-components.sh)

if [ "${#RELEASES[@]}" -eq 0 ]; then
  echo "release-commit.sh: nothing to release" >&2
  exit 0
fi

MESSAGE="bump: release new versions"$'\n'
TAGS=()

for RELEASE in "${RELEASES[@]}"; do
  COMPONENT="${RELEASE%%=*}"
  VERSION="${RELEASE#*=}"
  (cd "$COMPONENT"; cz bump --files-only --yes "$VERSION" >&2)
  MESSAGE+=$'\n'"- $COMPONENT -> $VERSION"
  TAGS+=("$COMPONENT-$VERSION")
done

git add -A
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
