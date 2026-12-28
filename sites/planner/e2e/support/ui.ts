import type { Page } from '@playwright/test'
import { expect } from './fixtures'

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Элементы настоящего интерфейса по роли и доступному имени. Изменилась подпись — правится только этот файл. */
export const ui = (page: Page) => {
  const capture = page.getByRole('dialog', { name: 'Новая задача' })
  const card = page.getByRole('dialog', { name: 'Задача', exact: true })
  // Внутри открытой панели есть своя копия сообщения; общая — последняя.
  const toast = page.locator('.toast').last()
  return {
    // Быстрый ввод
    newTask: page.getByRole('button', { name: 'Новая задача' }),
    capture,
    captureText: capture.getByLabel('Что сделать'),
    captureAdd: capture.getByRole('button', { name: 'Добавить', exact: true }),
    // Списки
    row: (title: string) => page.getByRole('main').getByRole('listitem').filter({ hasText: title }),
    open: (title: string) => page.getByRole('main').getByRole('button', { name: new RegExp(`^${esc(title)}`) }).first(),
    check: (title: string) => page.getByRole('main').getByRole('checkbox', { name: new RegExp(`: ${esc(title)} \\(`) }),
    finished: page.locator('details').filter({ hasText: /^Сделано/ }),
    // Карточка
    card,
    cardTitle: card.getByLabel('Задача', { exact: true }),
    cardClose: card.getByRole('button', { name: 'Закрыть' }),
    // Сообщение внизу
    toast,
    undo: toast.getByRole('button', { name: 'Отменить' }),
  }
}

/** Создаёт задачу одной строкой, как человек. */
export async function addTask(page: Page, line: string) {
  const u = ui(page)
  await u.newTask.click()
  await u.captureText.fill(line)
  await u.captureAdd.click()
  await expect(u.capture).toBeHidden()
  await expect(u.toast.getByText(/^Добавлено/)).toBeVisible()
}
