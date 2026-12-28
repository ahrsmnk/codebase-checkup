---
detect: mongodb, mongoose, pymongo, motor, the Go driver of MongoDB, MongoDB.Driver, Spring Data MongoDB, Prisma with the mongodb provider, a mongo image, or a MongoDB Atlas or DocumentDB resource
---

# MongoDB

DocumentDB and other compatible products do not have all functions of MongoDB. If the project uses one, check each function in its own documentation.

- **Unique rules**: a rule that only the code checks (`findOne`, then `insertOne`) lets 2 requests at the same time through. An `upsert` needs a unique index too. Does the code create the index, and does something run that code in production? A missing field counts as `null` in a unique index: is a partial index necessary?
- **Changes**: "read the document, change it, save all of it" loses the change of another request. Look for operators (`$inc`, `$push`, `$set`) with the condition in the filter, or a version field. In Mongoose, `save()` does not check all changes for a conflict.
- **More than one document**: is a transaction necessary? Each operation inside must get the `session`, or it runs outside the transaction. The code in the transaction can run again, so it must have no other effect, such as a mail or a payment.
- **Injection**: a filter that gets an object from a request (`{ "$ne": null }`) instead of a text. `$where` and `$function` with text from outside. Fields from a request in `$set`.
- **Expiry**: a TTL index works only on a field with a real date, or an array with dates. A number or a text never expires, and there is no error. The deletion comes later than the end, so the code must also check the end where it matters.
- **Writes**: which `writeConcern` do the connection and the operation use? With less than `majority`, a confirmed write can be lost when the main server changes. Is the result checked (`matchedCount`, `modifiedCount`)?
- **Reads**: `secondary` or `secondaryPreferred` can give old data, also directly after a write.
- **Queries**: filters and sorts without a fitting index, the order of fields in a compound index, regular expressions without a fixed start, large `skip`, a query for each document, no limit.
- **Shape**: arrays that grow without an end (a document has a limit of 16 MB), old documents without a new field, fields with 2 types, no schema check in the database.
- **Connections**: one client for each process, not for each request. Size of the pool multiplied by the number of instances.
- **Access and operation**: a server without sign-in or open to all addresses, an application user with too many rights, backups and a proof of a restore. A single server without a replica set has no transactions.
- Do not connect to a database. Use models, indexes in the code, and configuration.
