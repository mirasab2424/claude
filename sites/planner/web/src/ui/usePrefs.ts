import { reactive, watch } from 'vue'

export type Theme = 'auto' | 'light' | 'dark'
export interface Prefs { theme: Theme; dayStart: string; dayEnd: string }

const KEY = 'planner.prefs'
const DEFAULTS: Prefs = { theme: 'auto', dayStart: '07:00', dayEnd: '23:00' }

function load(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

const prefs = reactive(load())

function applyTheme() {
  if (prefs.theme === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = prefs.theme
}
applyTheme()
watch(prefs, () => {
  applyTheme()
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* приватный режим: живём без сохранения */ }
})

/** Настройки этого устройства: тема и границы дня для дуги. */
export const usePrefs = () => prefs
