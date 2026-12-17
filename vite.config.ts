/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { contentSecurityPolicy } from './vite/content-security-policy.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
  test: {
    environment: 'jsdom',
    // 只跑 src 與 vite 底下的測試：子代理的工作目錄放在 .claude/worktrees/，不可被一起掃進來。
    // vite/ 底下是打包設定用的程式（例如 CSP）與它的測試
    include: ['src/**/*.test.{ts,tsx}', 'vite/**/*.test.ts'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
