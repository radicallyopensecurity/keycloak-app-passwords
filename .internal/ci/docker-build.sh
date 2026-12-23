#!/usr/bin/env bash

set -euo pipefail

COMPONENT=$1
STAGE=$2
shift 2

FLAGS=()
if [ -n "${ACTIONS_RUNTIME_TOKEN:-}" ]; then
  FLAGS+=(--cache-from "type=gha,scope=$COMPONENT" --cache-to "type=gha,mode=max,scope=$COMPONENT")
fi

docker build --target "$STAGE" -f "$COMPONENT/Dockerfile" "${FLAGS[@]}" "$@" .
