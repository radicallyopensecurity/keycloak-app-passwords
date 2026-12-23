#!/usr/bin/env bash

set -euo pipefail

VERSION=$1

cd console-addons-js

if [ "$(node -p "require('./package.json').version")" != "$VERSION" ]; then
  echo "publish-package.sh: package version does not match tag $VERSION" >&2
  exit 1
fi

# This package already exists. Fail on registry errors instead of attempting a blind publish.
VERSIONS="$(npm view @radicallyopensecurity/keycloak-console-addons versions --json)"
if jq -e --arg version "$VERSION" 'index($version) != null' <<< "$VERSIONS" >/dev/null; then
  echo "publish-package.sh: $VERSION is already published"
  exit 0
fi

npm ci --ignore-scripts
npm publish --access public --provenance
