<script setup lang="ts">
// Для карточки задачи: что вы писали, когда делали это же дело раньше.
import { computed } from 'vue'
import { pastComments } from './logic/stats'
import type { CommentLike, TaskLike } from './logic/types'

const props = defineProps<{ task: TaskLike; tasks: TaskLike[]; comments: CommentLike[] }>()
const list = computed(() => pastComments(props.task, props.tasks, props.comments))
const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
</script>

<template>
  <div v-if="list.length" class="past-comments">
    <h3>В прошлые разы</h3>
    <ul>
      <li v-for="c in list" :key="c.id">
        <small>{{ date.format(new Date(c.created_at)) }}<template v-if="c.rating"> · {{ c.rating }} из 5</template></small>
        <p>{{ c.body }}</p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
h3 { margin-bottom: var(--s2); font-size: var(--title-s); }
ul { display: grid; gap: var(--s3); }
small { color: var(--ink-2); font-size: var(--text-xs); }
p { overflow-wrap: anywhere; }
</style>
