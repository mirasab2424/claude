// Запуск из sites/planner/web: npx vitest run --config ../docs/qa/repro/vitest.config.ts
import { fileURLToPath, URL } from 'node:url'
import vue from '../../../web/node_modules/@vitejs/plugin-vue/dist/index.mjs'

// В Git Bash переменная TZ до node не доходит, поэтому пояс задаётся своей переменной.
if (process.env.QA_TZ) process.env.TZ = process.env.QA_TZ
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const lib = (p: string) => at(`../../../web/node_modules/${p}`)

export default {
  root: at('../../../web'),
  // Без transformAssetUrls картинка /icon.svg на Windows превращается в неверный путь file:///icon.svg.
  plugins: [vue({ template: { transformAssetUrls: false } })],
  resolve: {
    alias: [
      { find: '@contract', replacement: at('../../../contract') },
      { find: /^@\//, replacement: at('../../../web/src/') },
      { find: /^vitest$/, replacement: lib('vitest/dist/index.js') },
      { find: /^fake-indexeddb$/, replacement: lib('fake-indexeddb/build/esm/index.js') },
      { find: /^dexie$/, replacement: lib('dexie/import-wrapper.mjs') },
      { find: /^vue-router$/, replacement: lib('vue-router') },
      { find: /^@vue\/test-utils$/, replacement: lib('@vue/test-utils/dist/vue-test-utils.esm-bundler.mjs') },
    ],
  },
  server: { fs: { allow: [at('../../..')] } },
  test: { environment: 'happy-dom', dir: at('./web'), include: ['**/*.test.ts'], testTimeout: 15000 },
}
