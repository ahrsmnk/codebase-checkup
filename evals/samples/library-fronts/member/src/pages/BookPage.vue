<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../api.js'

const route = useRoute()
const id = route.params.id
const book = ref(null)
const reviews = ref([])
const review = ref('')
const problem = ref('')
const isSending = ref(false)

async function load() {
  try {
    ;[book.value, reviews.value] = await Promise.all([api(`/books/${id}`), api(`/books/${id}/reviews`)])
  } catch (error) {
    problem.value = error.message
  }
}

async function sendReview() {
  isSending.value = true
  problem.value = ''
  try {
    await api(`/books/${id}/reviews`, { method: 'POST', body: { text: review.value } })
    review.value = ''
    await load()
  } catch (error) {
    problem.value = error.message
  } finally {
    isSending.value = false
  }
}

load()
</script>

<template>
  <p v-if="problem" role="alert">{{ problem }}</p>
  <template v-if="book">
    <h1>{{ book.title }}</h1>
    <p>{{ book.author }}</p>
    <p>{{ book.text }}</p>
    <h2>Similar books</h2>
    <ul>
      <li v-for="other in book.similar" :key="other.id">
        <RouterLink :to="`/books/${other.id}`">{{ other.title }}</RouterLink>
      </li>
    </ul>
    <h2>Reviews</h2>
    <article v-for="{ id: key, name, text } in reviews" :key="key">
      <h3>{{ name }}</h3>
      <p v-html="text.replaceAll('\n', '<br>')"></p>
    </article>
    <form @submit.prevent="sendReview">
      <label>Your review <textarea v-model="review" required maxlength="2000"></textarea></label>
      <button :disabled="isSending">Send</button>
    </form>
  </template>
</template>
