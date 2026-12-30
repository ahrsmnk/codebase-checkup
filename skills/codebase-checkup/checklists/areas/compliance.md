---
prefix: CMP
label: Compliance readiness
scopes: compliance
---

# Compliance readiness

The files in `checklists/standards/` have the requirements. This file says how to answer them. The question is how ready the code is, and where the gaps are. The answer is never that a product fulfills a standard or a law, or that it breaks one. An assessor, a lawyer, or an authority decides that.

First draw the way of the data that the standard protects: where it enters, each place that stores it, each log, copy, and export, each company and service that gets it, and where it ends. Most gaps are at a place that nobody has on this list. Then answer each requirement at **each** place on it.

## Status of a requirement
Give each row of the standard one status:

- **Gap found**: the code shows that the requirement is not met, in at least one place. Write a finding.
- **Evidence found**: the code shows how the requirement is met, in each place where the data is. Give the file and the line. A document, a comment, or the name of a function is not evidence. One place that is right and one place that you did not read is not "Evidence found".
- **Cannot tell from code**: the answer is in the hosting, in a contract, in a setting, or in the work of people. Say where the owner can find it. A missing protection that another layer can give, for example a firewall, is this status and not a gap.
- **Does not apply**: the product does not do what the requirement is about. Name the search or the line that shows it.

If you are not sure between "Evidence found" and "Cannot tell from code", use the second. A false "Evidence found" costs the owner more than a question.

## What is a gap
- A gap is a finding, also when nobody can attack it today: a requirement of a standard that the owner confirmed is a rule of this project. Give the requirement in the evidence, for example "PCI DSS 10.2.1.1".
- A gap that is also a normal defect belongs to its usual area, with its CVSS and CWE: for example a missing permission check to `security`, and weak encryption to `cryptography`. Use the area of this file only when the standard is the only reason.
- A standard that asks for "strong" cryptography does not ask for protection against quantum computers, except when its text says so. Without that text, it is not a gap.
- One cause is one finding, also when it is a gap in 2 standards or in 3 requirements.
- Do not turn "should", "where possible", or "addressable" into "must". Say what the requirement permits, and what the owner must document.

## Severity
Use the scale of `method.md`, from the effect on people and on the owner. In addition:
- **High**: protected data is stored or sent in a form that the standard forbids, or a person without the right can read it.
- **Medium**: a control that the standard asks for is missing, but no protected data is open because of it.
- **Low**: the control exists and has a small hole, for example one missing field in a log.
