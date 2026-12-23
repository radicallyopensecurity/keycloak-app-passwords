#!/usr/bin/env bash

set -euo pipefail

COMPONENT=$1
STAGE=$2
shift 2

FLAGS=()
if [ -n "${DOCKER_LAYER_CACHE:-}" ]; then
  # Share blobs across stages and discard layers no longer referenced by any tag.
  TAG="$COMPONENT-$STAGE"
  if [ -f "$DOCKER_LAYER_CACHE/index.json" ] && grep -Fq "\"$TAG\"" "$DOCKER_LAYER_CACHE/index.json"; then
    FLAGS+=(--cache-from "type=local,src=$DOCKER_LAYER_CACHE,tag=$TAG")
  fi
  FLAGS+=(--cache-to "type=local,dest=$DOCKER_LAYER_CACHE,tag=$TAG,mode=max,reset=true")
fi

docker buildx build --target "$STAGE" -f "$COMPONENT/Dockerfile" "${FLAGS[@]}" "$@" .
