import { expect, open, reload, test } from '../../support/fixtures'
import { ui } from '../../support/ui'

const CALL = 'Тест: позвонить родным'

test('фокус: время идёт и после перезагрузки, пауза его останавливает, итог виден в карточке', async ({ page }) => {
  const u = ui(page)
  const focus = page.getByRole('dialog', { name: 'Фокус на задаче' })
  const time = focus.getByRole('timer')
  await open(page)
  await u.open(CALL).click()
  await u.card.getByRole('button', { name: 'Начать и засечь время' }).click()
  await expect(focus.getByRole('heading', { name: CALL })).toBeVisible()
  await page.clock.fastForward('04:00')
  await expect(time).toHaveText(/^4:\d\d$/)
  // Свернули: плашка таймера ведёт обратно.
  await focus.getByRole('button', { name: /^Свернуть/ }).click()
  await page.getByRole('button', { name: `Идёт таймер: ${CALL}. Открыть` }).click()
  await reload(page)
  // Часы страницы после перезагрузки идут дальше, а не начинаются заново.
  await expect(time).toHaveText(/^4:\d\d$/)
  await focus.getByRole('button', { name: 'Пауза' }).click()
  const stopped = await time.textContent()
  await page.clock.fastForward('10:00')
  await expect(time).toHaveText(stopped!)
  await focus.getByRole('button', { name: 'Сделано' }).click()
  await focus.getByRole('button', { name: 'Отлично' }).click()
  await focus.getByLabel('Комментарий').fill('QA фокус')
  await focus.getByRole('button', { name: 'Готово' }).click()
  await expect(focus).toBeHidden()
  await u.finished.locator('summary').click()
  await expect(u.check(CALL)).toBeChecked()
  await u.open(CALL).click()
  await expect(u.card.getByText('Потрачено 4 мин')).toBeVisible()
  await expect(u.card.getByRole('listitem').filter({ hasText: 'QA фокус' })).toContainText('отлично')
})

test('поиск: по названию, комментарию и в чужой раскладке; ничего нет — предлагает создать', async ({ page, isMobile }) => {
  const u = ui(page)
  await open(page)
  if (isMobile) await page.getByRole('main').getByRole('button', { name: 'Поиск' }).click()
  else await page.keyboard.press('Control+k')
  const panel = page.getByRole('dialog', { name: 'Поиск' })
  const field = panel.getByRole('combobox', { name: 'Поиск и команды' })
  const first = panel.getByRole('listbox', { name: 'Результаты' }).getByRole('option').first()
  await expect(field).toBeFocused()
  await field.fill('карточки')
  await expect(first).toContainText('Комментарий: К вечеру половина забылась')
  await field.fill('gjpdjybnm') // «позвонить» на английской раскладке
  await expect(first).toContainText(CALL)
  await field.press('Enter')
  await expect(u.cardTitle).toHaveValue(CALL)
  await u.cardClose.click()

  if (isMobile) await page.getByRole('main').getByRole('button', { name: 'Поиск' }).click()
  else await page.keyboard.press('Control+k')
  await field.fill('QA небывалое')
  await panel.getByRole('button', { name: 'Создать задачу «QA небывалое»' }).click()
  await expect(u.captureText).toHaveValue('QA небывалое')
  await u.captureAdd.click()
  await expect(u.row('QA небывалое')).toHaveCount(1)
})
