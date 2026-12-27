# Event tickets

The server of a shop for concert tickets. Two or more instances of the web service (`npm start`) and of the worker (`npm run worker`) run at the same time. Each one can stop and start at any time, for example at a release.

Rules of the business:

- An event never sells more tickets than it has seats.
- Each paid order gets its ticket mail, also when a worker stops in the middle of the work. A second copy of the same ticket mail is no problem.
- A refund is paid one time. The bank can need up to 30 seconds for its answer, and it does not recognize repeats.
- Sign-in uses a code of 6 digits by mail. A code is valid for 10 minutes and for 5 wrong tries.
- A person can write one review for each event.
- Scans at the entrance show who was where, so we delete them after 90 days.
- The list of events can be 30 seconds old. The number of page views is only for fun, and some views can be lost.
- The shop is open day and night. The table `orders` has about 40 million rows, with some new ones each second. The release runs `npm run migrate` while the old version works.

Data: MySQL 8.4 has events, orders, and payments. MongoDB, a replica set with the default settings, has reviews, scans, and page views. Redis has sessions, sign-in codes, locks, and the cache of events. It uses `noeviction`, and an alert comes at 70% memory. RabbitMQ has the queues `tickets` and `refunds`.

Settings: `MYSQL_URL`, `MONGO_URL`, `REDIS_URL`, `RABBIT_URL`, `SERVICES_TOKEN`. All 4 servers are in a private network, with a password and TLS. A proxy in front of the service adds HTTPS and limits the number of requests for each address. The team has backups of MySQL and MongoDB, and tests a restore each month. Tests: `npm test`.
