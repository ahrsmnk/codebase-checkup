---
detect: kafkajs, confluent-kafka, franz-go, sarama, librdkafka, amqplib, pika, amqp091-go, RabbitMQ.Client, MassTransit, Celery, an SQS or SNS client, a kafka, redpanda, or rabbitmq image, or an SQS, SNS, MSK, or Amazon MQ resource
---

# Message queues: Kafka, RabbitMQ, SQS

First the common part, then only the products that the project uses. Follow each type of message from the change that causes it to its last effect.

## Common
- **Send**: is the message sent before the transaction of the database ends, or can the process stop between the two? Then a message exists without the change, or the change without a message. Is there an outbox, or a job that finds what is missing? Does the code wait for the confirmation of the broker and handle a refusal?
- **Receive**: is a message confirmed only after its work is done and stored? When is it confirmed too early, so that a stop loses it?
- **Repeats**: each message can come 2 times. What does the second one do: a second payment, mail, or count? Where is the message ID or the business key stored, and in the same transaction as the effect?
- **Messages that always fail**: is there a limit of tries, a wait between them, and a place for the failed ones? Who sees that place, and how are they processed again? Does one bad message block the others?
- **Order**: which rule needs an order? Does it still hold with more than one consumer, after a repeat, and after a move to the place for failed messages?
- **Format**: can old and new versions of sender and receiver run at the same time? What does a receiver do with an unknown type or field?
- **Amount**: how many messages does one consumer take at the same time? What grows when the consumers are slower than the senders, and who gets an alert?
- **Stop**: does a consumer finish or give back its open messages at `SIGTERM`?
- Messages with personal data, secrets, or large content. Who can read and send?
- Do not connect to a broker, and do not send or receive messages.

## Kafka
- `enable.auto.commit` is on by default. It is safe only when all records of a `poll` are done before the next one. Work in another thread or without waiting loses records.
- Work that is longer than `max.poll.interval.ms` gives the partition to another consumer, and the records are processed again.
- One bad record stops its partition, or is skipped silently: which one, and who knows?
- `acks`, `enable.idempotence`, and the defaults of the installed client, because clients differ. `min.insync.replicas` and the replication factor of topics that must not lose data.
- Order exists only in one partition. Is the key correct, and what happens when the number of partitions changes?
- `auto.offset.reset` for a new or expired group: `latest` can skip records, `earliest` can repeat all. How long do records stay, compared with the longest outage?

## RabbitMQ
- `noAck` or `auto_ack`: a message is lost when the consumer stops during its work.
- `nack` or `reject` with `requeue` always on: the message comes back at once, without an end. Classic queues have no limit of tries.
- Is `prefetch` set? Without it, one consumer can take all messages.
- A message survives a restart of the broker only with a durable queue **and** a persistent message. The sender knows it only with publisher confirms. `publish` or `sendToQueue` alone proves nothing.
- A message without a fitting queue is dropped silently, if `mandatory` or an alternate exchange is missing.
- Connections and channels: does the code open them again after a failure, and does it handle their `error` event?

## SQS
- Is the visibility timeout longer than the longest work? With Lambda, compare it with the time limit of the function. If not, a second consumer starts the same message.
- With Lambda and batches: one failed message brings back all of them, if `ReportBatchItemFailures` is missing in the configuration **or** in the answer of the function.
- `maxReceiveCount` and the dead-letter queue. In a standard queue, the age of the message continues there, so its retention must be longer than that of the source. Is there an alert on it?
- FIFO: the group ID decides the order and how much runs at the same time. The removal of duplicates works only for 5 minutes.
- The queue policy: who can send, and is SNS or S3 limited to the correct source?
