// C-01 в настоящем Chrome на собранном сайте. Как запустить, написано в ../README.md.
// Режим aim: правка нажатием в карточке через k мс после ответа /sync. Режим live: обычный набор заметки с паузами.
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
const { chromium } = createRequire(`${process.cwd()}/`)('playwright-core')
const site = process.env.QA_SITE ?? 'http://127.0.0.1:5299'
const mode = process.argv[2] ?? 'aim'
const extra = Number(process.argv[3] ?? 0) // сколько чужих записей приходит в том же ответе
const form = { login: 'qa-user', password: 'qa-only-password', device: 'QA' }
const post = async (path, body, token) => (await fetch(`${site}/api/v1${path}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Planner': '1', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body),
})).json()
await post('/auth/setup', { ...form, code: 'local-setup', name: 'QA', kind: 'android' })
const { token } = await post('/auth/login', { ...form, kind: 'android' })
const now = () => new Date().toISOString()
const others = Array.from({ length: extra }, () => randomUUID())
const touch = () => extra && post('/sync', { cursor: 0, changes: { tasks: others.map((id) => ({ id, updated_at: now(), title: `Тест ${Math.random()}` })) } }, token)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch({ channel: 'chrome', headless: true })
async function open(id) {
  const page = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })).newPage()
  await page.addInitScript(() => {
    const real = window.fetch
    window.fetch = async (...a) => {
      const res = await real(...a)
      const aim = window.__aim
      if (!aim || !String(a[0]).endsWith('/sync') || !(await res.clone().text()).includes(aim.id)) return res
      window.__aim = null
      setTimeout(() => { aim.button.click(); window.__clicked = true }, aim.ms)
      return res
    }
  })
  await page.goto(`${site}/login`)
  await page.getByLabel('Логин').fill(form.login)
  await page.locator('[autocomplete=current-password]').fill(form.password)
  await page.getByRole('button', { name: 'Войти' }).click()
  await page.waitForURL(`${site}/`)
  await page.goto(`${site}/?task=${id}`)
  await page.getByRole('radiogroup', { name: 'Важность' }).waitFor()
  return page
}
const stored = (page, id) => page.evaluate((key) => new Promise((resolve, reject) => {
  const open = indexedDB.open('planner')
  open.onerror = () => reject(open.error)
  open.onsuccess = () => {
    const get = open.result.transaction('records').objectStore('records').get(key)
    get.onsuccess = () => { resolve(get.result.value); open.result.close() }
  }
}), `tasks:${id}`)
const syncNow = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

if (mode === 'aim') {
  const id = randomUUID()
  await post('/sync', { cursor: 0, changes: { tasks: [{ id, updated_at: now(), title: 'Тест C-01', created_at: now() }] } }, token)
  const page = await open(id)
  const names = { must: 'Необходимо', need: 'Нужно', want: 'Хочется' }
  const lost = {}
  let total = 0
  let was = 'need'
  const steps = extra ? [0, 5, 10, 20, 40, 80, 120, 200, 300, 500] : [0, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30]
  for (let round = 0; round < (extra ? 2 : 6); round++) {
    for (const ms of steps) {
      await touch()
      // Первая правка уходит на сервер, вторая попадает в момент ответа.
      const [first, second] = Object.keys(names).filter((v) => v !== was)
      await page.getByRole('radio', { name: names[first] }).click()
      await wait(30)
      await page.evaluate(({ id, ms, name }) => {
        const button = [...document.querySelectorAll('[role=radiogroup][aria-label="Важность"] [role=radio]')].find((b) => b.textContent.includes(name))
        window.__clicked = false
        window.__aim = { id, ms, button }
      }, { id, ms, name: names[second] })
      await syncNow(page)
      await page.waitForFunction(() => window.__clicked)
      await wait(extra ? 900 : 200)
      total++
      was = (await stored(page, id)).importance
      if (was !== second) lost[ms] = (lost[ms] ?? 0) + 1
    }
  }
  console.log(`aim, чужих записей в ответе ${extra}: потеряно ${Object.values(lost).reduce((a, b) => a + b, 0)} из ${total}; задержка после ответа, мс → потерь:`, lost)
} else {
  const until = Date.now() + 50_000
  const one = async () => {
    const id = randomUUID()
    await post('/sync', { cursor: 0, changes: { tasks: [{ id, updated_at: now(), title: 'Тест C-01', notes: 'начало', created_at: now() }] } }, token)
    const page = await open(id)
    const field = page.getByLabel('Все заметки')
    let [typed, lost] = [0, 0]
    while (Date.now() < until) {
      const word = ` с${typed}`
      await field.press('Control+End')
      await field.pressSequentially(word, { delay: 40 })
      typed++
      await wait(1200 + Math.random() * 2600)
      if (!(await field.inputValue()).includes(word)) lost++
    }
    return [typed, lost]
  }
  const all = await Promise.all(Array.from({ length: 8 }, one))
  console.log('live: набрано фрагментов', all.reduce((s, x) => s + x[0], 0), ', потеряно', all.reduce((s, x) => s + x[1], 0))
}
await browser.close()
