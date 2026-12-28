# Small audit

An audit of one part of the code: one flow, or the changes since an audit. It costs less than a full audit, and it says nothing about the other code. The steps of `SKILL.md` stay. This file says what is different.

## Which part

**`flow <name>`**: one flow, from the first input to the stored result and to each effect, for example a message or a payment.

- The name is the text in quotes, or the words up to a comma, a path, or `thorough`. Text after it is the goal.
- Find the flow in the code: its entry points, its files, the tables that it reads and writes, and the jobs and services that it starts. If the name fits more than one flow, or none, list the flows that you see, and ask. If nobody can answer, stop there.
- Code that the flow calls is part of it, for example the sign-in check, the calculation, and the storage. Another flow that uses the same table is not, but a reviewer reads it to see what it expects.

**`changes`**, or **`changes since <commit, tag, or branch>`**: the code that is different, and the code that depends on it. After step 1, run this:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/changes.mjs" <work folder> [<commit, tag, or branch>]
```

- Without a start, the script takes the last commit that an audit covers. It prints the start, the changed files, the changed lock files, and the number of changed lines. The diff goes to `measurements/changes.diff`.
- If it ends with an error, tell the user what it says, and stop. Do not guess a start.
- If `files` and `lockFiles` are empty, say that there is nothing to audit, and stop. Name `hiddenSecretFiles`, if there are some.
- Changes in a related repository are not in the list. Say so.
- If more than about a third of the source files changed, a full audit is the better choice. Say so and ask. If nobody can answer, continue.

## What is different in each step

1. **Scope.** The kinds of files give the scopes, and so the areas. All changed files are reviewed: a scope word does not remove some of them. The output folder is `<audit folder>/flow-<name>/` or `<audit folder>/changes-<date>-<first 7 characters of the commit>/`. Use lower case and `-` in the name. If the folder exists, add `-2`. Never write in the files of the full audit or of another small audit.
2. **Stack.** Take only the checklists that fit the files of this part. The costly flows are the flow, or the flows that the changes touch.
3. **Measure.** Only the size of the part, the install, the project checks, and the complete lists for the files of this part. Do outdated packages, advisories, and end of life only for `changes` with a changed manifest, lock file, or version file, and only for what changed. Do nothing else, and name it in "Not checked".
4. **Review.** One reviewer gets all areas of this part. The limit of "Agents at the same time" in `SKILL.md` stays. Use 2 when the part has more than about 2,000 lines, or more than one repository: one for `correctness`, `contracts`, `data`, and one for the other areas. For more than about 5,000 changed lines, use the numbers of the full audit. Leave out `architecture`, `delivery`, and `cost`, except when the changes are in their files. Add to the brief:
   - for a flow: the entry points and the files, and that defects in other code are not part of this review. A question about the whole system, for example backups, the health check, or the stop of the server, gets the answer "does not apply", except when this flow is the only reason for the risk;
   - for changes: the path of the diff, and these questions. What did the removed lines protect? Who calls the changed code, and does each caller still get what it expects? Which stored data has the old form? Which test should have changed too?

   A reviewer reads the full files, not only the diff. An old defect in the changed files is a finding only if the change makes it worse, or if it is critical or high. Then say that it is old.
5. **Disprove.** The same rules, with 1 skeptic for up to 12 candidates.
6. **Compare.** Do not read `reaudit.md`. Only after the skeptics are finished, read the findings and the confirmed decisions of the full audit, and of the other small audits:
   - The same cause as an open finding is not a new finding. List it under "Already known" in `DETAILS.md`, with its ID.
   - For `changes`: check each open finding that cites a changed file. Write a table "Old findings in the changed code" in `DETAILS.md`: the ID, `Fixed`, `Still open`, or `Partly`, and one line of evidence. Do not change the old files.
   - A new finding gets the next number of its prefix that no audit in this project uses. The same is true for tasks and decisions.
7. **Write.** The same files and rules as `report.md`, in the small folder. After the line with the date and an empty line, write one of these 2 lines. The script needs it, and writes "This is not a full audit" on the first page:

   ```markdown
   **Covers only**: the flow "Create an order"
   **Covers only**: the changes since 1a2b3c4d
   ```

   - The date line names the commit that you audited, in the form `commit <commit>`. The start in the second form comes from `changes.mjs`. The next `changes` run reads both.
   - The table "Areas" has only the areas that the reviewers got. `Yes` means: checked for this part.
   - The first line of "Not checked" says that all other code was not checked.
   - Without a finding, `FINDINGS.md` has the line `No finding.`, and "What to do first" is `None.`
   - Give the small folder to `check-report.mjs` and to `build-report.mjs`.
8. **Tell the user.** In at most 15 lines. Start with what was covered, and say that it was not a full audit. For `changes`, name the old findings that are fixed, and say that the next full audit closes them.
