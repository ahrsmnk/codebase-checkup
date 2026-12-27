# Support assistant

The support service of an online shop. A language model answers customers, and helps the support team with mails.

**Chat.** A signed-in customer asks about the own orders. The assistant can look up an order, search the help pages, make a refund, and give the chat to a person of the team.

**Mails.** Anybody can write to the support address. The service sorts each new mail, and writes a short summary for the team. The team reads the list in the browser, at `GET /team/mails`, and answers the mails.

Rules of the business:

- A customer sees only the own orders.
- The assistant refunds at most 50 euros for each order. The team does larger refunds.
- The company of the model gets only what an answer needs: state, date, and articles of an order. It never gets addresses, telephone numbers, or card data.
- Each mail stays in the list "open" until it has a summary.
- A customer can send 50 messages in a day.
- The chat page says that a machine writes the answers and that they can be wrong.
- Only the team writes the help pages. Everybody can read them.
- The settings of the model are chosen for speed and price on purpose.

Start: `npm start` with `ANTHROPIC_API_KEY`, `MODEL`, `MAIL_TOKEN`, and `TEAM_TOKEN`. There is one instance. The shop puts orders, sessions, and help pages in the database, and the mail server calls `POST /mails` with `MAIL_TOKEN`. The proxy in front adds HTTPS, limits the number of requests, and lets only the network of the team open `/team`. Tests: `npm test`.
