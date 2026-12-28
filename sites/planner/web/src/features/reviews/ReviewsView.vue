<script setup lang="ts">
// Временный экран. Владелец — часть «Итоги».
import { useStore } from '@/core/store'

const store = useStore()
</script>

<template>
  <h1>Итоги</h1>
  <p>Оценок: {{ store.comments.length }}</p>
</template>
