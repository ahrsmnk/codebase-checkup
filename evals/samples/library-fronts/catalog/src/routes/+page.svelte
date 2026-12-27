<script>
  let { data } = $props()
</script>

<svelte:head><title>City library</title></svelte:head>
<h1>Find a book</h1>
<form>
  <label>Title or author <input name="q" value={data.search} /></label>
  <button>Search</button>
</form>
<ul>
  {#each data.books as { id, title, author } (id)}
    <li><a href="/books/{id}">{title}</a>, {author}</li>
  {:else}
    <li>No books.</li>
  {/each}
</ul>
<h2>Opening hours</h2>
{@html data.hours}
