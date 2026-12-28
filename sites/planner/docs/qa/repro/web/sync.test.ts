import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { answer, fakeServer, json, newDisk, open, wait } from './device'

beforeEach(() => vi.unstubAllGlobals())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('C-01 правка в любой момент обычной синхронизации не теряется', async () => {
  const lost: number[] = []
  // Правим название через 0…40 тактов после ответа сервера: очередь уже очищена, ответ применяется.
  for (let ticks = 0; ticks <= 40; ticks++) {
    const d = await open()
    const t = await d.store.createTask({ title: 'старое' })
    let edit: Promise<unknown> | undefined
    let first = true
    fakeServer(async () => {
      if (!first) return answer()
      first = false
      void (async () => {
        for (let i = 0; i < ticks; i++) await new Promise((r) => setImmediate(r))
        edit = d.store.updateTask(t.id, { title: 'новое' })
      })()
      return answer({ changes: { tasks: [{ ...t, number: 1 }] } })
    })
    await d.sync.syncNow()
    await vi.waitFor(() => expect(edit).toBeTruthy())
    await edit
    if (d.store.get('tasks', t.id)!.title !== 'новое') lost.push(ticks)
  }
  expect(lost).toEqual([])
})

it('C-01 то же напрямую: applyRemote и правка в один момент', async () => {
  const d = await open()
  const t = await d.store.createTask({ title: 'старое' })
  await d.db.dirty.clear()
  const applying = d.core.applyRemote({ tasks: [{ ...t, number: 1 }] })
  const saving = d.store.updateTask(t.id, { title: 'новое' })
  await Promise.all([applying, saving])
  expect(d.store.get('tasks', t.id)!.title).toBe('новое')
  expect(((await d.db.records.get(`tasks:${t.id}`))!.value as any).title).toBe('новое')
})

it('C-01 две вкладки: синхронизация во второй не затирает правку первой', async () => {
  const disk = newDisk()
  const a = await open(disk)
  const t = await a.store.createTask({ title: 'старое' })
  await a.db.dirty.clear()
  const b = await open(disk)
  await a.store.updateTask(t.id, { title: 'новое' }) // правка уже в общей базе, сообщение вкладке ещё в пути
  await b.core.applyRemote({ tasks: [{ ...t, number: 1 }] })
  await wait(50)
  expect(((await a.db.records.get(`tasks:${t.id}`))!.value as any).title).toBe('новое')
  expect(a.store.get('tasks', t.id)!.title).toBe('новое')
})

it('C-01 сообщение от другой вкладки не откатывает правку, которую делают в этот момент', async () => {
  const disk = newDisk()
  const a = await open(disk)
  const t = await a.store.createTask({ title: 'старое' })
  await a.db.dirty.clear()
  const b = await open(disk)
  // Вкладка a прочитала запись по сообщению от b, и ровно в этот момент человек правит название.
  let edit: Promise<unknown> | undefined
  const read = a.db.records.bulkGet.bind(a.db.records) as (keys: string[]) => Promise<unknown[]>
  vi.spyOn(a.db.records, 'bulkGet').mockImplementation((async (keys: string[]) => {
    const rows = await read(keys)
    edit ??= a.store.updateTask(t.id, { title: 'новое' })
    return rows
  }) as never)
  await b.core.applyRemote({ tasks: [{ ...t, number: 1 }] })
  await vi.waitFor(() => expect(edit).toBeTruthy())
  await edit
  expect(((await a.db.records.get(`tasks:${t.id}`))!.value as any).title).toBe('новое')
})

it('C-02 после отказа исправленная запись уходит со всеми непринятыми полями', async () => {
  const d = await open()
  const t = await d.store.createTask({ title: 'я'.repeat(301), date: '2027-01-05', notes: 'важное' })
  const sent: any[] = []
  fakeServer(async (_: string, init: RequestInit) => {
    sent.push(JSON.parse(init.body as string))
    return answer(sent.length === 1 ? { rejected: [{ table: 'tasks', id: t.id, code: 'invalid', message: 'Поле title: недопустимое значение' }] } : {})
  })
  await d.sync.syncNow()
  await d.store.updateTask(t.id, { title: 'коротко' })
  await d.sync.syncNow()
  expect(Object.assign({}, ...sent[1].changes.tasks)).toMatchObject({ title: 'коротко', date: '2027-01-05', notes: 'важное' })
})

it('C-02 отказ виден и после перезагрузки страницы', async () => {
  const d = await open()
  const t = await d.store.createTask({ title: 'я'.repeat(301) })
  fakeServer(async () => answer({ rejected: [{ table: 'tasks', id: t.id, code: 'invalid', message: '' }] }))
  await d.sync.syncNow()
  expect(d.sync.syncState.rejected).toHaveLength(1)
  const again = await open(d.disk)
  expect(again.sync.syncState.rejected.length + (await again.db.dirty.count())).toBeGreaterThan(0)
})

it('C-10 ответ missing на одну и ту же запись не вызывает десятки запросов подряд', async () => {
  const d = await open()
  const p = await d.store.create('places', { name: 'без координат' })
  let calls = 0
  fakeServer(async () => {
    calls++
    return answer({ rejected: [{ table: 'places', id: p.id, code: 'missing', message: 'Новой записи не хватает поля lat' }] })
  })
  await d.sync.syncNow()
  expect(calls).toBeGreaterThan(0)
  expect(calls).toBeLessThanOrEqual(3)
})

