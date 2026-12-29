---
detect: go.mod, go.work
---

# Go

Covers `net/http`, chi, Gin, Echo, Fiber, gRPC, `database/sql`, pgx, sqlc, and GORM.

- **Routes**: list all with their middleware. Look at the order of middleware, groups that differ, routes that are registered outside a group, `/debug/pprof` or metrics on a public port, gRPC methods without an interceptor and streams that only a unary interceptor protects.
- **After an error**: a handler that writes an error and continues without `return`. In Gin, `c.Abort` in middleware is missing.
- **Errors**: `_` in place of an error, `err` that is hidden by a new `:=`, a `nil` pointer in an `error` interface, `==` where `errors.Is` is necessary, `rows.Err()`, `Close`, and `Commit` that nobody checks, internal errors that go to the client.
- **Goroutines**: no end, no `recover` (one panic stops the process), an unprotected map or field, a send to a channel that nobody reads, a `WaitGroup.Add` inside the goroutine, a limit that is missing. For loop variables, look at the `go` line in `go.mod`.
- **Context**: `context.Background()` in a request, a request context for work that must live longer, a `cancel` that is not called. In Gin and Fiber, a context or its values used after the handler ends.
- **HTTP**: a server without timeouts, `http.DefaultClient` without a timeout, a body that is not closed, input without `MaxBytesReader`, no graceful stop.
- **JSON and validation**: a missing field is the same as zero: does an update delete a value? Fields without export or with a wrong tag, unknown fields, numbers in `any` that become `float64`, structs of the database that are bound directly to a request.
- **Database**: text that is put together to SQL (also in GORM `Where`, `Order`, `Raw`), a transaction without `defer Rollback`, a query outside the transaction inside it, pool limits, GORM `Updates` with a struct that ignores zero values, errors of GORM that nobody reads, `AutoMigrate` in production.
- **Numbers and time**: `float64` for money, integer conversion that cuts, `time.Now()` without a zone rule, `time.Time` that is compared with `==`.
- **Nil and slices**: a write to a `nil` map, a type assertion without `ok`, `append` that changes a shared array.
- **Security**: `math/rand` for tokens, `text/template` for HTML, `InsecureSkipVerify`, `exec.Command` with a shell, paths from outside, URLs from outside. The standard `regexp` does not go back, so a text cannot make it slow in that way: check only other engines.
- **Structure**: global state and `init`, interfaces with one use, circles that are solved with a common package.
- **Commands**: `go build ./...`, `go vet ./...`, `go test -race -cover ./...`, `go mod verify`, `go mod tidy -diff`, `go list -m -u all`. `staticcheck`, `golangci-lint`, and `govulncheck ./...` if they are installed. `govulncheck` shows if the code reaches the defect. Set `GOFLAGS=-mod=readonly`. Do not run `go generate`.
