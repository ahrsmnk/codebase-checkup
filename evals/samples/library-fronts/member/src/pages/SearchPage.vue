<script setup>
import { ref, watch } from 'vue'
import { api } from '../api.js'

const text = ref('')
const books = ref([])
const problem = ref('')

watch(text, async (wanted) => {
  problem.value = ''
  try {
    books.value = wanted.trim() ? await api(`/books?q=${encodeURIComponent(wanted)}`) : []
  } catch (error) {
    problem.value = error.message
  }
})
</script>

<template>
  <h1>Search</h1>
  <label>Title or author <input v-model="text" type="search" /></label>
  <p v-if="problem" role="alert">{{ problem }}</p>
  <ul>
    <li v-for="book in books" :key="book.id">
      <RouterLink :to="`/books/${book.id}`">{{ book.title }}</RouterLink>, {{ book.author }}
    </li>
  </ul>
</template>
