# 01: 專案骨架與提交前機密掃描

**What to build:** 建立可運作的專案骨架：開啟網頁能看到一個空白的 JobMap 頁面，測試指令能跑，分層規則會被靜態檢查，且每次提交前都會自動執行機密掃描。

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] 已初始化版本控制，主分支為 main，不設定遠端
- [ ] 以 React、TypeScript、Vite、pnpm、Tailwind CSS 建立專案，開發伺服器能顯示繁體中文的空白首頁
- [ ] ESLint 與 Prettier 可執行且無錯誤
- [ ] 建立 domain、application、infrastructure、presentation 四層，內層引用外層時 ESLint 會報錯（以一個刻意違規的例子驗證後移除）
- [ ] Vitest 與 Testing Library 可執行，至少有一個通過的範例測試
- [ ] MSW 在開發與正式打包都會啟動
- [ ] 提交前檢查依序執行 Gitleaks 與 TruffleHog，任一發現問題即中止提交
- [ ] 以一個假造的機密實際驗證提交會被擋下，驗證後不留在版本歷史中
- [ ] Google Maps 金鑰由環境變數提供，實際值不進版控，只提交不含金鑰的範例設定
- [ ] 程式碼註解與 commit 訊息皆為繁體中文
