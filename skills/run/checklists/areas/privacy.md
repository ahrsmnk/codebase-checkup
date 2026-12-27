---
prefix: PRI
label: Privacy
scopes: frontend, mobile, backend, infrastructure
---

# Privacy

Personal data is each piece of data about a person that somebody can identify, also through an ID, a device, or an address of the network. Security asks if a stranger can get it. Privacy asks if the product itself does with it what people were told.

First make the table "Personal data", from the code: each type of data, where it comes from, where it is stored, who else gets it, how long it stays, and what removes it. Then compare it with what the product promises: the privacy text, the consent texts, the README, the store declarations, and the decisions of the owner. A difference between a promise and the code is the strongest finding.

Report facts and risks. Do not write that something is legal or illegal, and do not choose which law applies: that is a question for the owner. If no source says what is promised, write what the code does, and ask.

## Collection and use
- Which fields does the product ask for or record and never use? Which use is different from the reason that the person was given?
- Which data is more sensitive: health, religion, politics, sexuality, biometrics, children, exact location, contacts, messages, payment? Free text and photos can hold all of it. Does it get more protection than the rest?
- Is a field that is optional in the text also optional in the code? Are defaults and boxes set to "yes" before the person chooses?

## Other companies
- List each script, SDK, pixel, font, map, embedded video, and outside call. Which data does each one get: the address of the page, the title, form fields, the user ID, the network address?
- Does an address or a title hold private data (`?email=`, a search text, a token, a name), so that analytics, a `Referer` header, or a log gets it?
- What do error reports, session recordings, analytics events, support tools, and language models get? Look at the full object that is sent, not only at the fields that somebody chose: request bodies, headers, breadcrumbs, screenshots, user objects.

## Consent
- What runs before the person chooses? Follow the first visit, with nothing stored. "No choice yet" must not count as "yes". Look at scripts in HTML, tag managers, SDKs that start by themselves, and work on the server.
- Does "no" have an effect in each place: the browser, the app, the server, the mail list, and the other company? Is "no" as easy as "yes"?
- What happens when the person takes the consent back later: does running code stop, is the stored choice changed, and does the other company learn it?
- Is the choice stored with its date and the version of the text? Is it asked again when the purpose changes?
- Not a defect: storage that only the requested function needs, for example the session or the choice itself.

## Logs and copies
- Which personal data goes to logs, traces, metrics, queues, caches, exports, test data, and copies for development? Who can read them, and how long do they stay?

## Time and deletion
- Is there a time limit for each type of data, and does the job that applies it really delete? Check its units, its time zone, its condition, and that something starts it.
- Follow "delete my account" through each place of the table: tables without a foreign key, files and their previews, search indexes, caches, the mail list, analytics, and other companies. What stays, and does the person learn it?
- Is "deleted" only a mark? Who still sees the record, and when does it really go away? What happens with backups?
- Can a job, a sync, or an old device bring deleted data back?

## Rights of the person
- Can a person get a copy of their data, correct it, and object? Does the copy have each type of data in the table, and no data of other people?
- Who proves the identity of the person before the copy or the deletion?

## Mobile
- Compare the declarations with the code **and** with each SDK: `PrivacyInfo.xcprivacy`, the App Store privacy details, and the Data safety form of Google Play. The last 2 are often not in the repository: then use `Verify`, and give the list of what the code sends.
- iOS: is there a permission through App Tracking Transparency before the app or an SDK follows a person across companies? What does the app do after "no"? Does the text of each permission say the real reason?
- Which exact data is asked for when a less exact form is enough: the approximate location, the photo picker, one contact?

## Severity
- **High**: sensitive data goes to another company against the promise or without the choice of the person. Data that the product says it deleted stays and can be read. A "no" that has no effect for many people.
- **Medium**: other personal data goes to a place that nobody was told about, or it stays without an end.
- **Low**: a field that nobody uses, or a small gap in a text or an export.
