import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { TABLES, fieldsOf } from '@/core/schema'

it('типы TypeScript содержат ровно поля контракта', () => {
  const src = readFileSync('src/core/types.ts', 'utf8')
  const tables = Object.fromEntries([...src.match(/interface Tables \{([^}]*)\}/)![1]!.matchAll(/(\w+): (\w+)/g)].map((m) => [m[1], m[2]]))
  expect(Object.keys(tables).sort()).toEqual([...TABLES].sort())
  for (const t of TABLES) {
    const body = src.match(new RegExp(`interface ${tables[t]} extends Base \\{([\\s\\S]*?)\\n\\}`))![1]!
    expect([...body.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]), t).toEqual(Object.keys(fieldsOf(t)))
  }
})
