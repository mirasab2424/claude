import { createRouter, createWebHistory } from 'vue-router'
import { session } from '@/core/session'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'today', component: () => import('@/features/today'), meta: { title: 'Сегодня' } },
    { path: '/calendar', name: 'calendar', component: () => import('@/features/calendar'), meta: { title: 'Календарь' } },
    { path: '/map', name: 'map', component: () => import('@/features/map'), meta: { title: 'Карта' } },
    { path: '/reviews', name: 'reviews', component: () => import('@/features/reviews'), meta: { title: 'Итоги' } },
    { path: '/wishes', name: 'wishes', component: () => import('@/features/wishes'), meta: { title: 'Привычки и идеи' } },
    { path: '/settings', name: 'settings', component: () => import('@/features/settings'), meta: { title: 'Настройки' } },
    { path: '/help', name: 'help', component: () => import('@/features/start/HelpView.vue'), meta: { title: 'Помощь' } },
    { path: '/login', name: 'login', component: () => import('@/features/settings/LoginView.vue'), meta: { title: 'Вход', open: true } },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  if (!to.meta.open && !session.user) return { name: 'login' }
  // again — вход устарел: данные в браузере остаются, нужен только пароль.
  if (to.name === 'login' && session.user && !to.query.again) return { name: 'today' }
})
router.afterEach((to) => {
  document.title = `${to.meta.title ?? ''} · Планирование жизни`
})
