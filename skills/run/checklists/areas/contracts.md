---
prefix: INT
label: Between the parts
scopes: all, related
---

# Between the parts

Use this when two sides of a connection are in the copy. Put both sides next to each other. Cite both.

- **Fields**: for each request in a costly flow, compare the names, types, required fields, lengths, patterns, and permitted values on both sides. Look for casts and optional marks that hide a difference.
- **Answers**: which states and enum values can the server send? Does the client handle each one, also the failed, empty, and new ones? Does a loop that waits for an end know each end?
- **Errors**: which status codes and error codes does the server send, and what does the client show? Which errors look the same to the user but are not?
- **Validation**: is the same rule on both sides? Try names with accents, hyphens, and apostrophes, and long or empty values.
- **Calculation**: which values does the server calculate again and which does it take from the client? Does the user see the final one before it is stored?
- **Access**: does each permission of the client exist on the server? Which roles does the server refuse where the client shows the action?
- **Repeat and time**: do create requests have a key against repeats? Which side has a time limit, and which one is shorter?
- **Dates, zones, paging, sorting**: the same meaning on both sides?
- **Configuration**: do names of variables, secrets, ports, health paths, queues, and buckets agree between the code, the pipeline, and the infrastructure? Which values are set in one and read in none?
- **Order of release**: can an old client work with a new server, and a new client with an old one? Who checks it? Installed mobile apps stay old for months: compare the server also with the oldest version that is still supported.
- **Test data**: do the fake answers in the tests have the form of the real contract?
