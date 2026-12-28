import { expect, it } from 'vitest'
import { syncText } from '@/features/settings/settings'

it('говорит о состоянии без технических слов и не скрывает очередь', () => {
  const base = { pending: 0, lastSync: null }
  expect(syncText({ ...base, status: 'offline', pending: 3 }, false)).toBe('Нет связи, всё сохранено на устройстве. Ждут отправки: 3.')
  expect(syncText({ ...base, status: 'idle' }, false)).toBe('Ещё не сохраняли на сервере')
  expect(syncText({ ...base, status: 'idle' }, true)).toContain('Режим показа')
})
