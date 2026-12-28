import { createApp } from 'vue'
import App from './App.vue'
import { boot } from './core/session'
import { router } from './router'
import './styles/index.css'

await boot()
const app = createApp(App).use(router)
// Заставку убираем, когда первый экран готов: без пустого кадра между ними
await router.isReady()
app.mount('#app')
