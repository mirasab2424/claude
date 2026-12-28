<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppShell from '@/shell/AppShell.vue'

const route = useRoute()
</script>

<template>
  <RouterView v-if="route.meta.open" />
  <AppShell v-else><RouterView /></AppShell>
</template>
