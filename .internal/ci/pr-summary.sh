#!/usr/bin/env bash

set -euo pipefail

BASE=$1

AFFECTED="$(./.internal/ci/affected-components.sh "$BASE")"
MODIFIED="$(sed -n 's/^modified=//p' <<< "$AFFECTED")"
REBUILT="$(sed -n 's/^components=//p' <<< "$AFFECTED")"
RELEASES="$(./.internal/ci/changed-components.sh)"

list() {
  local items
  items="$(jq -r '.[] | "- `" + . + "`"' <<< "$1")"
  echo "${items:-- none}"
}

echo "<!-- keycloak-extensions-summary -->"
echo "### Components"
echo
echo "**Modified in this pull request**"
echo
list "$MODIFIED"
echo
echo "**Rebuilt and tested**"
echo
list "$REBUILT"
echo
echo "**Released when merged**"
echo
if [ -z "$RELEASES" ]; then
  echo "- none"
else
  while IFS='=' read -r COMPONENT VERSION; do
    echo "- \`$COMPONENT\` $VERSION"
  done <<< "$RELEASES"
fi
