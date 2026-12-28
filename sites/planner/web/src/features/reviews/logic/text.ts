const rules = new Intl.PluralRules('ru-RU')

export function plural(n: number, one: string, few: string, many: string): string {
  const form = rules.select(n)
  return form === 'one' ? one : form === 'few' ? few : many
}

export const count = (n: number, one: string, few: string, many: string): string => `${n} ${plural(n, one, few, many)}`

/** Одна цифра после запятой: 1,4 */
export const factor = (n: number): string => n.toFixed(1).replace('.', ',')

export function minutes(total: number): string {
  const h = Math.floor(total / 60)
  const m = Math.round(total % 60)
  return [h ? `${h} ч` : '', m || !h ? `${m} мин` : ''].filter(Boolean).join(' ')
}
