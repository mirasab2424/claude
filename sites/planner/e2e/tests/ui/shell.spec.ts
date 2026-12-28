import type { Page } from '@playwright/test'
import { expect, heading, open, pending, TABS, test, testData } from '../../support/fixtures'

test('демо открывается и показывает тестовые данные', async ({ page }) => {
  await open(page)
  await expect(heading(page, 'Сегодня')).toBeVisible()
  await expect(page.getByText(`Задач: ${testData.tasks.length}`, { exact: true })).toBeVisible()
})

test('вкладки открываются нажатием, меняют адрес, заголовок и отметку текущей', async ({ page }) => {
  await open(page)
  const nav = page.getByRole('navigation')
  await expect(nav.getByRole('link')).toHaveText(TABS.map((t) => t.name))
  for (const tab of [...TABS.slice(1), TABS[0]]) {
    await nav.getByRole('link', { name: tab.name, exact: true }).click()
    await expect(page).toHaveURL(tab.path)
    await expect(heading(page, tab.name)).toBeVisible()
    await expect(page).toHaveTitle(`${tab.name} · Планирование жизни`)
    await expect(nav.locator('[aria-current="page"]')).toHaveText([tab.name])
  }
})

test('числа на экранах совпадают с тестовыми данными', async ({ page }) => {
  const rated = testData.tasks.filter((t) => 'rating' in t).length
  const expected: Record<string, string> = {
    '/calendar': `Задач: ${testData.tasks.length}`,
    '/map': `Мест: ${testData.places.length}`,
    '/reviews': `Оценок: ${rated}`,
    '/settings': 'Есть тестовые данные',
  }
  for (const [path, text] of Object.entries(expected)) {
    await open(page, path)
    await expect(page.getByText(text, { exact: true })).toBeVisible()
  }
})

test('по вкладкам можно пройти клавиатурой', async ({ page }) => {
  await open(page)
  for (const tab of TABS) {
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: tab.name, exact: true })).toBeFocused()
  }
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/reviews')
  await expect(heading(page, 'Итоги')).toBeVisible()
})

test('кнопки браузера «назад» и «вперёд» работают', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'Карта' }).click()
  await expect(heading(page, 'Карта')).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Сегодня')).toBeVisible()
  await page.goForward()
  await expect(heading(page, 'Карта')).toBeVisible()
})

test('неизвестный путь ведёт на «Сегодня»', async ({ page }) => {
  await open(page, '/takogo-puti/net')
  await expect(page).toHaveURL('/')
  await expect(heading(page, 'Сегодня')).toBeVisible()
})

test('вошедшего со страницы входа возвращает на «Сегодня»', async ({ page }) => {
  await open(page, '/login')
  await expect(page).toHaveURL('/')
})

test('ссылка на несуществующую задачу не ломает экран', async ({ page }) => {
  await open(page, '/calendar?task=00000000-0000-4000-8000-000000000000')
  await expect(heading(page, 'Календарь')).toBeVisible()
})

/** Ширина содержимого на каждой вкладке. Окно сравниваем с заданной шириной: на телефоне широкая вёрстка увеличивает и его. */
async function expectNoSideScroll(page: Page, widths: number[]) {
  const { height } = page.viewportSize()!
  for (const width of widths) {
    await page.setViewportSize({ width, height })
    for (const tab of TABS) {
      await open(page, tab.path)
      await expect(heading(page, tab.name)).toBeVisible()
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth)
      expect.soft(scroll, `${tab.path} при ${width} px`).toBeLessThanOrEqual(width)
    }
  }
}

test('нет горизонтальной прокрутки', async ({ page }) => {
  await expectNoSideScroll(page, [page.viewportSize()!.width])
})

test('нет горизонтальной прокрутки на узких телефонах, 360 и 320 px', { tag: '@ожидает' }, async ({ page, isMobile }) => {
  test.skip(!isMobile, 'только для телефона')
  pending('A-1: временное меню шире экрана (AppShell.vue:7)')
  await expectNoSideScroll(page, [360, 320])
})
