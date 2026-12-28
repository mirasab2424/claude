/** Приложение для Android: внутри него обычная загрузка файла не работает, сохраняет само приложение. */
interface Native { saveFile?: (name: string, mime: string, text: string) => void }

export function saveFile(name: string, mime: string, text: string): void {
  const native = (window as unknown as { PlannerNative?: Native }).PlannerNative
  if (native?.saveFile) return native.saveFile(name, mime, text)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

export const MAX_FILE = 30 * 1024 * 1024
