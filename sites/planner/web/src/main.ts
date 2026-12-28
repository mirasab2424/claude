import { createApp } from 'vue'
import App from './App.vue'
import { boot } from './core/session'
import { router } from './router'
import './styles/index.css'

await boot()
createApp(App).use(router).mount('#app')
