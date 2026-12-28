<script setup lang="ts">
// Временный экран. Владелец — часть «Календарь».
import { useStore } from '@/core/store'

const store = useStore()
</script>

<template>
  <h1>Календарь</h1>
  <p>Задач: {{ store.tasks.length }}</p>
</template>
