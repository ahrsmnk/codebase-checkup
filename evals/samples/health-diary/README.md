# Health diary

A website where people write how they feel each day. Diary texts, moods, and photos are about health, so privacy is the most important promise of the product.

What we tell people:

- Diary texts, moods, photos, and searches stay on our servers. No other company gets them.
- We count visits with an outside service only after a person says yes. A person can say no, or change the choice later.
- The monthly mail is only for people who want it. The choice can be changed at any time.
- We ask only for data that the diary needs.
- Sign-in records have the network address. We keep them for 30 days, to find attacks.
- "Delete my account" removes all data at once: on our servers and at the mail service. Only payments stay, for 10 years, because the tax office requires them. The page says so.
- "Get my data" gives a copy of the account, the diary, and the payments.

Other companies: visit counter (`visits.example.com`), error reports (`errors.example.com`), mail service (`mail.example.com`). The mail service gets the email address, because it sends the mails.

Start: `npm start` with `MAIL_TOKEN`. A timer of the server runs `npm run cleanup` each night and `npm run monthly-mail` each month. Tests: `npm test`. A proxy in front of the service adds HTTPS and limits the number of requests.
