#!/bin/sh
file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  *.js) cd "$CLAUDE_PROJECT_DIR" && sh -c "npm run --silent format -- $file" ;;
esac
exit 0
