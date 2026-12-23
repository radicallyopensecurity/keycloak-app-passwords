#!/usr/bin/env bash

set -euo pipefail

BASE="${1:-origin/main}"

if ! git rev-parse --verify --quiet "$BASE^{commit}" >/dev/null; then
  BASE="$(git rev-list --max-parents=0 HEAD | tail -1)"
  ALL=true
else
  ALL=false
fi

EXTENSIONS=(console-addons app-passwords account-dashboard addon-template)
COMPONENTS=(console-addons-js "${EXTENSIONS[@]}" ros-theme)

declare -A AFFECTED=()
declare -A MODIFIED=()

while IFS= read -r FILE; do
  if [[ " ${COMPONENTS[*]} " == *" ${FILE%%/*} "* ]] && [[ "$FILE" == */* ]]; then
    MODIFIED[${FILE%%/*}]=1
  fi
  case "$FILE" in
    console-addons-js/*)
      AFFECTED[console-addons-js]=1
      for EXTENSION in "${EXTENSIONS[@]}"; do
        AFFECTED[$EXTENSION]=1
      done
      ;;
    console-addons/*)
      for EXTENSION in "${EXTENSIONS[@]}"; do
        AFFECTED[$EXTENSION]=1
      done
      ;;
    ros-theme/*)
      AFFECTED[ros-theme]=1
      ;;
    */*)
      COMPONENT="${FILE%%/*}"
      if [[ " ${COMPONENTS[*]} " == *" $COMPONENT "* ]]; then
        AFFECTED[$COMPONENT]=1
      else
        ALL=true
      fi
      ;;
    *)
      ALL=true
      ;;
  esac
done < <(git diff --name-only "$BASE"...HEAD)

if [ "$ALL" = true ]; then
  for COMPONENT in "${COMPONENTS[@]}"; do
    AFFECTED[$COMPONENT]=1
  done
fi

LIST=()
E2E=()
CHANGED=()
for COMPONENT in "${COMPONENTS[@]}"; do
  if [ -n "${MODIFIED[$COMPONENT]:-}" ]; then
    CHANGED+=("$COMPONENT")
  fi
  if [ -n "${AFFECTED[$COMPONENT]:-}" ]; then
    LIST+=("$COMPONENT")
    if [ -d "$COMPONENT/e2e" ]; then
      E2E+=("$COMPONENT")
    fi
  fi
done

to_json() {
  if [ $# -eq 0 ]; then
    echo '[]'
  else
    printf '%s\n' "$@" | jq -R . | jq -sc .
  fi
}

echo "modified=$(to_json "${CHANGED[@]}")"
echo "components=$(to_json "${LIST[@]}")"
echo "e2e=$(to_json "${E2E[@]}")"