it('C-08 сбой записи в IndexedDB: правка остаётся на экране, о сбое сообщают, запись повторяется', async () => {
  const d = await open()
  const t = await d.store.createTask({ title: 'старое' })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const full = vi.spyOn(d.db.records, 'bulkPut').mockRejectedValue(new DOMException('нет места', 'QuotaExceededError'))
  const saving = d.store.updateTask(t.id, { title: 'новое' })
  await vi.waitFor(() => expect(d.core.saveState.failed).toBe(true))
  expect(d.core.hasUnsaved()).toBe(true)
  full.mockRestore()
  await saving
  expect(d.core.saveState.failed).toBe(false)
  expect((await open(d.disk)).store.get('tasks', t.id)!.title).toBe('новое')
})

it('C-06 отозванный вход: по ссылке «Войти заново» можно войти, очередь цела и уходит', async () => {
  const d = await open()
  const user = { id: 'u', login: 'demo-user', name: 'Тест' }
  await d.setMeta('user', user)
  let revoked = true
  fakeServer(async (url: string) => {
    if (url.endsWith('/auth/login')) return (revoked = false), json({ user })
    return revoked ? json({ error: { code: 'auth', message: 'Войдите заново' } }, 401) : answer()
  })
  await d.session.boot()
  await d.store.createTask({ title: 'сделано после отзыва' })
  await d.sync.syncNow()
  await vi.waitFor(() => expect(d.sync.syncState.status).toBe('signed-out'))
  const { router } = await import('@/router')
  await router.push('/login?again=1') // ссылка из «Настроек»
  expect(router.currentRoute.value.name).toBe('login')
  expect(await d.db.dirty.count()).toBe(1)
  await d.session.login('demo-user', 'выдуманный')
  await vi.waitFor(async () => expect(await d.db.dirty.count()).toBe(0))
  expect(d.store.tasks).toHaveLength(1)
})

it('C-07 выход с неотправленными правками не стирает их молча', async () => {
  const d = await open()
  await d.store.createTask({ title: 'не отправлено' })
  const paths: string[] = []
  fakeServer(async (url: string) => {
    paths.push(url)
    return url.endsWith('/sync') ? answer() : json({ ok: true })
  })
  vi.spyOn(location, 'assign').mockImplementation(() => {})
  const failed = await d.session.logout().then(() => false, () => true)
  // Годится любое: сначала отправил, отказался выходить или оставил очередь.
  expect(paths.some((p) => p.endsWith('/sync')) || failed || (await d.db.dirty.count()) > 0).toBe(true)
})

it('C-07 ответ, пришедший во вторую вкладку после выхода в первой, не оставляет курсор и записи', async () => {
  const first = await open()
  const second = await open(first.disk)
  await first.setMeta('cursor', 5)
  const t = { ...(await open().then((x) => x.store.createTask({ title: 'а' }))), number: 1 }
  let release: ((r: Response) => void) | undefined
  let hold = false
  fakeServer((url: string) => {
    if (url.endsWith('/sync')) return hold ? new Promise((r) => (release = r)) : Promise.resolve(answer({ cursor: 5 }))
    // Пока сервер отвечает на выход, вторая вкладка начинает плановую синхронизацию.
    hold = true
    void second.sync.syncNow()
    return vi.waitFor(() => expect(release).toBeTruthy()).then(() => json({ ok: true }))
  })
  vi.spyOn(location, 'assign').mockImplementation(() => {})
  await first.session.logout()
  hold = false
  release!(answer({ cursor: 40, changes: { tasks: [t] } }))
  await vi.waitFor(() => expect(second.sync.syncState.status).toBe('idle'))
  expect({ cursor: await first.getMeta('cursor', 0), records: await first.db.records.count() }).toEqual({ cursor: 0, records: 0 })
})

it('C-18 зависший запрос не останавливает синхронизацию навсегда', async () => {
  const d = await open()
  let signal: unknown
  fakeServer(async (_: string, init: RequestInit) => {
    signal = init.signal
    return answer()
  })
  await d.sync.syncNow()
  expect(signal).toBeInstanceOf(AbortSignal)
})

it('C-19 одна отправка не превышает 2000 строк, даже если правок накопилось много', async () => {
  const d = await open()
  let ms = Date.parse('2026-12-28T10:00:00Z')
  vi.useFakeTimers({ toFake: ['Date'], now: ms })
  const tasks = Array.from({ length: 200 }, (_, i) => `aaaaaaaa-0000-4000-8000-${String(i).padStart(12, '0')}`)
  await d.store.commit(tasks.map((id) => ({ table: 'tasks', id, patch: { title: 'а' } })))
  const edits = [{ title: 'б' }, { notes: 'б' }, { date: '2027-01-01' }, { start_time: '10:00' }, { duration_min: 5 }, { remind_min: 5 }, { importance: 'must' }, { sort: 3 }, { repeat_rule: 'FREQ=DAILY' }, { horizon: 'week' }]
  for (const patch of edits) {
    vi.setSystemTime((ms += 1000))
    await d.store.commit(tasks.map((id) => ({ table: 'tasks', id, patch }) as never))
  }
  const sizes: number[] = []
  fakeServer(async (_: string, init: RequestInit) => {
    sizes.push(JSON.parse(init.body as string).changes.tasks?.length ?? 0)
    return answer()
  })
  await d.sync.syncNow()
  expect(sizes.reduce((a, b) => a + b, 0)).toBe(2200)
  expect(Math.max(...sizes)).toBeLessThanOrEqual(2000)
})
