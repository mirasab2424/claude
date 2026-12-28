// Четыре процесса сервера с общей базой и кешем: порты 8100–8103 (serve.sh). Запуск: node docs/qa/repro/server/parallel.mjs
import { randomUUID } from 'node:crypto'
const ports = [8100, 8101, 8102, 8103]
const read = async (r) => ({ status: r.status, ok: r.ok, json: JSON.parse(await r.text()) })
const post = async (port, path, body, token) => read(await fetch(`http://127.0.0.1:${port}/api/v1${path}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Planner': '1', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body),
}))
const form = { login: 'qa-user', password: 'qa-only-password', kind: 'android', device: 'QA' }
await post(8100, '/auth/setup', { ...form, code: 'local-setup', name: 'QA' })
const { token } = (await post(8100, '/auth/login', form)).json

const ids = Array.from({ length: 40 }, () => randomUUID())
const saved = await Promise.all(ids.map((id, i) => post(ports[i % 4], '/sync', { cursor: 0, changes: { tasks: [{ id, updated_at: new Date().toISOString(), title: `п${i}` }] } }, token)))
const all = (await read(await fetch('http://127.0.0.1:8100/api/v1/export', { headers: { Authorization: `Bearer ${token}` } }))).json.tables.tasks
const mine = all.filter((t) => ids.includes(t.id))
console.log('Параллельные отправки:', saved.filter((r) => r.ok).length, 'из 40 приняты, сохранено', mine.length, ', разных номеров', new Set(mine.map((t) => t.number)).size)

const time = async (login) => {
  const t = performance.now()
  const r = await post(8100, '/auth/login', { ...form, login, password: 'nope-nope-nope' })
  return `${r.status} ${Math.round(performance.now() - t)} мс`
}
console.log('Есть такой логин:', await time('qa-user'), await time('qa-user'), await time('qa-user'))
console.log('Нет такого логина:', await time('nobody'), await time('nobody'), await time('nobody'))

const guess = `guess-${Date.now()}`
const codes = (await Promise.all(Array.from({ length: 40 }, (_, i) => post(ports[i % 4], '/auth/login', { ...form, login: guess })))).map((r) => r.status)
console.log('40 одновременных попыток входа, предел 5: проверено', codes.filter((c) => c === 422).length, ', отбито', codes.filter((c) => c === 429).length, ', прочее', codes.filter((c) => ![422, 429].includes(c)))
