---
detect: package.json with "react"
---

# React and TypeScript

- **Effects**: an effect that copies server data or props into state runs again on each refetch and can overwrite the input of the user. List all effects that set form state, and check their dependencies.
- **Closures**: timers, listeners, and callbacks that hold an old value. Suppressed `exhaustive-deps` warnings show where to look.
- **Server data**: keys of the query cache without the tenant, the user, or a filter; a mutation with no refresh of the lists that show it; cached data that stays after sign-out; optimistic updates without a return; refetch on focus during an edit.
- **Races**: a slow answer for an old selection that replaces a new one. No abort and no check.
- **Forms**: controlled inputs that format while the user types (separators, cursor, paste, other keyboards). Default values that are not in the options. Disabled fields that are required. A submit that closes the form before the answer.
- **Type holes**: `as`, `any`, `!`, `@ts-ignore`, answers of `fetch` that are cast and not checked. Look at `strict` and `noUncheckedIndexedAccess`.
- **Lists**: an index as key where rows can move and hold state.
- **Errors**: error boundaries around routes, rejected promises without a catch, one message for each cause.
- **Routes**: guards, deep links after sign-in, a redirect target from the URL, chunks that fail to load after a release.
- **Security**: `dangerouslySetInnerHTML`, `innerHTML` and `insertAdjacentHTML` through a ref or outside of React, `Math.random` for a value that nobody may guess, links with a scheme from data, tokens in storage, values in the bundle that must be secret (each build variable is public).
- **Build**: source maps in production, bundle size for each page, polyfills for browsers that are not supported.
- **Tests**: mocks that are nicer than the API, tests of the markup instead of behavior, no test with a refused role or a slow answer.
- **Commands**: the scripts in `package.json`, `npm audit --omit=dev`, `npm outdated`, or the same for the package manager of the lock file. Install with `--ignore-scripts`.
