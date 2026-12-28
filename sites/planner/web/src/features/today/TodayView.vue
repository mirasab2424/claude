<script setup lang="ts">
// Временный экран. Владелец — часть «Сегодня».
import { useStore } from '@/core/store'

const store = useStore()
</script>

<template>
  <h1>Сегодня</h1>
  <p>Задач: {{ store.tasks.length }}</p>
</template>
