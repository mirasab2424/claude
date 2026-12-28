import { expect, open, test } from '../../support/fixtures'
import { addTask, ui } from '../../support/ui'

const NEW = 'QA ночное дело'

test.describe('сразу после полуночи', () => {
  // В UTC ещё 16 декабря: проверяем, что день берётся местный.
  test.use({ now: '2026-12-17T00:20:00+05:00' })
  test('новая задача и отметка относятся к новому местному дню', async ({ page }) => {
    const u = ui(page)
    await open(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/17\s*декабря, четверг/)
    await addTask(page, NEW)
    await u.check(NEW).click()
    await expect(u.check(NEW)).toBeChecked()
    await open(page, '/calendar?view=month')
    await expect(page.getByRole('button', { name: /^17 декабря, задач: 5/ })).toBeVisible()
    await open(page, '/reviews')
    await page.getByRole('button', { name: 'Следующий период' }).click()
    await expect(page.getByRole('heading', { name: 'четверг, 17 декабря' })).toBeVisible()
    await expect(page.getByText('1 из 5')).toBeVisible()
  })
})

test.describe('экран открыт в полночь', () => {
  test.use({ now: '2026-12-16T23:58:00+05:00' })
  test('«Сегодня» само переходит на новый день, несделанное уходит в прошлые', async ({ page }) => {
    await open(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/16\s*декабря, среда/)
    await page.clock.runFor('05:00')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/17\s*декабря, четверг/)
    await expect(page.locator('section').filter({ hasText: 'С прошлых дней' })).toContainText('Тест: позвонить родным')
  })
})
