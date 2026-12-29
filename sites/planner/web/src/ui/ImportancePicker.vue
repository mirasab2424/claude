<script setup lang="ts">
import ChoiceRow from './ChoiceRow.vue'
import { IMPORTANCE } from './labels'
import TaskCheck from './TaskCheck.vue'
import type { Importance } from './types'

const model = defineModel<Importance>({ required: true })
</script>

<template>
  <ChoiceRow v-model="model" :options="IMPORTANCE" label="Важность" segmented>
    <template #option="{ option }"><TaskCheck :importance="option.value" :size="16" static />{{ option.label }}</template>
  </ChoiceRow>
</template>
