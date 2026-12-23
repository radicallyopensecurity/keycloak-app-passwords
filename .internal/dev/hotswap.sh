#!/usr/bin/env bash

set -euo pipefail

MARK=target/.hotswap
[ -f "$MARK" ] || { echo "No $MARK: start make dev first" >&2; exit 1; }

mvn -q -B compile

mapfile -t CLASSES < <(find target/classes -name '*.class' -newer "$MARK")
if [ ${#CLASSES[@]} -eq 0 ]; then
  echo "Nothing changed since the last swap"
  exit 0
fi

COMMANDS=""
for CLASS in "${CLASSES[@]}"; do
  NAME="${CLASS#target/classes/}"
  NAME="${NAME%.class}"
  COMMANDS+="redefine ${NAME//\//.} $(pwd)/$CLASS"$'\n'
  echo "Swapping ${NAME//\//.}"
done

OUTPUT="$(printf '%sexit\n' "$COMMANDS" | jdb -attach localhost:8787 2>&1)"
if grep -qiE 'error|failed|exception|not (implemented|supported)' <<<"$OUTPUT"; then
  echo "$OUTPUT" >&2
  echo "Swap refused: a change beyond method bodies needs make dev again" >&2
  exit 1
fi

touch "$MARK"
echo "Swapped ${#CLASSES[@]} classes"
