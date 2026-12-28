import { DEMO } from '@/core/db'
import type { syncState } from '@/core/sync'

export function syncText(s: Pick<typeof syncState, 'status' | 'pending' | 'lastSync'>, demo = DEMO): string {
  if (demo) return 'Режим показа: данные только в этом браузере'
  const queue = s.pending ? ` Ждут отправки: ${s.pending}.` : ''
  if (s.status === 'syncing') return 'Сохраняем на сервере…'
  if (s.status === 'signed-out') return `Вход устарел.${queue}`
  if (s.status === 'offline') return `Нет связи, всё сохранено на устройстве.${queue}`
  if (s.status === 'error') return `Сервер не ответил, повторим позже.${queue}`
  if (!s.lastSync) return 'Ещё не сохраняли на сервере'
  const time = new Date(s.lastSync).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
  return `Всё сохранено на сервере в ${time}.${queue}`
}
