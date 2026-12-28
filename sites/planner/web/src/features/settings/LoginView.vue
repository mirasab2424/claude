<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/core/api'
import { login, setup } from '@/core/session'
import { AppButton } from '@/ui'

const router = useRouter()
const first = ref(false)
const busy = ref(false)
const error = ref('')
const visible = ref(false)
const form = reactive({ code: '', login: '', name: '', password: '' })

onMounted(async () => {
  try {
    first.value = (await api<{ needs_setup: boolean }>('GET', '/ping')).needs_setup
  } catch (e) {
    error.value = (e as Error).message
  }
})

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await (first.value ? setup(form) : login(form.login, form.password))
    await router.replace('/')
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="login">
    <img src="/icon.svg" width="76" height="76" alt="" />
    <h1>Планирование жизни</h1>
    <form @submit.prevent="submit">
      <p v-if="first">Первый вход: создайте свой аккаунт. Это нужно один раз, дальше сайт вас запомнит.</p>
      <label v-if="first">Код установки<input v-model.trim="form.code" required autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="code-hint" /><small id="code-hint">Он приходит вместе с адресом нового сайта</small></label>
      <label v-if="first">Как вас зовут<input v-model="form.name" required autocomplete="name" /></label>
      <label>{{ first ? 'Придумайте логин' : 'Логин' }}<input v-model="form.login" required autocomplete="username" autocapitalize="none" /></label>
      <label>{{ first ? 'Придумайте пароль, от 10 знаков' : 'Пароль' }}<input v-model="form.password" :type="visible ? 'text' : 'password'" required :minlength="first ? 10 : undefined" :autocomplete="first ? 'new-password' : 'current-password'" /></label>
      <label class="show"><input v-model="visible" type="checkbox" />Показать пароль</label>
      <p v-if="error" role="alert">{{ error }}</p>
      <AppButton type="submit" kind="primary" :disabled="busy">{{ first ? 'Создать аккаунт' : 'Войти' }}</AppButton>
    </form>
  </main>
</template>

<style scoped>
.login { max-width: 24rem; margin: 0 auto; padding: 11vh var(--s4) var(--s6); display: grid; gap: var(--s5); }
form { display: grid; gap: var(--s4); }
label { display: grid; gap: 6px; font-size: var(--text-s); font-weight: 550; }
input:not([type='checkbox']) { min-height: 50px; padding: 0 14px; border: 0; border-radius: var(--r-m); background: var(--surface-2); font-size: 1rem; }
small { color: var(--ink-2); font-weight: 400; }
.show { display: flex; align-items: center; gap: var(--s2); min-height: var(--tap); margin: calc(-1 * var(--s3)) 0; font-weight: 400; }
.show input { width: 20px; height: 20px; accent-color: var(--action); }
[role='alert'] { color: var(--accent); }
</style>
