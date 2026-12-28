import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { localDay } from '@/core/dates'
import { clearLocal, useStore } from '@/core/store'
import { applyPlan } from '@/features/plan/apply'
import type { PlanItem } from '@/features/plan/logic'
import type { Setting } from '@/core/types'
import { plannedOps, readPlanned } from './planned'

const setting = (key: string, value: unknown) => ({ key, value, deleted_at: null }) as Setting
const rows = (ops: ReturnType<typeof plannedOps>) => ops.map((o) => setting((o.patch as Setting).key, (o.patch as Setting).value))

describe('память о принятом плане', () => {
  it('дописывает день, а перенесённое заранее убирает с будущего дня', () => {
    const first = rows(plannedOps([
      { id: 'a', date: '2026-12-28', start: '09:00', is_test: true },
      { id: 'b', date: '2026-12-30', start: null, is_test: true },
    ], [], '2026-12-28'))
    const second = rows(plannedOps([{ id: 'b', date: '2026-12-28', start: '10:00', is_test: true }], first, '2026-12-28'))
    expect(readPlanned(second)).toEqual([
      { date: '2026-12-30', items: [] },
      { date: '2026-12-28', items: [{ id: 'a', start: '09:00' }, { id: 'b', start: '10:00' }] },
    ])
  })
  it('пропускает испорченные записи', () => {
    expect(readPlanned([setting('planned:завтра', { items: {} }), setting('planned:2026-12-28', null), setting('start', {})])).toEqual([])
  })
  it('планировщик записывает принятое, а отмена убирает', async () => {
    await clearLocal()
    const store = useStore()
    const date = localDay()
    const task = await store.createTask({ title: 'Тест', date })
    const undo = await applyPlan([{ key: task.id, task, date, start: '09:00', duration: 30 } as PlanItem], [])
    expect(readPlanned(store.settings)).toEqual([{ date, items: [{ id: task.id, start: '09:00' }] }])
    await undo()
    expect(readPlanned(store.settings)).toEqual([])
  })
})
