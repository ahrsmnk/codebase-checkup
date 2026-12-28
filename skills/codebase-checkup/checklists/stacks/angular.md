---
detect: package.json with "@angular/core", or angular.json
---

# Angular

The defaults changed between major versions (change detection without Zone.js, the strategy for components, standalone components, signals). Find out the installed version and its defaults before you judge.

- **Page that does not change**: does the app run without Zone.js, or with `OnPush`? Then a normal field that is set in `subscribe`, a timer, or after `await` does not update the page. Look for signals, the `async` pipe, or `markForCheck`. A list or an object in a signal that is changed in place is also not seen.
- **Requests that never go out**: an `Observable` of `HttpClient` does nothing without `subscribe`, the `async` pipe, or `firstValueFrom`. Look at each `post`, `put`, `patch`, and `delete`. The opposite: 2 subscriptions send 2 requests.
- **Subscriptions**: `interval`, `valueChanges`, events of the router or a socket without `takeUntilDestroyed`, the `async` pipe, or another end. They continue after the page is closed, and each visit adds one.
- **Races and repeats**: `mergeMap` or a nested `subscribe` where `switchMap` is necessary (search), `switchMap` where a save must not be cancelled, a double click that sends 2 times (`exhaustMap`, a disabled button). `retry` on a request that must not repeat.
- **Errors**: an error ends the stream. After it, a search or a poll never runs again, if `catchError` is outside of the inner request. `subscribe` without an error handler, `catchError` that returns an empty value as if it were an answer. Reading the value of a resource in the state "error" fails.
- **Effects**: an `effect` that copies one signal into another, or server data into a form: it overwrites the input of the user. Reads after `await` are not tracked. `untracked` where a read must not start the effect again.
- **Forms**: `disabled` controls are missing in `form.value` (`getRawValue`), errors that nobody shows, a submit that does not check `invalid`, a form that is reset before the answer.
- **Security**: `bypassSecurityTrust...`, direct access to the DOM (`nativeElement.innerHTML`), templates made from data. The protection against cross-site requests in `HttpClient` needs the cookie from the server, and does not work for absolute addresses in each version. A guard is only for the page: the server must check.
- **Interceptors**: a token that also goes to foreign addresses, several refreshes of the token at the same time, an error that is hidden for all requests.
- **Services**: `providedIn: 'root'` keeps its state after sign-out. On the server (SSR), state outside of the injector is shared by all users, and `TransferState` puts full answers into the page.
- **Lists**: `track` with the index or the object, where rows can move and hold state.
- **Type holes**: `any`, `!`, `http.get<Type>()` does not check the answer, `strictTemplates` is off.
- **Commands**: the scripts in `package.json`, `ng build` for production (it checks templates and budgets), the audit and outdated commands of the package manager. Install with `--ignore-scripts`.
