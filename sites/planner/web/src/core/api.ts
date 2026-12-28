/** Запросы к своему серверу. Хостинг может вместо ответа прислать HTML-проверку браузера со статусом 200. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields: Record<string, string[]> = {}) {
    super(message)
  }
}
export const isOffline = (e: unknown) => e instanceof ApiError && e.code === 'offline'

export async function api<T>(method: 'GET' | 'POST', path: string, body?: unknown, retry = true): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json', 'X-Planner': '1', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'offline', 'Нет связи с сервером')
  }
  if (!res.headers.get('content-type')?.includes('application/json')) {
    if (res.ok && retry && (await openGate())) return api(method, path, body, false)
    throw new ApiError(res.status, 'unavailable', 'Сервер сейчас не отвечает')
  }
  const data = await res.json()
  if (!res.ok) throw new ApiError(res.status, data.error?.code ?? 'error', data.error?.message ?? 'Ошибка сервера', data.error?.fields)
  return data as T
}

let gate: Promise<boolean> | null = null
/** Открывает /gate в скрытом фрейме: браузер сам проходит проверку хостинга и получает cookie. */
function openGate(): Promise<boolean> {
  return (gate ??= new Promise<boolean>((resolve) => {
    const frame = document.createElement('iframe')
    frame.hidden = true
    const finish = (ok: boolean) => {
      clearTimeout(timer)
      removeEventListener('message', onMessage)
      frame.remove()
      gate = null
      resolve(ok)
    }
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data === 'planner-gate') finish(true)
    }
    const timer = setTimeout(() => finish(false), 15000)
    addEventListener('message', onMessage)
    frame.src = '/gate'
    document.body.append(frame)
  }))
}
