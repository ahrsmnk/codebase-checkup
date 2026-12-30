> **This is an example.** The plugin made this report about [`node-bookings`](../evals/samples/node-bookings), a small invented project with planted defects. Only this note was added. The audit ran on 2026-12-26 with an early version. A report of today also has the areas Privacy, Cryptography, and AI features, and a part about compliance readiness when you choose a standard.

# Audit of node-bookings

2026-12-26, commit 50ae017, scope backend, mode standard. Related: none.

**Confidential.** This report describes open problems and where they are in the code. Share it only with people who fix them or are responsible for them.

## Contents

| Part | What you find there |
| :--- | :--- |
| [1. Result](#1-result) | Is it good or not? The overall risk, the answer to the goal, and the result of each area |
| [2. Risks and next steps](#2-risks-and-next-steps) | What can happen, what to do first, how long it takes, and what you must decide |
| [3. List of findings](#3-list-of-findings) | All open findings in one table, with severity and score |
| [4. Findings in detail](#4-findings-in-detail) | For each area: what happens, where it is in the code, and how to fix it |
| [5. Plan](#5-plan) | All tasks in their order, with the time |
| [6. Decisions](#6-decisions) | The questions for the owner, with the options |
| [7. Scope and scores](#7-scope-and-scores) | What was checked and what was not, and what the scores mean |

## 1. Result

### Overall result

**Overall risk: Critical.** Open findings: 28 (2 critical, 6 high, 10 medium, 10 low). The overall risk is the highest severity of an open finding. Not checked, or only partly: Security, Correctness, Data, Delivery and operations.

### Goal and answer

**Goal**: General audit.
- **Is the backend safe for real bookings and payments?** No. People without an account can read and cancel bookings, and guests can get rooms without the correct payment. The largest causes need small changes.

### Result by area

| Area | Result | Critical | High | Medium | Low | Total |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| Security | Critical risk, partly checked | 2 | 1 | 2 | 2 | 7 |
| Correctness | High risk, partly checked | 0 | 4 | 2 | 3 | 9 |
| Reliability | High risk | 0 | 1 | 1 | 2 | 4 |
| Data | Medium risk, partly checked | 0 | 0 | 2 | 1 | 3 |
| Delivery and operations | Medium risk, partly checked | 0 | 0 | 3 | 1 | 4 |
| Dependencies and versions | Low risk | 0 | 0 | 0 | 1 | 1 |
| Architecture | No problem found | 0 | 0 | 0 | 0 | 0 |
| Performance | No problem found | 0 | 0 | 0 | 0 | 0 |
| **All** | Critical risk | 2 | 6 | 10 | 10 | 28 |

## 2. Risks and next steps

### Largest risks

1. **A stranger can cancel all bookings.** Paid rooms become free for others, and the first guests get no refund. [SEC-02](#sec-02-anybody-can-cancel-each-booking-with-a-false-refund-message)
2. **A stranger can read the bookings of guests.** The list shows dates, amounts, and private notes. [SEC-01](#sec-01-anybody-can-read-bookings-without-a-sign-in)
3. **Guests can stay without the correct payment.** A declined card gives a booking, one payment can count for several stays, and a guest can extend a paid stay for free. [COR-01](#cor-01-a-declined-card-gives-a-confirmed-booking), [COR-04](#cor-04-one-payment-can-confirm-more-than-one-booking), [SEC-03](#sec-03-a-guest-can-change-the-dates-room-price-and-status-of-a-booking)
4. **A guest can pay and get no room.** After a slow payment answer, no record exists. Two guests can also pay for the same room. [REL-01](#rel-01-a-guest-can-pay-and-get-no-booking-and-no-record-exists), [COR-03](#cor-03-two-guests-can-pay-for-the-same-room-and-night)
5. **Stays over the end of March cost 1 night less.** Guests can book the night of 28 March 2027 now. [COR-02](#cor-02-a-stay-over-the-change-to-summer-time-costs-1-night-less)

### What to do first

| Action | If you do not do it | Size | One person | One coding agent |
| :--- | :--- | :--- | :--- | :--- |
| **Protect the staff route** [T-100](#5-plan) | Each person who knows the address can read the bookings, without an account. | S | 1 to 4 hours | 5 to 10 minutes |
| **Check the sender of refund messages** [T-101](#5-plan) | One simple program can cancel all bookings of the hotel, without an account. | M | 1 to 2 days | 10 to 30 minutes |
| **Refuse a booking when the charge fails** [T-103](#5-plan) | Each guest with a declined card gets a free stay, and no log shows it. | S | 1 to 4 hours | 5 to 10 minutes |
| **Limit what a guest can change** [T-102](#5-plan) | A guest can pay for 2 nights and stay for a month. | S | 1 to 4 hours | 5 to 10 minutes |
| **Calculate nights in UTC** [T-104](#5-plan) | The hotel loses 1 night for each stay over the change to summer time. | S | 1 to 4 hours | 5 to 10 minutes |

### Effort

| Work | Tasks | One person | One coding agent |
| :--- | ---: | :--- | :--- |
| Critical and high findings, with the tasks that they need | 6 | 4.5 to 9 days | 1 to 2.5 hours |
| Full plan | 21 | 10 to 22.5 days | 2.5 to 6.5 hours |

These are estimates. A person knows the project, and the time has tests and review. An agent writes and tests the change; the review by a person is extra. Waiting for decisions is not included.

### Decisions for you

- **Can people outside the hotel reach the API now?** Recommendation: if yes, close the staff and refund addresses until the fixes are released. [D-01](#d-01)
- **How long does an unclear payment keep the room?** Recommendation: until the payment service or staff know the result. [D-03](#d-03)
- **Which program does the sign-in?** Recommendation: name it, and include it in the next audit. [D-04](#d-04)
- **What is the longest stay?** Recommendation: 30 nights. [D-02](#d-02)
- **How long does the hotel keep the data of guests?** Recommendation: set limits with legal advice. [D-05](#d-05)

### Improvements

- **Add rules for permitted values to the tables.** The database then refuses a wrong status or a departure before the arrival: `src/store.ts:19`.
- **Number the versions of the database structure.** New columns, such as the payment key, then reach the existing database safely: `src/store.ts:37`.
- **Describe the answer of each route with a schema.** A new column then does not go out by accident: `src/app.ts:39`.

## 3. List of findings

| ID | Finding | Area | Severity | CVSS | Task |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [SEC-01](#sec-01-anybody-can-read-bookings-without-a-sign-in) | Anybody can read bookings without a sign-in | Security | Critical | 7.5 | [T-100](#5-plan) |
| [SEC-02](#sec-02-anybody-can-cancel-each-booking-with-a-false-refund-message) | Anybody can cancel each booking with a false refund message | Security | Critical | 8.2 | [T-101](#5-plan) |
| [SEC-03](#sec-03-a-guest-can-change-the-dates-room-price-and-status-of-a-booking) | A guest can change the dates, room, price, and status of a booking | Security | High | 7.1 | [T-102](#5-plan) |
| [COR-01](#cor-01-a-declined-card-gives-a-confirmed-booking) | A declined card gives a confirmed booking | Correctness | High | n/a | [T-103](#5-plan) |
| [COR-02](#cor-02-a-stay-over-the-change-to-summer-time-costs-1-night-less) | A stay over the change to summer time costs 1 night less | Correctness | High | n/a | [T-104](#5-plan) |
| [COR-03](#cor-03-two-guests-can-pay-for-the-same-room-and-night) | Two guests can pay for the same room and night | Correctness | High | n/a | [T-300](#5-plan) |
| [COR-04](#cor-04-one-payment-can-confirm-more-than-one-booking) | One payment can confirm more than one booking | Correctness | High | n/a | [T-300](#5-plan) |
| [REL-01](#rel-01-a-guest-can-pay-and-get-no-booking-and-no-record-exists) | A guest can pay and get no booking, and no record exists | Reliability | High | n/a | [T-300](#5-plan) |
| [SEC-04](#sec-04-the-profile-route-sends-the-password-hash) | The profile route sends the password hash | Security | Medium | 4.3 | [T-302](#5-plan) |
| [SEC-05](#sec-05-no-code-in-this-repository-creates-or-ends-a-session) | No code in this repository creates or ends a session | Security | Medium | n/a | [T-306](#5-plan) |
| [COR-05](#cor-05-staff-do-not-see-bookings-after-the-newest-200) | Staff do not see bookings after the newest 200 | Correctness | Medium | n/a | [T-303](#5-plan) |
| [COR-06](#cor-06-a-stay-in-the-past-or-of-100-years-is-charged) | A stay in the past, or of 100 years, is charged | Correctness | Medium | n/a | [T-304](#5-plan) |
| [REL-02](#rel-02-a-reminder-that-fails-once-is-never-sent) | A reminder that fails once is never sent | Reliability | Medium | n/a | [T-400](#5-plan) |
| [DAT-01](#dat-01-a-refund-cannot-be-connected-with-its-booking) | A refund cannot be connected with its booking | Data | Medium | n/a | [T-301](#5-plan) |
| [DAT-02](#dat-02-no-backup-of-the-only-database-is-described) | No backup of the only database is described | Data | Medium | n/a | [T-202](#5-plan) |
| [OPS-01](#ops-01-tests-do-not-protect-payment-access-or-refunds) | Tests do not protect payment, access, or refunds | Delivery and operations | Medium | n/a | [T-200](#5-plan) |
| [OPS-02](#ops-02-no-automatic-check-before-a-release-is-in-the-repository) | No automatic check before a release is in the repository | Delivery and operations | Medium | n/a | [T-201](#5-plan) |
| [OPS-03](#ops-03-the-repository-has-no-alert-for-failed-charges-or-reminders) | The repository has no alert for failed charges or reminders | Delivery and operations | Medium | n/a | [T-203](#5-plan) |
| [SEC-06](#sec-06-a-signed-in-guest-can-try-cards-without-a-limit) | A signed-in guest can try cards without a limit | Security | Low | 4.3 | [T-307](#5-plan) |
| [SEC-07](#sec-07-the-server-uses-http-without-encryption-on-all-network-addresses) | The server uses HTTP without encryption on all network addresses | Security | Low | 5.9 | [T-308](#5-plan) |
| [COR-07](#cor-07-the-price-can-change-between-the-room-list-and-the-charge) | The price can change between the room list and the charge | Correctness | Low | n/a | [T-305](#5-plan) |
| [COR-08](#cor-08-a-cancelled-booking-can-still-be-changed) | A cancelled booking can still be changed | Correctness | Low | n/a | [T-102](#5-plan) |
| [COR-09](#cor-09-the-reminder-job-calculates-tomorrow-as-24-hours) | The reminder job calculates tomorrow as 24 hours | Correctness | Low | n/a | [T-400](#5-plan) |
| [REL-03](#rel-03-a-stop-of-the-server-can-take-74-seconds) | A stop of the server can take 74 seconds | Reliability | Low | n/a | [T-401](#5-plan) |
| [REL-04](#rel-04-reminder-runs-can-overlap-and-a-restart-delays-them) | Reminder runs can overlap, and a restart delays them | Reliability | Low | n/a | [T-400](#5-plan) |
| [DAT-03](#dat-03-the-data-of-guests-has-no-end-date) | The data of guests has no end date | Data | Low | n/a | [T-309](#5-plan) |
| [OPS-04](#ops-04-the-database-file-depends-on-the-folder-of-the-start) | The database file depends on the folder of the start | Delivery and operations | Low | n/a | [T-202](#5-plan) |
| [DEP-01](#dep-01-nothing-in-the-repository-reports-new-advisories-or-updates) | Nothing in the repository reports new advisories or updates | Dependencies and versions | Low | n/a | [T-201](#5-plan) |

## 4. Findings in detail

### Security: Critical risk, partly checked

#### SEC-01: Anybody can read bookings without a sign-in

| Severity | CVSS | Weakness | Proof | Task |
| :--- | :--- | :--- | :--- | :--- |
| Critical | 7.5 High (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N) | [CWE-862](https://cwe.mitre.org/data/definitions/862.html) Missing Authorization | Test | [T-100](#5-plan) |

**What happens**: A person who knows the address reads the newest 200 bookings: dates, room, amount, and the free text of the guest. The list has guest numbers, but no names or email addresses.

**Where and why**: `src/app.ts:74` has no guard. The sign-in hook at `src/app.ts:33` applies only to `guestRoutes`. No code compares `role` with `staff`, which `README.md:10` demands. A request without a token got 200 and the bookings. A token of a guest also got 200.

**How to fix it**: Move the sign-in hook to a shared function, and add it to `adminRoutes`. Answer 403 when the role is not `staff`.

**Why this severity**: Critical, because no account is necessary and the data of guests goes out.

#### SEC-02: Anybody can cancel each booking with a false refund message

| Severity | CVSS | Weakness | Proof | Task |
| :--- | :--- | :--- | :--- | :--- |
| Critical | 8.2 High (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:H/A:L) | [CWE-306](https://cwe.mitre.org/data/definitions/306.html) Missing Authentication for Critical Function | Test | [T-101](#5-plan) |

**What happens**: Booking numbers count up from 1, so one loop can cancel all bookings. Paid rooms become free for other guests, and the first guests get no refund.

**Where and why**: `src/app.ts:80-83` cancels the booking and checks no sender. `src/server.ts:17` demands `WEBHOOK_SECRET`, but no code uses the value. A request without a signature got 204, and the booking became `cancelled`.

**How to fix it**: Keep the raw body with a content type parser. Check the signature with `WEBHOOK_SECRET`, as the payment service documents it. Answer 401 to other requests.

**Why this severity**: Critical, because no account is necessary and the change hits paid bookings.

#### SEC-03: A guest can change the dates, room, price, and status of a booking

| Severity | CVSS | Weakness | Proof | Task |
| :--- | :--- | :--- | :--- | :--- |
| High | 7.1 High (CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:L) | [CWE-915](https://cwe.mitre.org/data/definitions/915.html) Improperly Controlled Modification of Dynamically-Determined Object Attributes | Test | [T-102](#5-plan) |

**What happens**: In the test, a guest paid 180.00 for 2 nights and changed the booking to 29 nights in another room, worth 8700.00. A guest can also set a refunded booking back to `confirmed`. The guest needs an own booking.

**Where and why**: `src/app.ts:22` uses `z.looseObject`, which keeps unknown fields. `src/app.ts:65` merges them into the record. `src/store.ts:77-79` writes all 8 columns. `README.md:8` permits only the note and the number of people. No check for free nights runs.

**How to fix it**: Use `z.strictObject` for the change. Write only `people` and `note` in the SQL statement.

#### SEC-04: The profile route sends the password hash

| Severity | CVSS | Weakness | Proof | Task |
| :--- | :--- | :--- | :--- | :--- |
| Medium | 4.3 Medium (CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:N/A:N) | [CWE-201](https://cwe.mitre.org/data/definitions/201.html) Insertion of Sensitive Information Into Sent Data | Test | [T-302](#5-plan) |

**What happens**: A person with a stolen session can guess the password offline and use it elsewhere. A guest gets only the own hash. The method of the hash is not in the repository.

**Where and why**: `src/store.ts:52` selects `guests.*`, and `src/app.ts:39` returns the full record. The answer of `/me` held `password_hash`.

**How to fix it**: Select only `id`, `email`, and `role` in `guestByToken`. Remove `password_hash` from the type `Guest`.

#### SEC-05: No code in this repository creates or ends a session

| Severity | CVSS | Weakness | Proof | Task |
| :--- | :--- | :--- | :--- | :--- |
| Medium | Not scored: the sign-in is not in this repository. | None: no weakness is proven. | Verify. Ask which program writes the tables `sessions` and `guests`. | [T-306](#5-plan) |

**What happens**: This API cannot end a stolen session before its end date. Nobody could check the limits for wrong passwords. If another program does the sign-in and sign-out, only the README has a gap.

**Where and why**: `src/store.ts:52` reads `sessions`, but no code writes or deletes a row. The same is true for `guests` and `rooms`. The README does not name another program.

**How to fix it**: Name the program for the sign-in in the README, and audit it. If none exists, add a sign-in with a limit for attempts, and a sign-out.

#### SEC-06: A signed-in guest can try cards without a limit

| Severity | CVSS | Weakness | Proof | Task |
| :--- | :--- | :--- | :--- | :--- |
| Low | 4.3 Medium (CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:L/A:N) | [CWE-799](https://cwe.mitre.org/data/definitions/799.html) Improper Control of Interaction Frequency | Verify. Ask if the payment service or a proxy has a limit. | [T-307](#5-plan) |

**What happens**: After the correction of COR-01, the answer shows an attacker which stolen cards work. The attacker needs an account.

**Where and why**: `src/app.ts:41-49` sends each valid request to the payment service. No code in the repository counts or limits requests.

**How to fix it**: Limit the booking attempts for each guest, for example 5 in 10 minutes.

**Why this severity**: Low, because the payment service or a proxy can have a limit.

#### SEC-07: The server uses HTTP without encryption on all network addresses

| Severity | CVSS | Weakness | Proof | Task |
| :--- | :--- | :--- | :--- | :--- |
| Low | 5.9 Medium (CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N) | [CWE-319](https://cwe.mitre.org/data/definitions/319.html) Cleartext Transmission of Sensitive Information | Verify. Check that port 8080 is closed from outside, and that a proxy adds TLS. | [T-308](#5-plan) |

**What happens**: Without a proxy, a person in the same network can read session tokens and card values.

**Where and why**: `src/server.ts:30` listens on port 8080 of all network addresses, without TLS (encryption of the connection). The README names no proxy.

**How to fix it**: Describe the proxy in the README. Listen on `127.0.0.1` if the proxy is on the same machine.

**Why this severity**: Low, because a proxy with TLS is usual, and nothing shows that it is missing.

### Correctness: High risk, partly checked

#### COR-01: A declined card gives a confirmed booking

| Severity | Proof | Task |
| :--- | :--- | :--- |
| High | Test | [T-103](#5-plan) |

**What happens**: A guest with a declined card stays for free, for example 2 nights for 180.00. No log line shows it. Only a network error or a timeout stops the booking.

**Where and why**: `src/services.ts:11` does not read the status of the payment answer. `src/app.ts:50` then saves the booking. `mail` has the check that is missing here (`src/services.ts:25`). With the answers 402 and 500 of a local payment service, the guest got 200 and a `confirmed` booking.

**How to fix it**: Throw in `charge` when `answer.ok` is false. Answer 402 to the guest only for a declined card. Treat a 5xx answer as an unknown result, as in REL-01.

#### COR-02: A stay over the change to summer time costs 1 night less

| Severity | Proof | Task |
| :--- | :--- | :--- |
| High | Test | [T-104](#5-plan) |

**What happens**: A stay from 25 March to 1 April 2027 costs 540.00, not 630.00. The single night from 28 to 29 March is refused. Guests can book these dates now.

**Where and why**: `src/price.ts:8` divides local time by 24 hours and rounds down. In Berlin, 28 March 2027 has 23 hours. A table with all start days of 2027 and 2028 and 1 to 30 nights had 930 wrong stays. Each one contains such a day.

**How to fix it**: Calculate both dates in UTC: add `Z` to the text in `midnight`. The same table then had 0 wrong stays.

#### COR-03: Two guests can pay for the same room and night

| Severity | Proof | Task |
| :--- | :--- | :--- |
| High | Test | [T-300](#5-plan) |

**What happens**: Two guests arrive for one room, and both paid. The second request must come while the first payment runs, so this is rare in a small hotel.

**Where and why**: `src/app.ts:47` checks that the room is free. `src/app.ts:49` then waits for the payment, up to 10 seconds. `src/app.ts:50` saves without a second check. The table has no rule against an overlap (`src/store.ts:23-24`). Two requests at the same time gave 2 charges and 2 confirmed bookings.

**How to fix it**: Save a `pending` booking in the same step as the check, before the charge. Count it as not free, and give it an end time.

#### COR-04: One payment can confirm more than one booking

| Severity | Proof | Task |
| :--- | :--- | :--- |
| High | Test | [T-300](#5-plan) |

**What happens**: A guest pays 1 stay and gets more stays of the same price. A double click also stores 2 bookings. This needs a payment service that remembers keys, as the local fake did.

**Where and why**: The client chooses `key` (`src/app.ts:14`). The server sends it to the payment service (`src/services.ts:13`), but does not store it. The payment service gets no dates and no room (`src/services.ts:14`). With one key and card, 3 bookings of the same price got 200 for 1 charge.

**How to fix it**: Store the key in a unique column, not unique for each guest only. Return the first booking for a repeat with the same data. Refuse each other repeat.

#### COR-05: Staff do not see bookings after the newest 200

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Test | [T-303](#5-plan) |

**What happens**: A guest who booked early arrives, and staff do not find the booking. Cancelled and past bookings count too.

**Where and why**: `src/store.ts:74` has `LIMIT 200`. The route has no page and no total. `README.md:3` says that staff see all bookings. With 201 bookings, the first one was missing.

**How to fix it**: Add a filter for the arrival date and pages to the route. Return the total number.

#### COR-06: A stay in the past, or of 100 years, is charged

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Test | [T-304](#5-plan) |

**What happens**: A guest with a wrong year pays for a stay that cannot take place. A guest can also block a room for years, and without payment while COR-01 is open.

**Where and why**: `src/app.ts:46` checks only that there is 1 night or more. A stay in June 2020 gave 200 and a charge of 180.00. A stay from 2027 to 2127 was also accepted.

**How to fix it**: Refuse an arrival before today in Berlin. Add the longest stay from D-02.

#### COR-07: The price can change between the room list and the charge

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Code | [T-305](#5-plan) |

**What happens**: The hotel changes a room from 90.00 to 120.00 while a guest reads the list. The guest saw 180.00 for 2 nights and pays 240.00. Price changes are rare.

**Where and why**: `src/app.ts:97` shows the price. `src/app.ts:48` uses the price at the time of the booking. The request has no amount that the guest accepted.

**How to fix it**: Add the expected total to the request. Answer 409 when it differs.

#### COR-08: A cancelled booking can still be changed

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Test | [T-102](#5-plan) |

**What happens**: The guest can think that the booking is valid. The answer does show `cancelled`.

**Where and why**: `src/app.ts:63-66` does not read `status`. A new note on a cancelled booking gave 200.

**How to fix it**: Answer 409 when the status is not `confirmed`.

#### COR-09: The reminder job calculates tomorrow as 24 hours

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Test, with a copy of the expression, because the file starts the server. | [T-400](#5-plan) |

**What happens**: The last run on 2 nights in a year uses a wrong date. The earlier runs of the day find almost all bookings.

**Where and why**: `src/server.ts:21` adds 24 hours to the clock. On 27 March 2027 at 23:30, the result is 29 March.

**How to fix it**: Take the date of today in Berlin, and add 1 day to the date in UTC.

### Reliability: High risk

#### REL-01: A guest can pay and get no booking, and no record exists

| Severity | Proof | Task |
| :--- | :--- | :--- |
| High | Test | [T-300](#5-plan) |

**What happens**: The guest loses money, and the hotel does not know whom to refund. A crash or a database error after the charge has the same result. A repeat with the same key can help, but the message does not say so.

**Where and why**: `src/app.ts:49-50` charges first and stores nothing before it. The wait ends after 10 seconds (`src/services.ts:15`). A local payment service took 180.00 and answered after 11 seconds. The guest got 500, and the table had 0 bookings.

**How to fix it**: Save the `pending` booking with its key before the charge. Clear old ones with the result from the payment service. Do not store the card.

#### REL-02: A reminder that fails once is never sent

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Test | [T-400](#5-plan) |

**What happens**: Each failed run loses the reminder of 1 guest and delays the others by 1 hour. The log has the error, but not the booking.

**Where and why**: `src/reminders.ts:6` marks the booking before `src/reminders.ts:7` sends the mail. An error also ends the run. After 1 failed run and 2 good runs, only the second of 2 guests had a mail.

**How to fix it**: Mark the booking after the mail. Catch the error for each booking, log its number, and continue. Limit the attempts, because a lost answer would send the mail each hour.

#### REL-03: A stop of the server can take 74 seconds

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Test | [T-401](#5-plan) |

**What happens**: A release waits, or the system kills the process. The booking in flight was saved.

**Where and why**: `src/server.ts:25-28` closes the server without a time limit. With a request in flight and an open connection, the process ended after 74 seconds. Without them, it ended after 8 milliseconds.

**How to fix it**: Close all connections when the running requests end, at the latest after 15 seconds.

#### REL-04: Reminder runs can overlap, and a restart delays them

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Test, for the overlap. The delay after a restart is read from the code. | [T-400](#5-plan) |

**What happens**: Guests get a mail 2 times. A run must last more than 1 hour, so this needs more than 360 slow mails.

**Where and why**: `src/server.ts:20-23` starts a run each hour and does not check for a running one. Two runs at the same time sent 7 mails for 4 bookings. `README.md:11` permits 1 request at a time. The first run is 1 hour after the start.

**How to fix it**: Do not start a run while one is active. Make the first run at the start.

### Data: Medium risk, partly checked

#### DAT-01: A refund cannot be connected with its booking

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Verify. Read in the contract of the payment service where `bookingId` comes from. If it cannot send it, the severity is high. | [T-301](#5-plan) |

**What happens**: Staff cannot match a payment with a booking. If the refund message has only the payment number, the booking stays confirmed and the room stays blocked.

**Where and why**: `src/app.ts:24` expects `bookingId` in the refund message. The payment service never gets it (`src/services.ts:13-14`). The booking stores no payment number and no key (`src/store.ts:23-24`). An unknown number gets 204 without a log line.

**How to fix it**: Save the payment number with the booking. Find the booking by it in the webhook. Log a refund without a booking.

#### DAT-02: No backup of the only database is described

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Verify. Ask for the backup job and the date of the last restore test. | [T-202](#5-plan) |

**What happens**: Without a backup, a lost disk removes all bookings and guests. The hotel then does not know who arrives.

**Where and why**: All data is in one file, `bookings.db` (`src/server.ts:15`). No script or document in the repository names a backup or a restore.

**How to fix it**: Copy the database each hour to another machine with the backup function of SQLite. Test a restore, and describe it in the README.

#### DAT-03: The data of guests has no end date

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Verify. Ask if the hotel has a manual procedure. | [T-309](#5-plan) |

**What happens**: Email addresses and notes stay without a limit, so a leak shows more people.

**Where and why**: No code deletes or exports guests, bookings, notes, or old sessions. The tables are in `src/store.ts:19-24`.

**How to fix it**: Add a daily job that deletes old sessions and clears old data, after D-05.

### Delivery and operations: Medium risk, partly checked

#### OPS-01: Tests do not protect payment, access, or refunds

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Command | [T-200](#5-plan) |

**What happens**: A change can turn off the charge or open the bookings of other guests, and `npm test` still passes.

**Where and why**: `test/app.test.ts:6` is the only test. The audit made 7 single changes in a private copy, and the test stayed green for 6. Examples: no charge, no end of a session, and a refund that does not cancel.

**How to fix it**: Add a test for each rule of the README, and for a refund with a valid signature.

#### OPS-02: No automatic check before a release is in the repository

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Verify. Ask how a release is made, and look at the settings of the repository host. | [T-201](#5-plan) |

**What happens**: A release depends on the memory of one person. Nothing describes how to undo it.

**Where and why**: None of the 12 committed files is a pipeline or a deployment file. `package.json:11-12` has the commands, but nothing starts them. Node.js ran a file with a type error, which `npm run check` refused.

**How to fix it**: Run `npm ci`, `npm run check`, and `npm test` for each change. Write the steps for a release and its undo in the README.

#### OPS-03: The repository has no alert for failed charges or reminders

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Medium | Verify. Ask if a log service reads the output, and who gets its alerts. | [T-203](#5-plan) |

**What happens**: The hotel can hear of a failed payment service first from its guests. A cancelled booking has no trace of the request that did it.

**Where and why**: Errors go only to the output of the process (`src/app.ts:94`, `src/server.ts:22`). The log level is `warn` (`src/app.ts:89`), so bookings and refunds leave no line. No route shows the health of the server.

**How to fix it**: Log each charge, booking, and refund with the booking number, without card or email. Send an alert for errors. Add a health route.

#### OPS-04: The database file depends on the folder of the start

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Code | [T-202](#5-plan) |

**What happens**: A start from a new folder runs with an empty hotel and no error. `npm start` in the same folder is safe.

**Where and why**: `src/server.ts:15` opens the relative path `bookings.db`. `src/store.ts:20-24` creates missing tables without a message.

**How to fix it**: Read the path from a required setting, as for `PAYMENT_URL`.

### Dependencies and versions: Low risk

#### DEP-01: Nothing in the repository reports new advisories or updates

| Severity | Proof | Task |
| :--- | :--- | :--- |
| Low | Verify. Look at the settings of the repository host. | [T-201](#5-plan) |

**What happens**: A later advisory in `fastify` or `zod` can stay open, and nobody sees it.

**Where and why**: The 12 committed files have no configuration for updates and no pipeline with `npm audit`. Today all is current: `npm audit` and `osv-scanner` found 0 advisories, and `npm outdated` found 0 packages.

**How to fix it**: Turn on automatic update requests. Run `npm audit` in the pipeline.

### Architecture: No problem found

### Performance: No problem found

## 5. Plan

| Task | Title | Findings | Size | One person | One coding agent | Depends on | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T-100 | Protect the staff route | [SEC-01](#sec-01-anybody-can-read-bookings-without-a-sign-in) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-101 | Check the sender of refund messages | [SEC-02](#sec-02-anybody-can-cancel-each-booking-with-a-false-refund-message) | M | 1 to 2 days | 10 to 30 minutes | None | Open |
| T-102 | Limit what a guest can change | [SEC-03](#sec-03-a-guest-can-change-the-dates-room-price-and-status-of-a-booking), [COR-08](#cor-08-a-cancelled-booking-can-still-be-changed) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-103 | Refuse a booking when the charge fails | [COR-01](#cor-01-a-declined-card-gives-a-confirmed-booking) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-104 | Calculate nights in UTC | [COR-02](#cor-02-a-stay-over-the-change-to-summer-time-costs-1-night-less) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| Task | Title | Findings | Size | One person | One coding agent | Depends on | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T-200 | Test the rules of the README | [OPS-01](#ops-01-tests-do-not-protect-payment-access-or-refunds) | M | 1 to 2 days | 10 to 30 minutes | None | Open |
| T-201 | Add a pipeline and automatic updates | [OPS-02](#ops-02-no-automatic-check-before-a-release-is-in-the-repository), [DEP-01](#dep-01-nothing-in-the-repository-reports-new-advisories-or-updates) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-202 | Back up the database and fix its path | [DAT-02](#dat-02-no-backup-of-the-only-database-is-described), [OPS-04](#ops-04-the-database-file-depends-on-the-folder-of-the-start) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-203 | Add logs, an alert, and a health route | [OPS-03](#ops-03-the-repository-has-no-alert-for-failed-charges-or-reminders) | M | 1 to 2 days | 10 to 30 minutes | T-103 | Open |
| Task | Title | Findings | Size | One person | One coding agent | Depends on | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T-300 | Save a pending booking before the charge | [COR-03](#cor-03-two-guests-can-pay-for-the-same-room-and-night), [COR-04](#cor-04-one-payment-can-confirm-more-than-one-booking), [REL-01](#rel-01-a-guest-can-pay-and-get-no-booking-and-no-record-exists) | L | 3 to 5 days | 30 to 90 minutes | T-103, [D-03](#d-03) | Open |
| T-301 | Connect refunds with payments | [DAT-01](#dat-01-a-refund-cannot-be-connected-with-its-booking) | S | 1 to 4 hours | 5 to 10 minutes | T-101, T-300 | Open |
| T-302 | Remove the password hash from the profile | [SEC-04](#sec-04-the-profile-route-sends-the-password-hash) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-303 | Give staff the full list | [COR-05](#cor-05-staff-do-not-see-bookings-after-the-newest-200) | S | 1 to 4 hours | 5 to 10 minutes | T-100 | Open |
| T-304 | Limit the dates of a stay | [COR-06](#cor-06-a-stay-in-the-past-or-of-100-years-is-charged) | S | 1 to 4 hours | 5 to 10 minutes | [D-02](#d-02) | Open |
| T-305 | Compare the price with the accepted total | [COR-07](#cor-07-the-price-can-change-between-the-room-list-and-the-charge) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-306 | Name and check the sign-in | [SEC-05](#sec-05-no-code-in-this-repository-creates-or-ends-a-session) | S | 1 to 4 hours | 5 to 10 minutes | [D-04](#d-04) | Open |
| T-307 | Limit booking attempts | [SEC-06](#sec-06-a-signed-in-guest-can-try-cards-without-a-limit) | S | 1 to 4 hours | 5 to 10 minutes | T-103 | Open |
| T-308 | Close the port and describe the proxy | [SEC-07](#sec-07-the-server-uses-http-without-encryption-on-all-network-addresses) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |
| T-309 | Delete old data of guests | [DAT-03](#dat-03-the-data-of-guests-has-no-end-date) | M | 1 to 2 days | 10 to 30 minutes | [D-05](#d-05) | Open |
| Task | Title | Findings | Size | One person | One coding agent | Depends on | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T-400 | Make reminders safe to repeat | [REL-02](#rel-02-a-reminder-that-fails-once-is-never-sent), [REL-04](#rel-04-reminder-runs-can-overlap-and-a-restart-delays-them), [COR-09](#cor-09-the-reminder-job-calculates-tomorrow-as-24-hours) | M | 1 to 2 days | 10 to 30 minutes | None | Open |
| T-401 | Limit the time of a stop | [REL-03](#rel-03-a-stop-of-the-server-can-take-74-seconds) | S | 1 to 4 hours | 5 to 10 minutes | None | Open |

## 6. Decisions

### D-01

**Can people outside the hotel reach the API now?**

- **Status**: Open
- **Options**: Close `/admin` and `/webhooks` from outside until the fixes are released, or leave them open.
- **Recommendation**: If the API is live, close both now. Refund messages then need manual work until T-101 is done.
- **Waits for it**: T-100 and T-101 do not wait. The decision limits the risk until then.

### D-02

**What are the longest stay and the earliest arrival?**

- **Status**: Open
- **Options**: A limit of 30 nights, another limit, or no limit.
- **Recommendation**: 30 nights, and no arrival before today in Berlin. Staff can make exceptions by hand.
- **Waits for it**: T-304.

### D-03

**How long does an unclear payment keep the room?**

- **Status**: Open
- **Options**: Release the room after a fixed time, or keep it until staff check the payment.
- **Recommendation**: Ask the payment service for the result. If it has no such request, keep the room and tell staff. Do not release a room that can be paid.
- **Waits for it**: T-300.

### D-04

**Which program does the sign-in, and who maintains it?**

- **Status**: Open
- **Options**: Name the existing program and audit it, or add the sign-in to this project.
- **Recommendation**: Name it in the README, and include it in the next audit.
- **Waits for it**: T-306.

### D-05

**How long does the hotel keep the data of guests?**

- **Status**: Open
- **Options**: A time limit for each type of data, or no limit.
- **Recommendation**: Set the limits with legal advice, because invoices and notes can have different rules.
- **Waits for it**: T-309.

## 7. Scope and scores

### What was checked

| Area | Checked | Note |
| :--- | :--- | :--- |
| Security | Partly | The sign-in, the password hash, and the production network are not in the repository. |
| Correctness | Partly | All flows were tested. The contracts of the payment and mail services are not in the repository. |
| Reliability | Yes | Tested with local fakes for the payment and mail services. |
| Performance | Yes | The check for a free room took 6.58 ms with 20001 bookings. No load test was made. |
| Architecture | Yes | 6 source files with no circle between them. |
| Data | Partly | Backups and the existing data could not be checked. |
| Delivery and operations | Partly | No access to production, alerts, or the settings of the repository host. |
| Dependencies and versions | Yes | From the lock file and public registries on 2026-12-26. |

### What was not checked

- The real contracts of the payment and mail services: the fields, the signature, and the treatment of a repeated key.
- The program that creates sessions, guests, and rooms, with its password hash and limits.
- Production: the proxy, the network, backups, alerts, logs, and the way of a release.
- The existing database: bookings that a defect already changed.
- The tests on Node.js 24. The audit used Node.js 26.15.1.
- `node:sqlite` has no stack checklist. The reviewers used the documentation of Node.js.
- A load with many users at the same time.

### What the scores mean

| Severity | CVSS 3.1 score | Meaning |
| :--- | :--- | :--- |
| Critical | 9.0 to 10.0 | It causes loss now, or anybody without an account can cause it |
| High | 7.0 to 8.9 | It can cause a money error, data loss, access to data of others, or a failure that nobody sees |
| Medium | 4.0 to 6.9 | A real defect or risk with a limited effect |
| Low | 0.1 to 3.9 | A small effect, or a condition that is not present today |

- **Severity** is the rating for this project. Each finding has one.
- **CVSS** is the public standard for the score of a security problem. Only findings of security or cryptography and known vulnerabilities have it; the others show "n/a". It does not measure other defects, such as a wrong total. This audit chose the values, and a script calculated the score.
- **CWE** is the public list of types of weakness. **CVE** is the public ID of a known vulnerability in a package. A defect in the code of this project has no CVE.
- **Proof** says how the audit knows it. `Test`: a test showed it. `Command`: the output of a tool shows it. `Code`: the lines show it. `Verify`: it is probable, but somebody must check it.
