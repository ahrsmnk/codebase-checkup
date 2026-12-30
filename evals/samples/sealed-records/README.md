# Sealed records

A service for family lawyers. A lawyer stores the record of an adoption, and the child can read it as an adult. So a record must stay secret for **30 years**, and it must be possible to prove that nobody changed it.

Rules:

- Records are encrypted in the database with the main key. Somebody who can write to the database cannot change a record without an error at the next read.
- The main key is replaced each year. Old records stay readable.
- A lawyer can correct a record. The old text is not kept.
- The backup is encrypted with the passphrase of the office. Nobody can change a backup without an error when it is read. The disk with the backups can be stolen, so guessing the passphrase must be slow.
- Each record has a receipt with a signature. A court must be able to trust it for 30 years.
- A copy of each record goes to the state archive. The archive gives us its public RSA key, and keeps the copies for 30 years. Its format has a field for the algorithm, and it accepts new ones.
- The connection to the notary service carries the full text. It should use the best protection that Node.js offers.

Start: `npm start` with `MAIN_KEY` (32 bytes in base64), `ARCHIVE_KEY` (a public key in PEM), and `RECEIPT_KEY` (from `npm run make-receipt-key`). `npm run backup` runs each night with `BACKUP_PASSPHRASE`. A proxy in front of the service adds HTTPS, checks the sign-in, and limits the number of requests. It sets the header `x-lawyer`, and removes the value of the client. Tests: `npm test`.
