<script setup lang="ts">
import { computed, ref } from 'vue'
import { AppButton, AREA_COLORS, AREA_ICONS, areaVars, type AreaView } from '@/ui'

/** Создание и правка типа задачи: название, цвет, значок. */
const props = defineProps<{ area?: AreaView }>()
const emit = defineEmits<{ save: [area: Omit<AreaView, 'id'>]; cancel: [] }>()
const name = ref(props.area?.name ?? '')
const color = ref(props.area?.color ?? 'teal')
const icon = ref(props.area?.icon ?? 'sparkles')
const ok = computed(() => name.value.trim().length > 0)
const COLOR_NAMES: Record<string, string> = { coral: 'Коралловый', amber: 'Янтарный', lime: 'Лайм', green: 'Зелёный', teal: 'Бирюзовый', blue: 'Синий', violet: 'Фиолетовый', pink: 'Розовый' }
</script>

<template>
  <form class="editor" :style="areaVars(color)" @submit.prevent="ok && emit('save', { name: name.trim(), color, icon })">
    <input v-model="name" maxlength="40" placeholder="Название типа" aria-label="Название типа" />
    <div class="grid" role="group" aria-label="Цвет">
      <button v-for="c in AREA_COLORS" :key="c" type="button" class="dot" :style="areaVars(c)" :aria-label="COLOR_NAMES[c]" :aria-pressed="c === color" @click="color = c" />
    </div>
    <div class="grid" role="group" aria-label="Значок">
      <button v-for="(cmp, key) in AREA_ICONS" :key="key" type="button" class="ico" :aria-label="`Значок ${key}`" :aria-pressed="key === icon" @click="icon = key"><component :is="cmp" :size="19" /></button>
    </div>
    <div class="end">
      <AppButton kind="quiet" small @click="emit('cancel')">Отмена</AppButton>
      <AppButton type="submit" kind="primary" small :disabled="!ok">{{ area ? 'Сохранить' : 'Создать тип' }}</AppButton>
    </div>
  </form>
</template>

<style scoped>
.editor { display: grid; gap: var(--s3); padding: var(--s3); border: 1px solid var(--line); border-radius: var(--r-m); }
input { height: 46px; padding: 0 12px; border: 0; border-radius: 12px; background: var(--surface-2); font-size: 1rem; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--tap), 1fr)); gap: 2px; }
.dot, .ico { display: grid; place-items: center; height: var(--tap); border-radius: 12px; }
.dot::before { content: ''; width: 26px; height: 26px; border-radius: 50%; background: var(--area); }
.dot[aria-pressed='true']::before { box-shadow: 0 0 0 3px var(--surface), 0 0 0 6px var(--area); }
.ico { color: var(--ink-2); }
.ico[aria-pressed='true'] { background: var(--area-soft); color: var(--area); }
.end { display: flex; justify-content: flex-end; gap: var(--s2); }
</style>
