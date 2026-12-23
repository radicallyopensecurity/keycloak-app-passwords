#!/usr/bin/env bash

set -euo pipefail

if [ -z "${DEPLOY_KEY:-}" ]; then
  echo "version-push.sh: no DEPLOY_KEY" >&2
  exit 1
fi

KEY="$(mktemp)"
KNOWN_HOSTS="$(mktemp)"
trap 'rm -f "$KEY" "$KNOWN_HOSTS"' EXIT

printf '%s\n' "$DEPLOY_KEY" > "$KEY"
curl -fsSL https://api.github.com/meta | jq -r '.ssh_keys[] | "github.com " + .' > "$KNOWN_HOSTS"

export GIT_SSH_COMMAND="ssh -i $KEY -o IdentitiesOnly=yes -o UserKnownHostsFile=$KNOWN_HOSTS"

REMOTE="git@github.com:$GITHUB_REPOSITORY.git"

# Commit and component tags must land together. Push the workflow trigger separately.
RELEASE_TAG="${!#}"
[[ "$RELEASE_TAG" == release-* ]] || exit 1
COMPONENT_REFS=()
for TAG in "${@:1:$#-1}"; do
  COMPONENT_REFS+=("refs/tags/$TAG")
done
git push --atomic "$REMOTE" HEAD:refs/heads/main "${COMPONENT_REFS[@]}"
git push "$REMOTE" "refs/tags/$RELEASE_TAG"
