<script setup lang="ts">
import { useRoute } from 'vue-router'
import CaptureHost from '@/features/capture'
import AppShell from '@/shell/AppShell.vue'

const route = useRoute()
</script>

<template>
  <RouterView v-if="route.meta.open" />
  <AppShell v-else>
    <RouterView v-slot="{ Component }">
      <component :is="Component" :key="route.name" class="page-in" />
    </RouterView>
    <template #overlays><CaptureHost /></template>
  </AppShell>
</template>
