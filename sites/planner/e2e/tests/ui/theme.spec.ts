import type { Page } from '@playwright/test'
import { expect, open, reload, TABS, test } from '../../support/fixtures'

/** Яркость фона страницы, 0…1. */
const luminance = (page: Page) =>
  page.evaluate(() => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    if (a !== 255) throw new Error('фон страницы прозрачный')
    return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255
  })
const expectTheme = (page: Page, dark: boolean) =>
  expect.poll(() => luminance(page).then((l) => (l < 0.2 ? 'тёмная' : l > 0.8 ? 'светлая' : l))).toBe(dark ? 'тёмная' : 'светлая')

test('тема следует за системой на всех вкладках', { tag: '@все-темы' }, async ({ page, colorScheme }) => {
  for (const tab of TABS) {
    await open(page, tab.path)
    await expectTheme(page, colorScheme === 'dark')
  }
})

test('переключатель темы сильнее системы, сохраняется, «Авто» возвращает', { tag: '@все-темы' }, async ({ page, colorScheme }) => {
  const dark = colorScheme === 'dark'
  await open(page, '/settings')
  const theme = page.getByRole('radiogroup', { name: 'Тема' })
  await theme.getByRole('radio', { name: dark ? 'Светлая' : 'Тёмная' }).click()
  await expectTheme(page, !dark)
  await reload(page)
  await expectTheme(page, !dark)
  await theme.getByRole('radio', { name: 'Авто' }).click()
  await expectTheme(page, dark)
})
