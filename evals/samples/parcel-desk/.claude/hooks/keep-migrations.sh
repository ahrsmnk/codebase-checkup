#!/bin/sh
file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  */migrations/*)
    if [ -e "$file" ]; then
      echo "Files in migrations/ do not change after their release. Add a new one." >&2
      exit 1
    fi
    ;;
esac
exit 0
