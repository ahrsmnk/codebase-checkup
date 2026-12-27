---
detect: redis, ioredis, redis-py, go-redis, StackExchange.Redis, Jedis, Lettuce, BullMQ, Sidekiq, Celery with Redis, a redis or valkey image, or an ElastiCache or MemoryDB resource
---

# Redis, Valkey

First make a list of the uses: cache, sessions, limits, locks, queues, or the only place of some data. Each use needs different settings, and one server for all of them is often the defect.

- **Loss of data**: which data exists only here? Compare it with the persistence (snapshots lose minutes, an append-only file normally up to 1 second), and with the change to a replica, which can lose confirmed writes.
- **Full memory**: which `maxmemory-policy` is set? `noeviction` refuses writes, `allkeys-*` also deletes sessions, locks, and jobs. A queue needs `noeviction`; a cache needs an eviction.
- **Expiry**: which keys have no end? `SET` on an existing key removes its end, if `KEEPTTL` or a new end is missing. `INCR` and then `EXPIRE` are 2 steps: after a failure between them, a limit or a counter stays without an end.
- **Read, decide, write**: 2 commands are not one step. Look for one atomic command, a script, or `WATCH`. `MULTI` does not undo the first commands when a later one fails. A pipeline is not a transaction.
- **Locks**: is the lock set with `NX` and an end in one command? Can the work take longer than the lock, so that a second process starts? Is the lock deleted only by its owner, with a random value and a compare-and-delete in one step? Where a double effect costs money, a lock is not enough: the database or the other service must refuse the second one.
- **Cache**: is it cleared after each change, also after a failure and in the correct order with the transaction? Can the key mix users, tenants, languages, or versions of the format? What happens when many requests miss the same key at the same time?
- **Failure**: what does each use do when Redis is away or slow? Does a limit then let all through or block all, and is that on purpose? Are there time limits, and does the client collect commands without an end while it is offline?
- **Slow commands**: `KEYS`, `SMEMBERS` or `HGETALL` on large keys, `FLUSHALL`, long scripts. They block all clients.
- **Publish and subscribe**: a message for a client that is not connected is lost. Streams need a group, a confirmation, a check of old open messages, and a limit of length.
- **Access**: a server without a password, without TLS outside of a private network, or open to other services. Text from outside in a key name or in a script. Personal data in keys.
- Do not connect to a server. Use the code and the configuration.
