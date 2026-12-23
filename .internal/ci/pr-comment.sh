#!/usr/bin/env bash

set -euo pipefail

PR=$1
BODY_FILE=$2

COMMENT_ID="$(
  gh api --paginate "repos/$GITHUB_REPOSITORY/issues/$PR/comments" \
    --jq '[.[] | select(.user.login == "github-actions[bot]")] | first | .id // empty'
)"

if [ -n "$COMMENT_ID" ]; then
  gh api --method PATCH "repos/$GITHUB_REPOSITORY/issues/comments/$COMMENT_ID" -F "body=@$BODY_FILE" >/dev/null
else
  gh api --method POST "repos/$GITHUB_REPOSITORY/issues/$PR/comments" -F "body=@$BODY_FILE" >/dev/null
fi
