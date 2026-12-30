<script setup lang="ts" generic="T extends { id: string }">
import { computed, ref } from 'vue'
import { AppButton } from '@/ui'

/** Длинный список (например, после импорта) сначала показывает начало, остальное — одним касанием. */
const props = withDefaults(defineProps<{ items: T[]; limit?: number }>(), { limit: 8 })
const all = ref(false)
// Ради одной-двух строк прятать нечего.
const shown = computed(() => (all.value || props.items.length <= props.limit + 2 ? props.items : props.items.slice(0, props.limit)))
</script>

<template>
  <slot v-for="item in shown" :key="item.id" :item="item" />
  <AppButton v-if="shown.length < items.length" small kind="quiet" @click="all = true">Показать ещё {{ items.length - shown.length }}</AppButton>
  <AppButton v-else-if="all && items.length > limit + 2" small kind="quiet" @click="all = false">Свернуть</AppButton>
</template>
