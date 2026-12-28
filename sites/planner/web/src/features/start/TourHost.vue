<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useStore } from '@/core/store'
import { AppButton } from '@/ui'
import { SCREEN, TOUR, type TourRoute } from './tour'
import { useTour } from './useTour'

/** Инструктаж ведёт по настоящим экранам, а дела на них учебные. */
const store = useStore()
const route = useRoute()
const { step, stop } = useTour()
const skipStep = () => { if (step.value !== null) step.value++ }
const current = computed(() => (step.value === null ? null : TOUR[step.value] ?? null))
const here = computed(() => route.name === current.value?.route)

// Другие экраны (настройки, карта) работают с настоящими данными: там учебный режим не нужен.
watch(() => route.name, (name) => { if (step.value !== null && !((name as string) in SCREEN)) void stop(null) })
watch(() => current.value?.done(store), (done) => { if (done) step.value!++ })
/** Стили ниже подсвечивают то, что нужно нажать. */
watch(() => (current.value ? (here.value ? current.value.name : `go-${current.value.route}`) : null), (mark) => {
  if (mark) document.documentElement.dataset.tour = mark
  else delete document.documentElement.dataset.tour
  // Экран успевает появиться, и карточка инструктажа не закрывает то, что нужно нажать.
  const target = here.value && current.value?.target
  if (target) setTimeout(() => document.querySelector(target)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
}, { immediate: true })
onBeforeUnmount(() => { delete document.documentElement.dataset.tour; void stop(null) })
const screen = (r: TourRoute) => SCREEN[r]
</script>

<template>
  <aside v-if="step !== null" class="tour" aria-label="Инструктаж">
    <div class="top">
      <span>{{ current ? `Учебный режим, шаг ${step + 1} из ${TOUR.length}` : 'Инструктаж пройден' }}</span>
      <button v-if="current" type="button" @click="stop()">Выйти</button>
    </div>
    <template v-if="current">
      <div role="status">
        <h2>{{ current.title }}</h2>
        <p>{{ here ? current.text : `Откройте «${screen(current.route)}»: раздел подсвечен.` }}</p>
      </div>
      <button type="button" class="skip" @click="skipStep">Пропустить шаг</button>
    </template>
    <template v-else>
      <p role="status">Это главное. Учебные дела исчезнут, а ваши ждут на месте.</p>
      <AppButton kind="primary" @click="stop()">К моим делам</AppButton>
    </template>
  </aside>
</template>

<style scoped>
.tour { position: fixed; z-index: 35; inset: auto var(--s2) calc(var(--tabbar) + var(--s2) + env(safe-area-inset-bottom)); display: grid; gap: 4px; padding: var(--s2) var(--s4) var(--s3); border: 2px solid var(--accent); border-radius: var(--r-m); background: var(--surface); box-shadow: var(--shadow-pop); }
.top { display: flex; align-items: center; justify-content: space-between; color: var(--ink-2); font-size: var(--text-xs); }
.top button, .skip { min-height: 44px; color: var(--ink-2); font-size: var(--text-s); text-decoration: underline; text-underline-offset: 3px; }
.skip { justify-self: start; }
h2 { font-size: var(--title-s); }
p { font-size: var(--text-s); }
@media (min-width: 900px) { .tour { inset: auto auto var(--s5) calc(var(--rail) + var(--s5)); width: 380px; } }
</style>

<style>
@keyframes tour-pulse { 50% { outline-offset: 6px; } }
[data-tour='go-today'] .shell > nav .tab[href='/'],
[data-tour='go-calendar'] .shell > nav .tab[href='/calendar'],
[data-tour='go-reviews'] .shell > nav .tab[href='/reviews'],
[data-tour='add'] .shell > nav .add,
[data-tour='check'] .list li:first-child .check,
[data-tour='move'] .cal button[aria-label^='Перенести:'],
[data-tour='plan'] .plan-button,
[data-tour='close'] .close-card .btn.primary { outline: 3px solid var(--accent); outline-offset: 2px; animation: tour-pulse 1.4s ease-in-out infinite; }
/* Отменять учебное незачем, а сообщение закрыло бы подсвеченное */
[data-tour] .toast { display: none; }
/* Строка дела обрезает всё, что выходит за край */
[data-tour='move'] .cal button[aria-label^='Перенести:'] { outline-offset: -5px; animation: none; }
@media (max-width: 899px) { [data-tour^='go-'] .shell > nav .tab { outline-offset: -4px; border-radius: 14px; animation: none; } }
@media (prefers-reduced-motion: reduce) { [data-tour] * { animation: none !important; } }
</style>
