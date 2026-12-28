import 'fake-indexeddb/auto'
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { router } from '@/router'
import HelpView from './HelpView.vue'

it('ссылки из помощи ведут на существующие экраны', () => {
  const links = mount(HelpView, { global: { plugins: [router] } }).findAll('a').map((a) => a.attributes('href')!)
  expect(links.length).toBeGreaterThan(3)
  for (const path of links) expect(router.resolve(path).name, path).toBeTruthy()
})
