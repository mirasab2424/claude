import type { Page } from '@playwright/test'
import { expect, open, TABS, test, testData } from '../../support/fixtures'
import { ui } from '../../support/ui'

/** То, по чему видно, что открылся именно этот экран. */
const screen = (page: Page, name: string) =>
  ({
    Сегодня: page.getByRole('group', { name: 'Задачи дня по времени' }),
    Календарь: page.getByRole('group', { name: 'Масштаб календаря' }),
    Карта: page.getByRole('region', { name: 'Карта мест' }),
    Итоги: page.getByRole('radiogroup', { name: 'Период итогов' }),
    Настройки: page.getByRole('heading', { level: 1, name: 'Настройки' }),
  })[name]!

test('вкладки открываются нажатием, меняют адрес, заголовок и отметку текущей', { tag: '@все-темы' }, async ({ page }) => {
  await open(page)
  const nav = page.getByRole('navigation', { name: 'Разделы' })
  for (const tab of [...TABS.slice(1, 4), TABS[0]]) {
    await nav.getByRole('link', { name: tab.name }).click()
    await expect(page).toHaveURL(tab.path)
    await expect(screen(page, tab.name)).toBeVisible()
    await expect(page).toHaveTitle(`${tab.name} · Планирование жизни`)
    await expect(nav.locator('[aria-current="page"]')).toHaveText([tab.name])
  }
  // На телефоне настройки открываются шестерёнкой на «Сегодня», на компьютере — в колонке.
  await page.getByRole('link', { name: 'Настройки' }).filter({ visible: true }).click()
  await expect(screen(page, 'Настройки')).toBeVisible()
})

test('экраны показывают тестовые данные', async ({ page }) => {
  await open(page)
  const day0 = testData.tasks.filter((t) => 'day' in t && t.day === 0)
  for (const t of day0) await expect(ui(page).row(t.title)).toHaveCount(1)
  await expect(page.getByText(`Сделано 0 из ${day0.length}`)).toBeVisible()
  await open(page, '/map')
  await expect(page.getByText('3 места, 5 посещений')).toBeVisible()
  await open(page, '/reviews')
  // По умолчанию «Итоги» показывают вчерашний день.
  const done = testData.tasks.filter((t) => 'day' in t && t.day === -1 && t.status === 'done').length
  await expect(page.getByText(`${done} из ${done}`, { exact: true })).toBeVisible()
  await open(page, '/settings')
  await expect(page.getByRole('button', { name: 'Стереть тестовые данные' })).toBeVisible()
})

test('по разделам можно пройти клавиатурой', async ({ page }) => {
  await open(page)
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    if (await page.getByRole('link', { name: 'Итоги', exact: true }).evaluate((el) => el === document.activeElement)) break
  }
  await expect(page.getByRole('link', { name: 'Итоги', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(screen(page, 'Итоги')).toBeVisible()
})

test('кнопки браузера «назад» и «вперёд» работают', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'Карта' }).click()
  await expect(screen(page, 'Карта')).toBeVisible()
  await page.goBack()
  await expect(screen(page, 'Сегодня')).toBeVisible()
  await page.goForward()
  await expect(screen(page, 'Карта')).toBeVisible()
})

test('неизвестный путь и /login ведут на «Сегодня»', async ({ page }) => {
  for (const path of ['/takogo-puti/net', '/login']) {
    await open(page, path)
    await expect(page).toHaveURL('/')
    await expect(screen(page, 'Сегодня')).toBeVisible()
  }
})

test('ссылка на несуществующую задачу объясняет, что её нет', async ({ page }) => {
  await page.goto('/calendar?task=00000000-0000-4000-8000-000000000000')
  await expect(ui(page).card.getByText('Задача не найдена')).toBeVisible()
  await ui(page).cardClose.click()
  await expect(screen(page, 'Календарь')).toBeVisible()
})

test('нет прокрутки вбок ни на одном экране', { tag: '@все-темы' }, async ({ page, isMobile }) => {
  const { width: full, height } = page.viewportSize()!
  const paths = ['/', '/calendar?view=day', '/calendar?view=week', '/calendar?view=month', '/calendar?view=year', '/map', '/reviews', '/wishes', '/settings', '/help']
  for (const path of paths) {
    await open(page, path)
    for (const width of isMobile ? [full, 360, 320] : [full]) {
      await page.setViewportSize({ width, height })
      // Телефон увеличивает окно под широкую вёрстку, поэтому сравниваем с заданной шириной.
      await expect.soft.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: `${path} при ${width} px`, timeout: 1000 }).toBeLessThanOrEqual(width)
    }
  }
})
