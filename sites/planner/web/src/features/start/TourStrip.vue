<script setup lang="ts">
import { X } from '@lucide/vue'
import { inPractice } from '@/core/store'
import { AppButton, IconButton } from '@/ui'
import { useStart } from './useStart'
import { useTour } from './useTour'

/** Предлагаем и тем, кто знакомство уже прошёл. Закрыли — больше не напоминаем. */
const { finished, ready } = useStart()
const { available, offered, start, decline } = useTour()
</script>

<template>
  <div v-if="available && ready && finished && offered && !inPractice" class="strip">
    <span>Освойтесь за пару минут на учебных делах.</span>
    <AppButton small class="act" @click="start()">Начать</AppButton>
    <IconButton label="Не предлагать инструктаж" class="act" @click="decline()"><X :size="18" /></IconButton>
  </div>
</template>

<style scoped>
.strip { display: flex; align-items: center; gap: var(--s2); padding: var(--s2) var(--s1) var(--s2) var(--s4); border-radius: var(--r-m); background: var(--surface); font-size: var(--text-s); }
span { flex: 1; }
.act { flex: none; }
</style>
