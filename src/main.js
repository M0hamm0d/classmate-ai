import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Initialize auth session before mounting (restores session from storage)
const { useAuthStore } = await import('./stores/auth')
const auth = useAuthStore()
await auth.init()

app.mount('#app')
