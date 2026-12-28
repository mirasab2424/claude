import { expect, open, reload, settled, test } from '../../support/fixtures'
import { ui } from '../../support/ui'

test('знакомство: часы, типы, цель и первый шаг сохраняются, примеры убираются', async ({ page }) => {
  const u = ui(page)
  await page.goto('/')
  const start = page.getByRole('dialog', { name: 'Настройка перед началом' })
  const next = start.getByRole('button', { name: 'Дальше' })

  await expect(start.getByRole('heading', { name: 'Когда вы заняты?' })).toBeVisible()
  await start.getByRole('radio', { name: 'Пн–Пт' }).click()
  await start.getByLabel('Встаю в').fill('06:30')
  await next.click()

  await expect(start.getByRole('heading', { name: 'Чем хотите заниматься?' })).toBeVisible()
  await start.getByRole('button', { name: 'Навык', exact: true }).click()
  await start.getByLabel('Свой тип').fill('QA музыка')
  await next.click()

  await expect(start.getByRole('heading', { name: 'К чему идёте?' })).toBeVisible()
  await start.getByLabel('Цель', { exact: true }).fill('QA цель')
  await start.getByRole('textbox', { name: 'Первый шаг на сегодня' }).fill('QA первый шаг')
  await start.getByRole('button', { name: 'Начать' }).click()
  await expect(start).toBeHidden()

  await reload(page)
  await expect(u.row('QA первый шаг')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /QA цель.*0 из 1 шага/ })).toBeVisible()
  await expect(page.getByRole('main').getByText('Тест:')).toHaveCount(0)
  await expect(start).toBeHidden()

  await settled(page)
  await page.goto('/settings')
  await expect(page.getByLabel('День начинается')).toHaveValue('06:30')
  await expect(page.getByRole('button', { name: 'Изменить тип QA музыка' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Изменить тип Навык' })).toHaveCount(0)
})

test('закрытое знакомство и прочитанная подсказка больше не появляются', async ({ page }) => {
  await open(page)
  const hint = page.getByRole('complementary', { name: 'Подсказка' })
  await hint.getByRole('button', { name: 'Понятно' }).click()
  await expect(hint).toBeHidden()
  await reload(page)
  await expect(page.getByText(/^Сделано 0 из 4/)).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Настройка перед началом' })).toBeHidden()
  await expect(hint).toBeHidden()
})
