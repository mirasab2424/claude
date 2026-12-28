import { expect, heading, open, pending, test } from '../../support/fixtures'

/** Яркость 0…1 цвета фона, который видит человек (прозрачный фон — цвет холста браузера). */
const luminance = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!
    const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark') && matchMedia('(prefers-color-scheme: dark)').matches
    ctx.fillStyle = dark ? '#121212' : '#fff'
    ctx.fillRect(0, 0, 1, 1)
    for (const el of [document.documentElement, document.body]) {
      ctx.fillStyle = getComputedStyle(el).backgroundColor
      ctx.fillRect(0, 0, 1, 1)
    }
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255
  })

test('светлая тема: светлый фон', async ({ page, colorScheme }) => {
  test.skip(colorScheme !== 'light', 'только для светлой темы')
  await open(page)
  await expect(heading(page, 'Сегодня')).toBeVisible()
  expect(await luminance(page)).toBeGreaterThan(0.8)
})

test('тёмная тема: тёмный фон по настройке системы', { tag: '@ожидает' }, async ({ page, colorScheme }) => {
  test.skip(colorScheme !== 'dark', 'только для тёмной темы')
  pending('A-2: тёмной темы ещё нет, styles/index.css — заглушка')
  await open(page)
  await expect(heading(page, 'Сегодня')).toBeVisible()
  expect(await luminance(page)).toBeLessThan(0.2)
})
