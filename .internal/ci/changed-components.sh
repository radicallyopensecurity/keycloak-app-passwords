#!/usr/bin/env bash

set -e

COMPONENTS=(console-addons-js console-addons app-passwords account-dashboard ros-theme)

for COMPONENT in "${COMPONENTS[@]}"; do
  NEXT="$(./.internal/ci/version-next.sh "$COMPONENT")"
  if [ -n "$NEXT" ]; then
    echo "$COMPONENT=$NEXT"
  fi
done
