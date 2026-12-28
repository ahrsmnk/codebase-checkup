---
detect: package.json with "vue" or "nuxt"
---

# Vue

Find out the installed major version of Vue, Vue Router, and Pinia first. For the server part of Nuxt, also use `nodejs-typescript.md`.

- **Lost connection**: a value that is taken out of a `reactive` object or a Pinia store (`const { user } = store` without `storeToRefs`), a `reactive` object that is replaced, a prop or `.value` that is given to a function as a plain value. The page then keeps the first value. Destructured props follow changes only in newer versions, and `watch` needs a getter for them.
- **Same component, new route**: from `/items/1` to `/items/2` the component stays. Data that is loaded only in `setup` or `onMounted` belongs to the old ID. Look for a `watch` on the parameter, `onBeforeRouteUpdate`, or a `key` on the view. Look also at half-filled forms that stay.
- **Races**: a `watch` that loads data, with no abort or check. A slow old answer replaces the new one. `onWatcherCleanup` works only before the first `await`.
- **Watchers**: `watchEffect` sees only what is read before the first `await`. A `watch` that copies server data into a form overwrites the input of the user. A watcher or a listener that is made after an `await` or outside of a component is not removed.
- **Computed**: a `computed` with a side effect, or that changes its source (`sort`, `reverse`).
- **Props**: a change inside an object of the parent. A Boolean prop that is missing is `false`, not "not set".
- **State**: what stays in Pinia, in a module variable, or in `<KeepAlive>` after sign-out or a change of user?
- **Lists**: no `key`, or the index as `key`, where rows can move and hold state. `v-if` together with `v-for`.
- **Security**: `v-html`, `innerHTML` in render functions, `:href` or `:src` with a scheme from data, a template or a component name from data. Each `VITE_` or `NUXT_PUBLIC_` value is public.
- **Routes**: a guard protects only the page: does the server check too? A redirect target from the URL. A guard that waits without an end. Chunks that fail to load after a release (`router.onError`, `vite:preloadError`).
- **On the server** (Nuxt, SSR): state in a module is shared by **all** users. Use `useState` or a store for each request. Data that is loaded 2 times, full records in the page payload, a `useFetch` or `useAsyncData` key without the user or a filter, a different first page in the browser (dates, random values).
- **Errors**: a rejected promise in an event handler, `app.config.errorHandler`, `error` of `useFetch` that nobody reads.
- **Commands**: the scripts in `package.json`, `vue-tsc --noEmit` (a normal build does not check types), the audit and outdated commands of the package manager. Install with `--ignore-scripts`.
