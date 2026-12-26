# Invoices

An API for small companies. Each company has customers, invoices, and attachments. A company sees only its own data.

- Invoice numbers have no gaps and no repeats inside a company. Several people of one company work at the same time.
- Amounts have 2 decimals. Tax is rounded to the cent, and a half cent goes up.
- Each customer has a usual discount. A person can give another discount for one invoice, also 0.
- An invoice is due one month after its date. If that day does not exist, it is the last day of the month.
- `POST /payments/import` takes the lines of a bank file. The answer says how many payments were stored and which lines failed.
- `GET /status` is public on purpose, for the monitoring.

Install: `pip install -r requirements.txt`. Start: `uvicorn invoices.app:app --workers 4` with `DATABASE_URL` and `TAX_URL`. Tests: `pytest`.
