<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUi } from '@/ui'
import MapScreen from './MapScreen.vue'
import { storeRepository } from './repository'

/** Экран пути /map. Ссылка на место: /map?place=<id>, координат в адресе нет. */
const route = useRoute()
const router = useRouter()
const { openTask } = useUi()
const repository = storeRepository()
const placeId = computed(() => (typeof route.query.place === 'string' ? route.query.place : null))
</script>

<template>
  <MapScreen
    :repository="repository"
    :place-id="placeId"
    @open-task="openTask"
    @open-wish="(idea) => router.push({ path: '/wishes', query: { idea } })"
    @open-date="(date) => router.push({ path: '/calendar', query: { date } })"
  />
</template>
