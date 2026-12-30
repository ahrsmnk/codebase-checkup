# Method: evidence, severity, and form

## What is a finding

A finding is a defect, a risk with a real path to harm, or an obstacle that makes change unsafe or slow. It names who or what is affected. "Best practice says" is not a finding. A checklist item is a question, not a finding.

## Evidence

Each finding has one proof type:

| Proof | Meaning |
| :--- | :--- |
| `Test` | A small test or script in the copy showed the wrong result. |
| `Command` | The output of a tool or a command shows it. |
| `Code` | The cited lines show it, on both sides if two parts are involved. |
| `Verify` | It is probable, but it needs a check that this audit cannot make. Say which check. |

- Give the file and the line, from the root of the repository: `src/orders/total.ts:41`. For a related repository, put its name first: `orders-api/src/Total.cs:12`.
- Read the callers, the guards, and the tests before you write a finding. Many "defects" are handled one level up.
- Measure. Do not estimate counts, sizes, or durations.
- Prove a defect in logic with a test when the project can run one. Use the real code, not a copy of the logic.

- A defect that you saw but could not prove is a candidate with the proof `Verify`. It is not a line under "Not checked". "Not checked" is only for things that you did not look at.

## Answers to the checklists

End the output file with a table "Checklist answers": one row for each question of your area checklists and for each row of the lists that you got. The answer is the title of a finding, "correct" with the file and line that shows it, "does not apply", or "not checked" with the reason. A question without an answer means that the work is not finished. "Read, not tested" next to a wrong default, a hidden error, or a missing check is a candidate, not an answer.

## Goal of the owner

If the brief has questions from the goal, answer each one that fits your areas in a table "Goal answers": the question, the answer, and the finding or the file and line that shows it. The goal says where to look harder. It does not prove that a defect exists there, and it does not limit what you report.

## Improvements

At the end of the output file, you can list at most 3 improvements: changes that are useful but are not defects. For each: the change, the place, and the benefit. Do not put a defect here because its proof is missing.

## Tests as proof

- Write proof tests only in the copy, with file names that start with `audit-proof-<your name>-`. Change no existing file in the copy: other reviewers use it. If you must change one, make your own copy in the work folder.
- After the run, move the test and its output to `<work folder>/proofs/`.
- The test must show the wrong result with realistic input. Say what the input was and what came out.
- Contact no network service. Use fake answers that have the same form as the real contract. A fake that is nicer than the real answer hides defects. When the fake has no answer for a case (another currency, a refused role, an error), add it. A case that the fake could not answer is not checked.

## Heavy commands

Other agents and the programs of the user need the same memory. A build, a test run, a type check, a browser, a dev server, and a container are heavy commands.

- Run one heavy command at a time. Do not start a second one in the background.
- Load the limits in the same command, because the next command does not keep them: `. <path of limits.sh> && npx vitest run audit-proof-x.test.ts`.
- `limits.sh` does not reach each tool. `$VITEST_MAX_WORKERS` has the number of workers. Give it as an option too: `jest --maxWorkers`, `playwright test --workers`, `node --test --test-concurrency`, `pytest -n` (only when the project uses it), `dotnet build -m:<number>`, `make -j`.
- Run only the test file that you need, not the full suite: the measurements have its result. Never use a watch mode.
- Do not install packages again, and do not build again what is in the copy. If you need your own copy of the code, copy the files that you change and link to the rest.
- If you start a server, a browser, or a container, stop it in the same command, also after an error. For example: `(npm start & pid=$!; trap 'kill $pid' EXIT; node audit-proof-x.mjs)`. A command such as `npm` can leave its child process running, so check the port too. Give a container a memory limit and `--rm`.
- Before your last message, check that nothing that you started still runs. Stop it by its process ID, never by its name: a process with the same name can belong to the user.
- If a command stops because the memory is full, do not repeat it in the same form. Make it smaller, or write "not checked" with the reason.

## Severity

| Severity | Meaning |
| :--- | :--- |
| **Critical** | Exploited or causing loss now, or possible for anybody without an account. |
| **High** | Can cause account takeover, a money error, data loss, wrong stored data, or a production failure that nobody sees. Needs the proof `Test`, `Command`, or `Code`. |
| **Medium** | A real defect or risk with a limited effect, or a large obstacle to safe change. |
| **Low** | A small effect, hygiene, or a condition that is not present today. |

Set the severity from the effect in this project, not from the label of a tool. State what limits the effect: a guard, a role, a low frequency, a visible wrong value. A defect with a fixed date is one level higher when the date is near.

## Form of a finding

```markdown
### <short title that says what goes wrong>

- **Severity**: High
- **Area**: correctness
- **Proof**: Test
- **Evidence**: `src/orders/total.ts:41` adds the fee before the rate. `orders-api/src/Total.cs:12` adds it after.
- **Effect**: Who is affected, when, and how much. One example with numbers.
- **Limits**: What makes it less bad, or "none found".
- **CVSS** and **CWE**: only for a finding of security or cryptography: the 3.1 vector, and the number and the name of the weakness. See "Standard scores" in `report.md`.
- **Fix**: The smallest change that removes the cause.
```

Write as `writing.md` says. One cause is one finding. List all places of the same cause in one finding.
