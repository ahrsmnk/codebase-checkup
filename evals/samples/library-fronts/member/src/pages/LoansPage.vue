<script setup>
import { ref } from 'vue'
import { api } from '../api.js'

const loans = ref(null)
const problem = ref('')

api('/me/loans').then(
  (found) => (loans.value = found),
  (error) => (problem.value = error.message)
)
</script>

<template>
  <h1>My loans</h1>
  <p v-if="problem" role="alert">{{ problem }}</p>
  <p v-else-if="!loans">Loading</p>
  <p v-else-if="loans.length === 0">No loans.</p>
  <ul v-else>
    <li v-for="loan in loans" :key="loan.id">
      <RouterLink :to="`/books/${loan.book}`">{{ loan.title }}</RouterLink>, back until {{ loan.until }}
    </li>
  </ul>
</template>
