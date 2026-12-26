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

## Tests as proof

- Write proof tests only in the copy, with file names that start with `audit-proof-<your name>-`. Change no existing file in the copy: other reviewers use it. If you must change one, make your own copy in the work folder.
- After the run, move the test and its output to `<work folder>/proofs/`.
- The test must show the wrong result with realistic input. Say what the input was and what came out.
- Contact no network service. Use fake answers that have the same form as the real contract. A fake that is nicer than the real answer hides defects.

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
- **Fix**: The smallest change that removes the cause.
```

Write short sentences in plain English. One cause is one finding. List all places of the same cause in one finding.
