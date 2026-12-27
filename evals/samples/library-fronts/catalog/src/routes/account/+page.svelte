<script>
  import { enhance } from '$app/forms'

  let { data } = $props()
</script>

<svelte:head><title>Your reservations</title></svelte:head>
<h1>Reservations of {data.member.name}</h1>
<ul>
  {#each data.reservations as { id, title, ready } (id)}
    <li>
      {title}{ready ? ', ready for you' : ''}
      <form method="POST" action="?/cancel" use:enhance>
        <input type="hidden" name="reservation" value={id} />
        <button>Cancel</button>
      </form>
    </li>
  {:else}
    <li>No reservations.</li>
  {/each}
</ul>
