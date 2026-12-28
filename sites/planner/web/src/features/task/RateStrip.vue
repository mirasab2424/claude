<script setup lang="ts">
import { X } from '@lucide/vue'
import { nextTick, ref, watch } from 'vue'
import { useStore } from '@/core/store'
import type { TaskComment } from '@/core/types'
import { AppButton, AutoText, IconButton, RatingPicker } from '@/ui'

/** Сразу после выполнения: одно касание — оценка, по желанию строка вывода. Всё можно пропустить. */
const props = defineProps<{ taskId: string }>()
const emit = defineEmits<{ close: [] }>()
const store = useStore()
const rating = ref<number | null>(null)
const body = ref('')
const input = ref<InstanceType<typeof AutoText>>()
let comment: Promise<TaskComment> | null = null

watch(rating, async (value) => {
  if (comment) void comment.then((c) => store.update('task_comments', c.id, { rating: value }))
  else if (value) comment = store.addComment(props.taskId, '', value)
  await nextTick()
  if (value && matchMedia('(hover: hover)').matches) input.value?.focus()
})

function save() {
  const text = body.value.trim()
  if (text && comment) void comment.then((c) => store.update('task_comments', c.id, { body: text }))
  else if (text) void store.addComment(props.taskId, text)
  emit('close')
}
</script>

<template>
  <div class="strip">
    <div class="line">
      <strong>Как прошло?</strong>
      <IconButton label="Пропустить оценку" @click="save"><X :size="18" /></IconButton>
    </div>
    <RatingPicker v-model="rating" class="faces" />
    <div v-if="rating" class="line say">
      <AutoText ref="input" v-model="body" label="Комментарий" placeholder="Какой вывод?" single-line @enter="save" />
      <AppButton kind="primary" @click="save">Готово</AppButton>
    </div>
  </div>
</template>

<style scoped>
.strip { display: grid; padding: 0 6px 12px var(--s4); background: var(--surface); border-radius: 0 0 var(--r-m) var(--r-m); animation: in var(--slow) var(--ease); }
.line { display: flex; align-items: center; gap: var(--s2); }
.line strong { margin-right: auto; font-weight: 600; font-size: var(--text-s); }
.say { flex-wrap: nowrap; padding: var(--s2) 10px 0 0; }
.faces { justify-content: space-between; max-width: 320px; margin-left: -9px; }
@keyframes in { from { opacity: 0; transform: translateY(-8px); } }
</style>
