#!/usr/bin/env bash

set -euo pipefail

VERSION=$1

cd console-addons-js

if npm view "@radicallyopensecurity/keycloak-console-addons@$VERSION" version >/dev/null 2>&1; then
  echo "publish-package.sh: $VERSION is already published"
  exit 0
fi

npm ci --ignore-scripts
npm version "$VERSION" --no-git-tag-version --allow-same-version
npm publish --access public --provenance
