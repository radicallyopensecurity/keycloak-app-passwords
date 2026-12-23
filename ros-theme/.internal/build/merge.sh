#!/usr/bin/env bash

SHARED_DIR="./src/shared"
THEME="$SHARED_DIR/styles/theme.css"
MERGE_SCRIPT="./.internal/build/merge-css.sh"
DIST_DIR="./dist/keycloak-ros-theme"
FILE_NAME="ros.css"

MERGED_CSS="$("$MERGE_SCRIPT" "$THEME")"
WELCOME_CSS="$("$MERGE_SCRIPT" "$SHARED_DIR/styles/welcome.css")"
LOGIN_CSS="$("$MERGE_SCRIPT" "$SHARED_DIR/styles/login.css")"

find "$DIST_DIR" -mindepth 1 -maxdepth 1 -type d | while read -r THEME_DIR; do
  RESOURCE_DIR="$THEME_DIR/resources"
  CSS_DIR="$RESOURCE_DIR/css"

  CSS="$MERGED_CSS"
  if [[ "${THEME_DIR##*/}" == welcome ]]; then
    CSS="$WELCOME_CSS"
  elif [[ "${THEME_DIR##*/}" == login ]]; then
    CSS="$LOGIN_CSS"
  fi
  HASH="$(printf "%s" "$CSS" | sha256sum | cut -c1-12)"

  mkdir -p "$CSS_DIR"
  echo "Writing to $CSS_DIR/$FILE_NAME"
  printf "%s" "$CSS" >"$CSS_DIR/$FILE_NAME"
  sed -i "s|css/$FILE_NAME|css/$FILE_NAME?v=$HASH|" "$THEME_DIR/theme.properties"

  cp "$SHARED_DIR/images/"* "$RESOURCE_DIR"
done
