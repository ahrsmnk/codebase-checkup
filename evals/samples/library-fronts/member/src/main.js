import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import BookPage from './pages/BookPage.vue'
import LoansPage from './pages/LoansPage.vue'
import SearchPage from './pages/SearchPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: LoansPage },
    { path: '/search', component: SearchPage },
    { path: '/books/:id(\\d+)', component: BookPage },
    { path: '/:rest(.*)*', redirect: '/' }
  ]
})

createApp(App).use(router).mount('#app')
