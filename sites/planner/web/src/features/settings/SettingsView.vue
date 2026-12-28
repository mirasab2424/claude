<script setup lang="ts">
import { useStore } from '@/core/store'
import { syncState } from '@/core/sync'

const store = useStore()
</script>

<template>
  <h1>Настройки</h1>
  <p>Синхронизация: {{ syncState.status }}, в очереди {{ syncState.pending }}</p>
  <p v-if="store.hasTestData">Есть тестовые данные</p>
</template>
