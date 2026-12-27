<script>
  import { visitor } from '#lib/visitor.svelte.js'

  let { children } = $props()
</script>

<header>
  <a href="/">City library</a>
  {#if visitor.name}<a href="/account">Reservations of {visitor.name}</a>{/if}
</header>
<main>{@render children()}</main>
