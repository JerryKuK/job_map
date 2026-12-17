import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import boundaries from 'eslint-plugin-boundaries'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'public/mockServiceWorker.js', '.claude']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // 分層規則（clean architecture）：依賴方向只能由外向內
  //   domain         → 不可引用其他三層，也不可引用外部套件（測試檔可引用 vitest）
  //   application    → 只能引用 domain
  //   infrastructure → 可引用 domain、application
  //   presentation   → 可引用 domain、application，不可直接引用 infrastructure
  // 例外：組裝點（src/main.tsx）負責把 infrastructure 的實作接到 presentation，可引用全部四層。
  // 測試輔助層（src/test：假實作、組裝測試用 App 的輔助函式）可引用全部四層，但只有測試檔（*.test.*）
  // 能引用它，正式程式碼不可依賴測試輔助。
  // 同一層內部互相引用一律允許。
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: { alwaysTryTypes: true, project: './tsconfig.app.json' },
      },
      'boundaries/elements': [
        { type: 'domain', pattern: 'src/domain' },
        { type: 'application', pattern: 'src/application' },
        { type: 'infrastructure', pattern: 'src/infrastructure' },
        { type: 'presentation', pattern: 'src/presentation' },
        { type: 'test-support', pattern: 'src/test' },
      ],
      'boundaries/files': [
        { pattern: 'src/main.tsx', category: 'composition-root' },
        { pattern: 'src/**/*.test.{ts,tsx}', category: 'test' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          // 也檢查外部套件：domain 依規格不依賴任何外部套件
          checkAllOrigins: true,
          policies: [
            {
              // domain 以外的層、測試輔助層與組裝點可以使用外部套件與 Node 內建模組
              from: [
                {
                  element: {
                    types: ['application', 'infrastructure', 'presentation', 'test-support'],
                  },
                },
                { file: { categories: 'composition-root' } },
              ],
              allow: { to: { module: { origin: ['external', 'core'] } } },
            },
            {
              // domain 只有測試檔可以引用測試框架
              from: { element: { type: 'domain' }, file: { categories: 'test' } },
              allow: { to: { module: { origin: 'external', source: 'vitest' } } },
            },
            {
              from: { element: { type: 'domain' } },
              allow: { to: { element: { type: 'domain' } } },
            },
            {
              from: { element: { type: 'application' } },
              allow: { to: { element: { types: ['application', 'domain'] } } },
            },
            {
              from: { element: { type: 'infrastructure' } },
              allow: { to: { element: { types: ['infrastructure', 'application', 'domain'] } } },
            },
            {
              from: { element: { type: 'presentation' } },
              allow: { to: { element: { types: ['presentation', 'application', 'domain'] } } },
            },
            {
              // 測試輔助層：組裝測試用的 App，需要引用全部四層
              from: { element: { type: 'test-support' } },
              allow: {
                to: {
                  element: {
                    types: [
                      'domain',
                      'application',
                      'infrastructure',
                      'presentation',
                      'test-support',
                    ],
                  },
                },
              },
            },
            {
              // 只有測試檔可以引用測試輔助層
              from: { file: { categories: 'test' } },
              allow: { to: { element: { type: 'test-support' } } },
            },
            {
              // 組裝點例外：唯一可以把 infrastructure 接進 presentation 的地方
              from: { file: { categories: 'composition-root' } },
              allow: {
                to: {
                  element: { types: ['domain', 'application', 'infrastructure', 'presentation'] },
                },
              },
            },
          ],
        },
      ],
    },
  },

  // Node 環境執行的設定檔與打包設定用的程式
  {
    files: ['*.config.{js,ts}', 'vite/**/*.ts'],
    languageOptions: { globals: globals.node },
  },

  // 關閉與 Prettier 衝突的排版規則，必須放在最後
  prettier,
])
