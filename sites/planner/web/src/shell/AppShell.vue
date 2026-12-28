<script setup lang="ts">
// Временная оболочка. Владелец — дизайн.
const tabs = [['/', 'Сегодня'], ['/calendar', 'Календарь'], ['/map', 'Карта'], ['/reviews', 'Итоги'], ['/settings', 'Настройки']]
</script>

<template>
  <nav><RouterLink v-for="[to, label] in tabs" :key="to" :to="to!" style="margin: 8px">{{ label }}</RouterLink></nav>
  <main style="padding: 16px"><slot /></main>
</template>
