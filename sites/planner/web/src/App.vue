<script setup lang="ts">
import { useRoute } from 'vue-router'
import CaptureHost from '@/features/capture'
import { StartHost } from '@/features/start'
import AppShell from '@/shell/AppShell.vue'

const route = useRoute()
</script>

<template>
  <RouterView v-if="route.meta.open" />
  <AppShell v-else>
    <RouterView />
    <template #overlays><CaptureHost /><StartHost /></template>
  </AppShell>
</template>
