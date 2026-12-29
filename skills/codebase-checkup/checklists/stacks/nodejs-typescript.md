---
detect: package.json with a server framework (express, fastify, @nestjs/core, koa, hono, @hapi/hapi, @trpc/server, @apollo/server, next, nuxt), or a Node.js, Bun, or Deno service or worker without one
---

# Node.js backend (TypeScript)

First the common part, then only the frameworks that the project uses. For Next.js and Nuxt, this file is for the code that runs on the server.

## Common
- **Routes**: list all with their guards. Look at the order of middleware, routers that are mounted before the sign-in check, and records that are loaded by ID with no owner or tenant filter.
- **Validation**: types disappear at run time. Which bodies, queries, parameters, headers, messages, and environment variables have no check (Zod, class-validator, TypeBox, or similar)? Where does `as` or `any` replace it? A query parameter can be an array or an object.
- **Mass assignment**: `...req.body` or `data: body` into a model. Merging of foreign objects (`__proto__`).
- **Promises**: a promise that nobody waits for, `async` in `forEach`, `Promise.all` that leaves work running after one error or has no limit, an unhandled rejection that stops the process.
- **Event loop**: synchronous files, encryption, or compression in a request, large JSON, regular expressions that a foreign text makes slow.
- **Shared state**: a module variable that holds data of a request or a user, memory caches and limits with more than one instance.
- **Outside calls**: `fetch` without `AbortSignal` or a check of `ok`, repeats of requests that must not repeat, URLs from outside.
- **Database** (Prisma, TypeORM, Drizzle, Sequelize, Knex, Mongoose): a query for each row, calls inside a transaction that use the client outside it, raw queries with text from outside, `synchronize: true` or `db push` in production, a new client for each request, operators in a MongoDB filter from the body.
- **Numbers and time**: `number` for money, `Decimal` or `bigint` that becomes a `number` or fails in JSON, `new Date(text)` and the zone of the server.
- **Sign-in**: JWT that is decoded and not verified, algorithm, audience, and end not checked, cookies without `HttpOnly`, `Secure`, or `SameSite`, CORS that returns each origin with credentials.
- **Security**: `createHash` for a password, `Math.random` for a token, a code, or a file name that nobody may guess, `replace` with a text or without the flag `g` (it changes only the first match), `new RegExp` with text from outside, `helmet` with `contentSecurityPolicy: false` or `frameguard: false`, `rejectUnauthorized: false`, `exec` with text from outside.
- **Jobs** (BullMQ, cron, consumers): the same job in each instance, handlers that are not safe to repeat, failed jobs that nobody sees.
- **Stop**: `SIGTERM` is handled, connections close, `npm start` as the first process of a container hides the signal.
- **TypeScript**: `strict`, `noUncheckedIndexedAccess`, a build that ignores type errors, a runner that only removes types so that nobody checks them.
- **Commands**: the scripts in `package.json`, `tsc --noEmit`, the audit and outdated commands of the package manager of the lock file. Install with `--ignore-scripts`. If a package needs its script (Prisma, native modules), say so.

## Express, Koa
- Errors in `async` handlers: does the installed major version of Express forward them? An error handler with 4 parameters after all routes. A second answer after the first one.
- `trust proxy` that does not fit the real proxies, limits of the body, security headers. In Koa: a missing `await next()`.

## Fastify
- Encapsulation: does a hook or decorator for the sign-in apply to all plugins that need it? Hooks that mix `async` and `done`.
- Routes without a schema, and answers without a response schema that send too many fields. Changes that the validator makes to the input (type conversion, removed fields).

## NestJS
- Is the `ValidationPipe` global, with `whitelist`? DTOs that are interfaces or `import type` are not checked. Nested objects need `@ValidateNested` and `@Type`.
- Guards: global or for each controller? `@Public()` and similar marks. Do HTTP guards, pipes, and filters also apply to WebSocket, GraphQL, and message handlers?
- Request scope that spreads through the providers, `forwardRef` circles, `enableShutdownHooks` that is missing, entities that go out without a serializer.

## Hono, tRPC, GraphQL
- Hono: validators whose result is not used, middleware that is registered after the route, differences between the runtimes.
- tRPC: `publicProcedure` that changes data, no `input`, errors with internal text.
- GraphQL: permission for each field and not only for the query, depth and cost limits, a query for each row without a loader, introspection when it is not on purpose.

## Next.js, Nuxt
- Each server action and route handler is a public endpoint: does it check the sign-in, the permission, and the input itself? A check only in the middleware or the layout is not enough.
- Secrets or full records in props of client components or in the page payload, `NEXT_PUBLIC_` and `runtimeConfig.public`.
- A cache that holds data of one user for others. Which defaults does the installed version have? Data that is not refreshed after a change.
