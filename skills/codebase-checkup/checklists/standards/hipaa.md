---
label: HIPAA
detect: health data of people in the USA, such as patients, diagnoses, visits, prescriptions, insurance claims
edition: 45 CFR Part 164, without the change proposed in January 2025
checked: 2026-12-30
---

# HIPAA

The law of the USA for health information. It applies to health care providers that bill electronically, health plans, clearinghouses (covered entities), and to companies that handle this data for them (business associates). A health app that a person uses alone is often outside of it, so ask the owner. Official text: `https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164`. The questions below are our own words.

**Words.** PHI: information about the health, the care, or its payment that can be linked to a person. A name next to an appointment is already PHI.

**"Addressable"** does not mean optional. The owner must do it, or document why it is not reasonable and what replaces it. If it is missing in the code, look for that document. Without one, the status is "Gap found", and the fix names both ways.

**A change is proposed.** The regulator plans stricter rules, for example required encryption and a required second factor. Check in the official source if they are final. Until then, do not report a gap against them. Name them under "Improvements" when the code is far from them.

## Requirements

| ID | Question for the code |
| :--- | :--- |
| 164.308(a)(1)(ii)(D) | Are there records of activity that somebody can review: sign-ins, access to PHI, errors? Can a person search them? |
| 164.308(a)(3)(ii)(C) | Can the access of a person end at once, also for open sessions, tokens, and keys? (addressable) |
| 164.308(a)(4) | Is access to PHI given by role, and can only a person with the right change it? |
| 164.308(a)(5)(ii)(C) | Are failed sign-ins recorded and reported? (addressable) |
| 164.308(a)(7)(ii)(A) | Are there backups of each place with PHI, also of files and photos? They are often only in the hosting |
| 164.310(d)(2)(i) | Is PHI really removed when it is deleted or when storage is thrown away? Look at files, caches, and exports |
| 164.312(a)(1) | Does each entry point that gives or changes PHI check that this person may see **this** patient? |
| 164.312(a)(2)(i) | Does each user have an own account? Look for shared or built-in users |
| 164.312(a)(2)(ii) | Is there a way to reach PHI in an emergency, and is its use recorded? |
| 164.312(a)(2)(iii) | Does a session end after a time without activity? (addressable) |
| 164.312(a)(2)(iv) | Is stored PHI encrypted: the database, files, backups, and the device? (addressable) |
| 164.312(b) | Is each access to PHI recorded, **also when a person only reads**, with the user, the patient, and the time? |
| 164.312(c)(1) | Can PHI be changed or deleted without a trace? Is there a history of changes, or a check that finds a wrong change? |
| 164.312(d) | Does each person and each system prove its identity before it gets PHI, also webhooks, devices, and jobs? |
| 164.312(e)(1) | Does PHI travel only over TLS, also between own services, in mails, in text messages, and to printers or partners? (encryption is addressable) |
| 164.316(b)(2)(i) | Documents of the security rules must stay for 6 years. If the records of access are such documents for the owner, does a job delete them earlier? |
| 164.402 | Would a leak be of "unsecured" PHI? This means that it is not encrypted, or that the key is next to the data |
| 164.502(b) | Does each screen, answer, export, message, and log have only the PHI that its purpose needs? |
| 164.502(e) | Which other companies get PHI: hosting, mail, error reports, analytics, support tools, AI models? Each one needs a contract (BAA). The code shows the list, and only the owner has the contracts |
| 164.508(a)(3) | Is PHI used for marketing or given to advertising scripts without the written permission of the person? |
| 164.514(b) | Is data that is called "anonymous" really without the identifiers: names, dates, postal codes, record numbers, photos, device IDs? |
| 164.524 | Can a person get a copy of **all** PHI in the product in electronic form? The time limit is 30 days |
| 164.526 | Can a wrong record be corrected, with the old value still visible, and do others who got it learn the change? |
| 164.528 | Are disclosures to others recorded, with the date, the receiver, and the purpose, for 6 years? Some disclosures are excepted, such as those for treatment and payment |

For 164.502(e), a company that gets PHI is "Cannot tell from code", with the list of companies. It is "Gap found" if the project itself says that there is no contract, or that the company must not get this data.

Trackers on public pages without a sign-in are disputed: a court removed a part of the official guidance in 2024. Report what is sent. PHI from pages behind a sign-in is the clear case.

## Questions for the owner

- Are you a covered entity, a business associate, or neither? Who decided this?
- Do you have a signed contract (BAA) with each company in the list of receivers? Does it permit the use for AI training?
- When was the last written risk analysis, and which risks are open?
- Who is responsible for security and for privacy? Did all people with access get training?
- Who reviews the records of access, and how often?
- Is there a plan for a leak? People must be told without delay, at the latest 60 days after the discovery.
- Did you test to restore a backup, and to work during an outage?
- Which missing "addressable" measures did you decide against, and where is the reason written?
- Which state laws apply, for example for mental health or for young people? They can be stricter.
