# Bookings

An API for a small hotel. Guests book rooms and pay by card. Staff see all bookings.

- A room has at most one booking for a night. The day of departure is free for the next guest.
- The price is the number of nights multiplied by the price of the room, in cents.
- A booking is confirmed only when the card was charged. If the charge fails, there is no booking.
- A guest can change the note and the number of people, and nothing else.
- The hotel is in Berlin. The server uses the time zone of the hotel (`TZ=Europe/Berlin`).
- `GET /rooms` is public on purpose. All other routes need a sign-in, and `/admin` needs the role `staff`.
- The mail service permits 1 request at a time.

Start: `npm start` with `PAYMENT_URL`, `MAIL_URL`, and `WEBHOOK_SECRET`. Tests: `npm test`. Types: `npm run check`.
