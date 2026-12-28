<script setup lang="ts">
// Временный экран. Владелец — часть «Карта».
import { useStore } from '@/core/store'

const store = useStore()
</script>

<template>
  <h1>Карта</h1>
  <p>Мест: {{ store.places.length }}</p>
</template>
