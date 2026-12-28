---
detect: CLAUDE.md, .claude/, .mcp.json, .claude-plugin/, or claude in a pipeline. Only for the scope ai-setup
---

# Claude Code

Use this file only with the area `ai-setup`. The behavior changes often: check a point in the documentation at `code.claude.com/docs` before it becomes a finding.

- **Hooks**: only the exit code 2 blocks, or a JSON answer that denies. Another code is an error that does not block, and the action continues. A hook after the tool cannot stop what the tool did. The input is JSON on the standard input. The guard for `Edit|Write` does not see a change through `Bash`.
- **Hooks and the shell**: `file_path`, `command`, and the text of the prompt come from the model or from a person. Look for these values in `sh -c`, `eval`, or without quotes.
- **Matchers**: a wrong name of a tool matches nothing, without an error. The name is case-sensitive. A server for tools needs its full form, `mcp__<server>__.*`.
- **Permissions**: the order is deny, ask, allow. A deny for one form of a command does not stop another form: a script behind an `npm run` name can also start directly, and an option can stand before the subcommand. A deny for reading a file covers the file tools, not each program in the shell. `Bash(git *)` includes `git push --force`. `Bash(ls*)` without the space also permits other programs that start with `ls`.
- **Settings in the project**: some take effect only after a person trusts the folder, and some modes do nothing from a project file. Check before you write that a setting is dangerous. `settings.local.json` is personal and must not be in the repository.
- **`claude -p`** in a script or a pipeline shows no question for trust or for servers. With `--dangerously-skip-permissions` or `--permission-mode bypassPermissions`, nothing asks.
- **Rules**: `CLAUDE.md`, its imports with `@path`, and files in `.claude/rules/` without `paths` load in each session. An import is not cheaper than the text itself. A rule with `paths` and a `CLAUDE.md` in a subfolder load only for these files. Compare the size with the current recommendation of the documentation.
- **Skills**: the description is always in the context, the body only on use. A skill with an effect outside (release, message, delete) needs `disable-model-invocation: true` when only a person may start it. `allowed-tools` gives rights without a question; it does not remove the others. A command in the form `` !`command` `` runs before the model sees the text.
- **Servers in `.mcp.json`**: secrets belong in `${VARIABLE}`. A server that starts with a package without a fixed version can change without a review.
