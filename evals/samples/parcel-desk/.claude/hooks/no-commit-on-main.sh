#!/bin/sh
command=$(jq -r '.tool_input.command // empty')
case "$command" in
  *"git commit"*)
    if [ "$(git -C "$CLAUDE_PROJECT_DIR" branch --show-current)" = "main" ]; then
      echo "Make a branch first." >&2
      exit 2
    fi
    ;;
esac
exit 0
