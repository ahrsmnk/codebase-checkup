---
detect: Npgsql, pg, postgres.js, psycopg, asyncpg, pgx, lib/pq, an ORM with the postgresql provider, a postgres image, or an RDS or Aurora PostgreSQL resource
---

# PostgreSQL

- **Types**: money in `float` or `real`, `timestamp` without a time zone, text where a constraint must exist, identifiers that can run out.
- **Constraints**: rules only in the code. A unique rule that ignores deleted rows or allows many nulls. Foreign keys without an index.
- **Migrations**: an index without `CONCURRENTLY` on a large table, a new required column without a default, a changed type that rewrites the table, a rename while the old version runs, no `lock_timeout`.
- **Transactions**: read, decide, write without a lock or a version. The isolation level for balances and counters. An outside call inside an open transaction.
- **Queries**: `LIKE '%x%'` without an index that helps, `OFFSET` for deep pages, functions on indexed columns, sorting without a stable key.
- **Connections**: size of the pool multiplied by the number of instances, compared with the limit of the server. A pooler in transaction mode together with session features.
- **Access**: an application that signs in as the owner or as a superuser. Encryption in transit that is not checked. Row security that the table owner goes around.
- **Operation**: backups, time of recovery, deletion protection, logs of slow queries, minor version updates.
- Do not connect to a database. Use migrations, models, and configuration.
