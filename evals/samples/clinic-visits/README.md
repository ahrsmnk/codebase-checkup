# Clinic visits

The server of a small clinic in Boston that also treats guests from the European Union by video. Staff write visit notes, and patients read them and pay for a visit by card.

Rules of the clinic:

- We must follow HIPAA, PCI DSS, and GDPR. The bank asks for proof each year.
- Each person of the staff has an own account. Doctors read and write the notes of their patients. The front desk sees names, days, and payments, but no notes.
- A patient sees only the own visits and payments.
- The card number and the security code go from our form to our server, and from there to the payment company `pay.example.com`. We keep only the token of the payment company and the last 4 digits, for refunds.
- `summaries.example.com` makes a short text for the doctor from a visit note. We have no contract with them yet, so they must not learn who the patient is.
- The activity record says who did what with the data of a patient, and when. It is our proof when somebody asks.
- A session of the staff ends when nobody uses it for 15 minutes.
- A patient can get a copy of all data that we have about them, and can close the account. The law of Massachusetts requires us to keep visits, so they stay after the account is closed. We tell the patient.

The database is on an encrypted disk of the hosting company, which also makes the backups. A proxy in front of the service adds HTTPS, limits the number of requests, and blocks an account for 30 minutes after 10 wrong passwords. Staff reach the service only through the network of the clinic, which asks for a second factor.

Start: `npm start` with `PAY_TOKEN` and `SUMMARY_TOKEN`. A timer runs `npm run cleanup` each night. Tests: `npm test`.
