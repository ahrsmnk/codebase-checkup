<script>
  let { data } = $props()
</script>

<svelte:head><title>{data.book.title}</title></svelte:head>
<h1>{data.book.title}</h1>
<p>{data.book.author}</p>
<p>{data.book.text}</p>
<p>{data.book.free} free</p>
{#if data.canReserve}
  <form method="POST" action="?/reserve"><button>Reserve</button></form>
{/if}
