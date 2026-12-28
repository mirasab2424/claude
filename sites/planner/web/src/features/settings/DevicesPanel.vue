<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { api } from '@/core/api'
import type { Device } from '@/core/session'
import { AppButton, useToast } from '@/ui'

const { show } = useToast()
const devices = ref<Device[]>([])
const offline = ref(false)
const pair = ref<{ code: string; until: string } | null>(null)
const changing = ref(false)
const form = reactive({ current: '', password: '' })
let timer: ReturnType<typeof setTimeout> | undefined

async function load() {
  try {
    devices.value = (await api<{ devices: Device[] }>('GET', '/me')).devices
    offline.value = false
  } catch {
    offline.value = true
  }
}
onMounted(load)
onBeforeUnmount(() => clearTimeout(timer))

async function attempt(job: () => Promise<unknown>) {
  try {
    await job()
  } catch (e) {
    show((e as Error).message)
  }
}
const connect = () => attempt(async () => {
  const res = await api<{ code: string; expires_at: string }>('POST', '/auth/pair')
  pair.value = {
    code: `${res.code.slice(0, 4)} ${res.code.slice(4)}`,
    until: new Date(res.expires_at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }),
  }
  clearTimeout(timer)
  timer = setTimeout(() => {
    pair.value = null
    void load()
  }, 300_000)
})
const revoke = (d: Device) => attempt(async () => {
  await api('POST', '/devices/revoke', { id: d.id })
  await load()
  show(`${d.name}: вход закрыт`)
})
const changePassword = () => attempt(async () => {
  await api('POST', '/me/password', form)
  form.current = form.password = ''
  changing.value = false
  await load()
  show('Пароль изменён, на других устройствах нужно войти заново')
})
const lastSeen = (d: Device) => new Date(d.last_used_at).toLocaleDateString('ru', { day: 'numeric', month: 'long' })
</script>

<template>
  <section>
    <h2>Телефон и часы</h2>
    <template v-if="pair">
      <p>Введите этот код в приложении на телефоне до {{ pair.until }}. Часы подключатся через телефон.</p>
      <p class="code num">{{ pair.code }}</p>
    </template>
    <template v-else>
      <p class="hint">Код вместо пароля: действует пять минут и только один раз.</p>
      <AppButton @click="connect">Подключить телефон</AppButton>
    </template>
  </section>

  <section>
    <h2>Где выполнен вход</h2>
    <p v-if="offline" class="hint">Список виден, когда есть связь.</p>
    <ul v-else class="devices">
      <li v-for="d in devices" :key="d.id">
        <span>{{ d.name }}<small>{{ d.current ? 'это устройство' : `последний вход ${lastSeen(d)}` }}</small></span>
        <AppButton v-if="!d.current" kind="quiet" small @click="revoke(d)">Закрыть вход</AppButton>
      </li>
    </ul>
    <form v-if="changing" @submit.prevent="changePassword">
      <label>Текущий пароль<input v-model="form.current" type="password" required autocomplete="current-password" /></label>
      <label>Новый пароль, от 10 знаков<input v-model="form.password" type="password" required minlength="10" autocomplete="new-password" /></label>
      <div><AppButton type="submit" kind="primary" small>Сменить пароль</AppButton> <AppButton kind="quiet" small @click="changing = false">Отмена</AppButton></div>
    </form>
    <AppButton v-else small @click="changing = true">Сменить пароль</AppButton>
  </section>
</template>

<style scoped>
.code { font-size: 3rem; line-height: 1; letter-spacing: 0.04em; user-select: all; }
.devices { width: 100%; margin: 0; padding: 0; list-style: none; }
.devices li { display: flex; align-items: center; justify-content: space-between; gap: var(--s3); min-height: 56px; border-bottom: 1px solid var(--line); }
small { display: block; color: var(--ink-2); font-size: var(--text-s); }
form { display: grid; gap: var(--s3); width: min(100%, 340px); }
label { display: grid; gap: 4px; font-size: var(--text-s); }
input { min-height: var(--tap); padding: 0 12px; border: 0; border-radius: 12px; background: var(--surface-2); font-size: 1rem; }
</style>
