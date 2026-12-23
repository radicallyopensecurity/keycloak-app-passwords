#!/usr/bin/env bash

set -euo pipefail

KEEP_INSTALLED=false
if [ "${1:-}" = "--keep-installed" ]; then
  KEEP_INSTALLED=true
fi

mkdir -p examples/target
rm -f examples/target/*.jar

for EXAMPLE in react-shared react-bundled vue; do
  if [ "$KEEP_INSTALLED" = false ] || [ ! -e "examples/$EXAMPLE/node_modules/@radicallyopensecurity/keycloak-console-addons/package.json" ]; then
    (cd "examples/$EXAMPLE"; npm ci)
  fi
  (cd "examples/$EXAMPLE"; npm run build)
  (cd "examples/$EXAMPLE/resources"; zip -qr "../../target/example-$EXAMPLE.jar" .)
done

(cd examples/css-only; zip -qr ../target/example-css-only.jar .)

ls examples/target
