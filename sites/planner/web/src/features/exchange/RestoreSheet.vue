<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStore } from '@/core/store'
import type { TableName } from '@/core/types'
import { AppButton, AppSheet, plural, useToast } from '@/ui'
import type { RestorePlan } from './backup'

const props = defineProps<{ plan: RestorePlan | null }>()
const emit = defineEmits<{ close: [] }>()
const store = useStore()
const toast = useToast()

const replace = ref(false)
watch(() => props.plan, () => void (replace.value = false))
const NAMES: Partial<Record<TableName, string>> = {
  tasks: 'Задачи', task_comments: 'Выводы', places: 'Места', visits: 'Посещения', reviews: 'Итоги', areas: 'Типы задач', time_logs: 'Записи времени', templates: 'Заготовки', settings: 'Настройки',
}
const counts = computed(() => Object.entries(NAMES).map(([t, name]) => ({ name, n: props.plan?.counts[t as TableName] ?? 0 })).filter((x) => x.n))
const made = computed(() => {
  const d = new Date(props.plan?.made ?? '')
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('ru', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
})
const ops = computed(() => (props.plan ? [...props.plan.missing, ...(replace.value ? props.plan.changed : [])] : []))
const records = (n: number) => `${n} ${plural(n, 'запись', 'записи', 'записей')}`

const busy = ref(false)
async function restore() {
  if (busy.value || !ops.value.length) return
  busy.value = true
  try {
    const n = ops.value.length
    const undo = await store.commit(ops.value)
    emit('close')
    toast.show(`Возвращено: ${records(n)}`, undo)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AppSheet :open="!!plan" label="Вернуть из копии" :side="false" @close="emit('close')">
    <template #header><h2>Вернуть из копии</h2></template>
    <div v-if="plan" class="restore">
      <p v-if="made">Копия от {{ made }}.</p>
      <dl><template v-for="c in counts" :key="c.name"><dt>{{ c.name }}</dt><dd class="num">{{ c.n }}</dd></template></dl>
      <p v-if="!plan.missing.length && !plan.changed.length" role="status">Всё из копии уже есть, возвращать нечего.</p>
      <p v-else-if="plan.missing.length">Вернём то, чего сейчас нет: {{ records(plan.missing.length) }}. Созданное после копии останется.</p>
      <p v-else>Из копии ничего не пропало, но часть записей с тех пор изменилась.</p>
      <label v-if="plan.changed.length">
        <input v-model="replace" type="checkbox" />
        <span>Вернуть прежний вид и тому, что изменилось: {{ records(plan.changed.length) }}. Нынешние значения заменятся.</span>
      </label>
      <p v-if="plan.broken" class="warn">Повреждённых записей: {{ plan.broken }}. Их пропустим.</p>
    </div>
    <template v-if="plan && (plan.missing.length || plan.changed.length)" #footer>
      <AppButton kind="primary" :disabled="!ops.length || busy" @click="restore">{{ ops.length ? `Вернуть ${records(ops.length)}` : 'Вернуть' }}</AppButton>
    </template>
  </AppSheet>
</template>

<style scoped>
.restore { display: grid; gap: var(--s4); }
dl { display: grid; grid-template-columns: 1fr auto; gap: 6px var(--s4); margin: 0; }
dt { color: var(--ink-2); }
dd { margin: 0; text-align: right; }
label { display: flex; gap: var(--s3); cursor: pointer; }
input { flex: none; width: 22px; height: 22px; margin: 1px 0 0; accent-color: var(--action); }
.warn { color: var(--accent); font-size: var(--text-s); }
</style>
