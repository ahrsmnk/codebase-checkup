# Wallet

An app for iOS and Android. A person sees their accounts and sends money to other people. The server is not in this repository.

- A person types amounts with the separator of their language: `12,50` in German, `12.50` in English.
- The server makes one transfer for each request. If a request has the header `Idempotency-Key`, the server makes a transfer only once for that key.
- Another app can open the transfer screen with `wallet://transfer?to=...&amount=...`. The person always confirms a transfer.
- After sign-out, nothing of the person stays on the phone.
- When the history cannot load, the app says so.
- `EXPO_PUBLIC_API_URL` is the public address of the server.

Start: `npx expo start`. Types: `npm run check`. Tests: `npm test`.
