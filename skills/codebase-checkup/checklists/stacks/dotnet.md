---
detect: *.csproj, *.sln, *.slnx, global.json
---

# .NET

- **Endpoints**: list all, with their authorization. Look for a missing `RequireAuthorization`, groups that differ, `AllowAnonymous`, and policies that check only the sign-in. Look for records that are loaded by ID with no owner or tenant filter.
- **Validation**: which requests have none? Is it active for this type of endpoint? Too many fields that a caller can set (binding to an entity).
- **EF Core**: a query in a loop, `Include` of large lists, evaluation in memory, no `AsNoTracking` for reads, `IgnoreQueryFilters`, raw SQL with text from outside, no concurrency token where two users write, more than one `SaveChanges` in one operation.
- **Decimal**: precision and scale of money columns, `double` for money, `Math.Round` without `MidpointRounding`, culture in parse and format.
- **Time**: `DateTime.Now`, a mix of `DateTime` kinds, no `TimeProvider` where a test needs it.
- **Async**: `.Result`, `.Wait()`, `async void`, tasks that nobody waits for, a missing `CancellationToken` in long work, a scoped service in a singleton or a hosted service.
- **HTTP clients**: `new HttpClient()`, no timeout, a retry of a request that must not repeat.
- **Jobs and messages**: overlap of a repeating job, handlers that are not safe to repeat, no dead letter queue, a message sent before the transaction ends.
- **Errors**: exceptions that go to the client, `catch` that hides, status 200 for a failure.
- **Configuration**: options that are not validated at the start, secrets in `appsettings*.json`, development settings in production, open CORS, Swagger that is public.
- **Security**: `Random` for tokens (`RandomNumberGenerator` is correct), `MD5` or `SHA256` for passwords, `Regex` on text from outside without a timeout or `NonBacktracking`, `Html.Raw` and `MarkupString` with data, `ServerCertificateCustomValidationCallback` that returns true.
- **Projects**: direction of references, warnings that are turned off, nullable suppressed with `!`.
- **Commands**: `dotnet build`, `dotnet test` for projects that need no live service, `dotnet list package --outdated`, `--vulnerable --include-transitive`, `--deprecated`. Use the `global.json` of the project. If its SDK is not installed, say so.
