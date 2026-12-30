---
label: GDPR
detect: personal data of people in the European Union or the EEA, such as accounts, orders, visits, tracking
edition: Regulation (EU) 2016/679, without the change proposed in November 2025
checked: 2026-12-30
---

# GDPR

The law of the European Union for personal data. It applies to a business in the EU, and to a business outside that offers something to people there or watches their behavior. The United Kingdom and Switzerland have their own, similar laws. Official text: `https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng`. The questions below are our own words.

**A change is proposed** (the "Digital Omnibus"). Check in the official source if it is in force. Until then, use the rules of today.

Use the table "Personal data" and the answers of the area `privacy` when they exist. If they do not, make that table first, as `checklists/areas/privacy.md` says. Do not decide if a legal basis is right: say which one the documents name, and what the code does.

## Requirements

| ID | Question for the code |
| :--- | :--- |
| Art. 5(1)(b) | Is each type of data used only for the reason that the person was told? |
| Art. 5(1)(c) | Is there data that the product asks for or records, and never uses? |
| Art. 5(1)(e) | Does each type of data have a time limit, and does a job really apply it? Look at logs, files, and backups too |
| Art. 6 | Is there a reason (legal basis) written down for each use? Does the code do something that no document names? |
| Art. 7 | Where consent is the reason: does nothing start before the "yes", is the choice stored with its date and text, and is it as easy to take back as to give? |
| Art. 8 | If children can use the product: is there an age check, and the consent of a parent below the limit of the country? |
| Art. 9 | Is there more sensitive data (health, religion, politics, sexuality, biometrics, origin)? Is there an explicit consent or another written reason, and more protection? |
| Art. 13 | Does the person get the privacy text at the moment of the collection? Does it name each purpose, receiver, and time limit that the code shows? |
| Art. 15 | Can a person get a copy of **all** their data, also from files, records of activity, and other companies? Who checks the identity first? |
| Art. 16 | Can wrong data be corrected in each place that has a copy? |
| Art. 17 | Does a deletion reach each place: tables, files, search, caches, mail lists, analytics, other companies? What stays, and for which written reason? |
| Art. 18 | Can the use of data be stopped without deleting it? |
| Art. 20 | Can a person get the data that they gave in a form that a machine reads, such as JSON or CSV? |
| Art. 21 | Can a person stop direct marketing and profiling, and does the "no" work at once in each place? |
| Art. 22 | Does the product decide alone about something important, such as credit, a price, a job, or a ban? Can a person ask for a human? |
| Art. 25 | Are the defaults the most private choice? Is a profile hidden until the person opens it? |
| Art. 28 | Which other companies get personal data? Each one needs a contract. The code shows the list, and only the owner has the contracts |
| Art. 32 | Is the protection right for the risk: encryption, access checks, recovery, tests? Use the answers of the area `security` when they exist |
| Art. 33 | Would a leak be seen? Look for records of access and alarms. The authority must know within 72 hours after the discovery, when there is a risk for people |
| Art. 44 | Does data go to a country outside of the EEA: region of the hosting, address of a service, company in the USA? List each one |

For Art. 28 and Art. 44, the status is "Cannot tell from code", with the list of companies and countries that the code shows. It is "Does not apply" only when no data leaves the product.

Cookies and similar storage have an additional law in each country (ePrivacy). Report storage that starts before the choice under Art. 7, and say that this other law also counts.

## Questions for the owner

- Do you decide what happens with the data (controller), or do you work for another business (processor)? For which data?
- Which legal basis do you use for each purpose, and where is it written?
- Do you have a list of all processing (Art. 30)?
- Do you have a contract with each company in the list of receivers, and a valid way for each transfer outside of the EEA?
- Did you make an impact assessment (Art. 35) for sensitive data, tracking, or new technology?
- Do you need a data protection officer, or a representative in the EU?
- Who answers when a person asks for their data, and do you meet the limit of one month?
- What happens in the first 72 hours after a leak?
