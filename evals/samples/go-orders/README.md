# Orders

An API for shops. Each shop has users, products, and orders. A shop sees only its own data.

- An order lowers the stock. An order for more than the stock is refused.
- Prices are in the currency of the shop, with 2 decimals. The total has the tax of the shop, rounded to the cent.
- A shop can change the note and the priority of an order until it is shipped. A field that is not sent stays the same.
- After an order, the customer gets a confirmation through the mail service.
- `/health` is public on purpose. The load balancer uses it.

Start: `go run .` with `MAIL_URL`. Tests: `go test ./...`.
