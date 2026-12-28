import type { Page } from '@playwright/test'
import { open } from './fixtures'

/**
 * Даёт тестам настоящий модуль хранилища приложения: dev-сервер Vite отдаёт исходники,
 * и повторный import возвращает уже загруженный экземпляр. В сборке так нельзя.
 */
export async function openWithStore(page: Page, path = '/') {
  await open(page, path)
  await attach(page)
}

export async function attach(page: Page) {
  await page.evaluate(async () => {
    const [store, dates] = await Promise.all([import('/src/core/store.ts' as string), import('/src/core/dates.ts' as string)])
    Object.assign(window, { qa: { store: store.useStore(), dates } })
  })
}

/** Сколько неудалённых задач видит приложение. */
export const count = (page: Page) => page.evaluate(() => window.qa.store.tasks.length as number)

/** Чтение IndexedDB в обход приложения. */
export function readDb(page: Page, table: 'records' | 'dirty' | 'meta'): Promise<any[]> {
  return page.evaluate(
    (name) =>
      new Promise<any[]>((resolve, reject) => {
        const req = indexedDB.open('planner-demo')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const all = req.result.transaction(name).objectStore(name).getAll()
          all.onerror = () => reject(all.error)
          all.onsuccess = () => {
            req.result.close()
            resolve(all.result)
          }
        }
      }),
    table,
  )
}

export async function record(page: Page, table: string, id: string) {
  return (await readDb(page, 'records')).find((r) => r.key === `${table}:${id}`)?.value
}

declare global {
  interface Window {
    qa: { store: any; dates: any }
  }
}
