---
label: PCI DSS
detect: card numbers, security codes, a payment form, or the package of a payment company
edition: 4.0.1
checked: 2026-12-30
---

# PCI DSS

The security standard of the card companies. It applies to each business that stores, processes, or sends card data, and to services that can affect the security of that data. Official text: the document library of `https://www.pcisecuritystandards.org`. The questions below are our own words, not the text of the standard.

**Words.** PAN: the full card number. Sensitive authentication data: the security code (CVV, CVC), the full magnetic stripe or chip data, and the PIN. "Card data" below is all of these.

**First find out how the payment works**, because this decides most rows:
- **Redirect, or a payment link**: the customer pays on the page of the payment company.
- **Embedded**: the payment company gives the form, for example in an `iframe`. The page around it is yours.
- **Own form**: card data goes through your page or your server, also when you only pass it on.

Write it at the top of the table with the place in the code. With a redirect, many rows are "Does not apply": show that no card data reaches this code, also not in a log, a webhook, or an error report. The questionnaire (SAQ) that the owner needs is decided by the bank or the card company, so do not choose it.

Rows about users and passwords are for people who work with the system, such as staff and administrators, not for customers who see only their own payment.

## Requirements

| ID | Question for the code |
| :--- | :--- |
| 3.2.1 | Does stored card data have a time limit, and does a job really delete it? |
| 3.3.1 | Is sensitive authentication data gone after the payment is authorized? Encrypted storage is also forbidden. Look at tables, saved requests, logs, queues, error reports, and retries |
| 3.3.2 | If sensitive authentication data is stored before the authorization, is it encrypted? |
| 3.4.1 | Do screens, mails, receipts, and exports show at most the first digits that name the bank (BIN) and the last 4? Is the full PAN only for roles that need it? |
| 3.5.1 | Is the PAN unreadable in each place that stores it, also in logs, backups, exports, and test data? A plain hash is not enough: it needs a key. Encryption of the disk alone is not enough on a server |
| 3.6.1 | Are the keys that encrypt card data kept apart from the data, protected by another key or by a key service, and readable only for the code that needs them? |
| 3.7.4 | Can a key be replaced without losing data? Is there a version of the key next to the data? |
| 4.2.1 | Does card data travel only over TLS with a current version and a checked certificate? Can a setting or a fallback turn that off? |
| 4.2.2 | Is the PAN never sent in a mail, a chat, or a text message without strong encryption? |
| 6.2.4 | Does the code prevent the common attacks in the payment flows: injection, broken access checks, misuse of the business logic, weak cryptography? Use the answers of the area `security` when they exist |
| 6.3.2 | Is there a list of the components of other makers, for example a lock file or an SBOM, for each part that touches payments? |
| 6.3.3 | Are known critical and high vulnerabilities in these components fixed? Use the measurements |
| 6.4.2 | Is there an automatic protection in front of the public web pages, such as a web application firewall? It is often only in the hosting |
| 6.4.3 | For each script on the payment page, also from other companies: is it approved, is its content checked (for example with an integrity value or a content policy), and is there a list with the reason? |
| 6.5.5 | Do tests, fixtures, and seeds use only test card numbers, and no real PAN? Never write a number that you find |
| 6.5.6 | Are test accounts and test data kept out of production? Look for users that the code or a migration creates |
| 7.2.1 | Is access to card data and to payment actions given by role, with only the rights that the role needs? |
| 7.2.5 | Do the accounts of the application, for example its database user, have only the rights that they need? |
| 7.3.3 | Is access denied when no rule permits it? What does a new endpoint do without a rule? |
| 8.2.1 | Does each person have an own account? Look for shared or built-in users |
| 8.2.8 | Must a person sign in again after 15 minutes without activity? |
| 8.3.2 | Are passwords and other secrets for the sign-in unreadable in storage and on the way? |
| 8.3.4 | Is an account locked after at most 10 wrong attempts, for at least 30 minutes or until the person proves the identity? |
| 8.3.6 | Does a password need at least 12 characters, with letters and digits? |
| 8.4.2 | Is a second factor necessary for each access of staff to systems with card data? |
| 8.6.2 | Are there no passwords of application accounts in code, scripts, or settings files? |
| 10.2.1.1 | Is each access of a person to card data recorded, also when the person only reads? |
| 10.2.1.2 | Is each action of an administrator recorded? |
| 10.2.1.4 | Is each refused sign-in and each refused access recorded? |
| 10.2.1.5 | Are new accounts, changed rights, and changed sign-in data recorded? |
| 10.2.2 | Does each record have the user, the type of event, the date and time, success or failure, the origin, and the affected data? |
| 10.3.2 | Can nobody change or delete these records through the application, also not an administrator? |
| 10.5.1 | Do these records stay for at least 12 months, with the last 3 months ready to read? |
| 11.6.1 | Does something detect and report a change of the payment page, its scripts, and its security headers, at least each week or as often as a documented risk analysis says? |

With the embedded form, 6.4.3 and 11.6.1 need care: a small business can sometimes use other proof, such as a confirmation of the payment company. The bank decides that. So report what the page does, and put the question to the owner.

## Questions for the owner

- Which way does each payment take, also by phone, by mail, and in a shop? Which systems are part of it?
- Which questionnaire or assessment does your bank ask for, and when was the last one?
- Which other companies touch card data? Do you have their current proof (AOC) and a list of who is responsible for what?
- Is there a list of the cryptography in use, and does somebody review it at least once a year (12.3.3)? The table "Cryptography in use" of an audit is a start.
- Who looks at the security records, how often, and what happens after an alarm?
- When were the last outside scan, inside scan, and penetration test? Are their results fixed?
- Is there a written plan for a leak of card data, and did you practice it?
- Do the people who write the software get training for secure code each year?
- Are you a service provider for other businesses, or do you issue cards? Then more requirements apply, and this list does not have them.
