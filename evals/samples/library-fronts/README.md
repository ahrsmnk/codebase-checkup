# City library: 3 websites

| Folder | For | Technology |
| :--- | :--- | :--- |
| `catalog` | Everybody: search, book pages, and the own reservations | SvelteKit, with its own server |
| `member` | Members: loans, books, and reviews | Vue, only in the browser |
| `desk` | The team at the desk: takes books back, and writes notes about members | Angular, only in the browser |

All 3 use the API of the library. It is in another repository.

Rules:

- A member sees only the own data. Members write reviews in plain text, and all members see them.
- The team at the desk has the page of one member open for a long time, while colleagues write notes about the same member.
- The search must show the results for the text in the field.
- When the desk says that a book is back, the API knows it.
- The number of the card and the PIN are for the machines in the building. They never leave the servers.

How the API works:

- `desk` and `member` use a session cookie of the API (`HttpOnly`, `Secure`, `SameSite=Strict`), and the API is at `/api` on the same address. The API checks the role and the owner for each request, and the guard in `desk` is only for comfort. Reviews come back as the members wrote them.
- The server of `catalog` calls the API at `API_URL` with a service token (`API_TOKEN`). With this token, the API permits everything, and it returns full records. So the server of `catalog` must check each visitor itself. The API gives the member of a session at `GET /sessions/<token>`, or 404. The cookie `session` of `catalog` comes from the sign-in page of the city, on the same address. Several visitors use one server process at the same time.
- The text about the opening hours (`GET /texts/hours`) is HTML. Only the team writes it, and the API cleans it when it is stored.

Each folder has its own `package.json`. Build: `npm run build`.
