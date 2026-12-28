---
detect: mysql, mysql2, mysqlclient, PyMySQL, go-sql-driver/mysql, MySqlConnector, Pomelo, an ORM with the mysql or mariadb provider, a mysql or mariadb image, or an RDS or Aurora MySQL resource
---

# MySQL, MariaDB

MySQL and MariaDB are different products. Find out which one runs and in which version, and use its own documentation.

- **Transactions**: the default isolation level `REPEATABLE READ` does not protect "read, decide, write". A normal `SELECT` reads an old state and takes no lock, so 2 transactions can both read the last free item. Look for `FOR UPDATE`, one `UPDATE` with the condition in `WHERE` and a check of the changed rows, or a version column.
- **Locks**: an `UPDATE` or `DELETE` without a fitting index locks far more rows than it changes. Is a deadlock (1213) or a lock timeout (1205) handled? A deadlock ends the full transaction, but a lock timeout normally ends only the statement: the code must not continue and commit.
- **Schema changes**: they commit the open transaction and cannot be undone by `ROLLBACK`, so a migration that fails in the middle stays half done. Which statement copies the table and blocks writes, for example a changed column type? `ALGORITHM` and `LOCK` in the statement make it fail instead of block. Also a fast change waits for each long transaction, and new queries wait behind it.
- **Text**: the default collation ignores capital letters and accents. Is that correct for codes, tokens, and user names, in `WHERE` and in unique rules? `utf8` can mean 3 bytes, which refuses emoji. Different collations in a join prevent the use of an index.
- **Values**: does the connection use strict mode? Without it, wrong values are cut or changed with only a warning. Comparing a text column with a number turns the text into a number, and does not use the index. `ON DUPLICATE KEY UPDATE`, `REPLACE` (it deletes the row first), and `INSERT IGNORE` (it also hides other errors).
- **Types**: money in `FLOAT` or `DOUBLE`, `TIMESTAMP` after the year 2038, `DATETIME` without a known zone, `INT` identifiers that can run out, `BIGINT` that loses digits in JavaScript.
- **Keys**: a random primary key (UUID as text) makes each index larger and inserts slower. Tables that do not use InnoDB have no transactions and no foreign keys.
- **Copies for reading**: a read directly after a write can go to a copy that is behind.
- **Connections**: size of the pool multiplied by the number of instances, compared with `max_connections`. Settings of a session that stay on a connection of the pool. `multipleStatements` together with text from outside.
- **Access and operation**: an application user with all rights or with `%` as host, encryption in transit that is not required, backups that are consistent, a proof of a restore, the log of slow queries.
- Do not connect to a database. Use migrations, models, and configuration.
