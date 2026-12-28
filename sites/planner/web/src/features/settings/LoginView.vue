<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/core/api'
import { login, setup } from '@/core/session'

const router = useRouter()
const first = ref(false)
const busy = ref(false)
const error = ref('')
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
    <h1>Планирование жизни</h1>
    <form @submit.prevent="submit">
      <p v-if="first">Первый вход: создайте свой аккаунт.</p>
      <label v-if="first">Код установки<input v-model="form.code" required autocomplete="off" /></label>
      <label v-if="first">Имя<input v-model="form.name" required autocomplete="name" /></label>
      <label>Логин<input v-model="form.login" required autocomplete="username" autocapitalize="none" /></label>
      <label>Пароль<input v-model="form.password" type="password" required :minlength="first ? 10 : undefined" :autocomplete="first ? 'new-password' : 'current-password'" /></label>
      <p v-if="error" role="alert">{{ error }}</p>
      <button :disabled="busy">{{ first ? 'Создать аккаунт' : 'Войти' }}</button>
    </form>
  </main>
</template>

<style scoped>
.login { max-width: 22rem; margin: 12vh auto 0; padding: 1.5rem; }
form, label { display: grid; gap: 0.5rem; }
form { gap: 1rem; }
input, button { font: inherit; padding: 0.75rem; min-height: 3rem; box-sizing: border-box; }
</style>
