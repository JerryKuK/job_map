## Agent skills

### 議題追蹤

議題與規格以本機 markdown 檔案存放在 `.scratch/<功能名稱>/` 底下。詳見 `docs/agents/issue-tracker.md`。

### 分類標籤

沿用五個預設分類標籤（`needs-triage`、`needs-info`、`ready-for-agent`、`ready-for-human`、`wontfix`）。詳見 `docs/agents/triage-labels.md`。

### 領域文件

單一情境：專案根目錄一份 `GLOSSARY.md` 與一個 `docs/adr/`。詳見 `docs/agents/domain.md`。

## 收尾審查

全部功能完成後，最後要跑 `/mattpocock-skills:code-review`，而且要切換成 **Fable 模型、high 力度**再跑。

- 開始審查前，先確認目前對話的模型是 Fable、力度是 high；不是的話先提醒使用者切換，切換完才開始。
- 該技能啟動的審查子代理，模型一律指定為 Fable、力度指定為 high。
