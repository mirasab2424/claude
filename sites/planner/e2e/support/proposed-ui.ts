import type { Page } from '@playwright/test'

/**
 * ПРЕДЛОЖЕНИЕ, а не описание готового интерфейса: таких элементов в продукте пока нет.
 * Имена для согласования — в README.md. Если дизайн выберет другие, правится только этот файл.
 * Из контракта взято лишь одно: открытая задача — `?task=<uuid>`.
 */
export const proposed = (page: Page) => {
  const form = page.getByRole('dialog', { name: 'Новая задача' })
  const card = page.getByRole('dialog', { name: 'Задача' })
  return {
    newTask: page.getByRole('button', { name: 'Новая задача' }),
    form,
    title: form.getByLabel('Название'),
    date: form.getByLabel('Дата'),
    place: form.getByLabel('Место'),
    save: form.getByRole('button', { name: 'Сохранить' }),
    task: (title: string) => page.getByRole('listitem').filter({ hasText: title }),
    openTask: (title: string) => page.getByRole('link', { name: title }),
    done: (title: string) => page.getByRole('checkbox', { name: `Выполнено: ${title}` }),
    card,
    move: card.getByRole('button', { name: 'Перенести' }),
    tomorrow: page.getByRole('button', { name: 'Завтра' }),
    comment: card.getByLabel('Комментарий'),
    sendComment: card.getByRole('button', { name: 'Добавить комментарий' }),
    /** День календаря: группа с датой в виде «29 декабря 2026». */
    day: (label: string) => page.getByRole('group', { name: label }),
    marker: (place: string) => page.getByRole('button', { name: place }),
  }
}
