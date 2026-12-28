# Secrets in git

For the audit `secrets`, and for the same search in a full audit. It looks for passwords, keys, and tokens in all commits. A deleted file is still in the history, and each person with a copy of the repository can read it.

## The audit `secrets`

It starts no reviewer and no skeptic, installs no packages, and runs no code of the project. `thorough` changes nothing here: say so if the user wrote it.

1. **The tool.** Do this before anything else:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/secrets.mjs" check
   ```

   This audit needs `gitleaks`. If it is not installed, ask the user, with the question tool if you have it: install it now with the command that the script prints, or let the user install it. Install it only after a yes, then run `check` again. Without a yes, or if nobody can answer, give the command and stop. Never replace the tool with your own search.
2. **The repositories.** See "A folder with several repositories" in `SKILL.md`, with one difference: take **all** repositories in the list, also when they do not belong together. Ask first only if there are more than 20. Paths in the arguments are searched too.
3. **The copy.** Run `prepare-copy.mjs create` as in step 1 of `SKILL.md`. The output folder is `secrets/` in the folder that step 1 gives, for example `audit/secrets/`. A `PLAN.md` in it makes this run a re-audit: after "Judge", do steps 1 to 4 and 7 to 9 of `reaudit.md` for this folder only.
4. Do "Search" and "Judge".
5. **Write** as step 7 of `SKILL.md` says, with these differences:
   - After the date line and an empty line, `README.md` has the line `**Covers only**: the secrets in git`.
   - The table "Areas" has one row, "Security", with `Partly` and the note "Only the secrets in git".
   - Without a finding, `FINDINGS.md` has the line `No finding.`, and "What to do first" is `None.`
   - "Not checked" says that the code was not audited, and names each gap from "Search".
   - `DETAILS.md` has a table with each repository, its commits, and the numbers of secrets in the current code and only in the history.
6. **Tell the user**, in at most 15 lines: the number of real secrets for each repository, which ones to replace first, and what was not searched.

## Search

```bash
node "${CLAUDE_SKILL_DIR}/scripts/secrets.mjs" scan <work folder> [--pull-requests]
```

It searches each repository of the copy: all branches, tags, and stashes that are on this computer. It writes `measurements/secrets.json` and prints the numbers. Neither has a value.

- **Never look at a value.** Do not open the file at the place of a secret, do not run `git show` or `git log -p` on it, and do not run `gitleaks` by hand. The file has what you need: the kind, the text around it, the places, and if the current code still has it.
- **`complete: false`** means that a part was not searched. Name each entry of `gaps` under "Not checked", and never write "no secrets" for this repository. Do not change the clone yourself.
- **`pullRequests`**: old pull requests stay on GitHub, also after their branch was deleted. A clone does not have them. `--pull-requests` downloads them from `origin` into the work folder, and the repository does not change. This is a request to the server of the owner, so use it only when the user asks for pull requests or says that the code is public or will be. Else write "Pull requests" under "Not checked".
- **`ownRules`**: the project has rules that hide results. Name these files under "Not checked". Read them, and say if one hides more than examples.
- Always under "Not checked": files that are not committed, submodules, forks, and copies of other people. No tool finds each secret.

## Judge

One row in `secrets.json` is one value, also when it is in many commits. For each row, decide from the kind, the text around it, and the path:

- **An example**: `looksLikeExample`, or a path of tests, documents, or samples, together with a kind that no service would accept. Not a finding. List it in `DETAILS.md` under "Refuted", with the reason. `looksLikeExample` alone is only a hint.
- **Public on purpose**: for example a key that each browser gets. Not a finding, if the documentation of the service says that it is public.
- **A secret**: a finding of the area Security, with the proof `Command`. If you cannot decide, use the proof `Verify`, at most medium, and ask the owner in `DECISIONS.md`.

Never test if a secret works. Say that it is not known if it is still valid.

| Severity | When |
| :--- | :--- |
| Critical | The repository is public, or the user says so, and the secret opens money, data of customers, or production |
| High | Another real secret, in the current code or only in the history |
| Medium | It opens only a test system, or it is not clear what it opens |
| Low | It opens nothing that matters, or the owner says that it was already replaced |

- One finding for one secret. Secrets of the same kind in the same file can share one. The CWE is usually CWE-798 (in the code) or CWE-540 (only in the history).
- **Evidence**: the kind, the file, the first commit, the number of places, and "in the current code" or "only in the history". Give the file without a line number: lines move, and an old file can be gone. Never write a value, also not a part of it.
- **Fix**, in this order: replace the secret at the service that made it, and end the old one. Then move the new one out of the code. Clean the history last, if at all: copies and forks keep the old commits, so it does not repair a leak.
- For a secret that is only in the history, say that deleting the file did not help.
- **Plan**: a task to replace the secrets comes first. Add a task for a check before each push, for example `gitleaks` in the pipeline or the push protection of the git host, if there is none.
