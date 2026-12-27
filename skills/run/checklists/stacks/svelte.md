---
detect: package.json with "svelte" or "@sveltejs/kit"
---

# Svelte and SvelteKit

Find out the installed major versions first: runes (`$state`, `$derived`, `$effect`) and the older `$:` and stores have different traps, and both can be in one project. For the server part of SvelteKit, also use `nodejs-typescript.md`.

## Svelte
- **Lost connection**: a value that is taken out of `$state` or `$props` by destructuring, or read one time into a constant, does not follow changes. For example `let title = data.title` in a page that stays open while `data` changes. Instances of classes, `Map`, `Set`, and `Date` are not followed by themselves.
- **Effects**: an `$effect` that copies state or server data into other state: `$derived` is correct, and the copy overwrites the input of the user. Reads after `await` or in a timer are not tracked. No cleanup function for timers, listeners, and requests. An effect that changes what it reads.
- **Races**: a slow answer for an old selection that replaces a new one.
- **Lists**: `{#each}` without a key, where rows can move and hold state.
- **Older code**: `$:` runs only when the names in its own line change, `array.push` without an assignment, `subscribe` without `unsubscribe`.
- **Security**: `{@html}`, `href` with a scheme from data.

## SvelteKit
- **Shared state on the server**: a variable, a store, or `$state` in a module is shared by **all** users of the process. Look for each write in `load`, in an action, in `hooks.server`, and while a page is rendered. Data of a user belongs in `event.locals`, in the result of `load`, or in the context.
- **Permission**: a check in `+layout.server` does not protect the pages below it: `load` functions run at the same time, a layout does not run again on each navigation, and it never runs for **actions**, `+server` files, and remote functions. Is there a check in `hooks.server` or in each function? `params`, `url`, and the form are input from outside.
- **Data for the browser**: all that a server `load`, an action, or a remote function returns can be read in the page, also fields that the page does not show. Look for full records. A `load` in `+page.js` runs in the browser too, so it can hold no secret.
- **Refresh**: `load` runs again only for what it reads (`params`, `url`, `depends`). After an action or a `fetch` in the browser: is old data still on the page? `goto` after sign-out without `invalidateAll` keeps data of the old user.
- **Forms**: an action that trusts hidden fields, `fail` that sends the password back, `use:enhance` with an own function that never calls `update`, a double submit.
- **Changes by `GET`**: a `load` or a `GET` that changes data also runs when the browser loads links in advance (`data-sveltekit-preload-data`).
- **Settings**: the check of the origin that is turned off, or has too many trusted addresses. Private and public environment variables. `prerender` or a cache header (`setHeaders`) on a page with data of a user. The adapter: address and limits behind a proxy.
- **Errors**: `handleError` that shows internal text, an error that `load` catches and returns as an empty list, a `redirect` or `error` that is caught by an own `try`.
- **Remote functions** and other experimental functions: each one is a public endpoint and needs its own check of input and permission. Is the project ready for changes in each update?
- **Commands**: the scripts in `package.json`, `svelte-kit sync`, `svelte-check`, the audit and outdated commands of the package manager. Install with `--ignore-scripts`.
