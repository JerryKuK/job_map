# 議題追蹤：本機 Markdown

本專案的議題與規格以 markdown 檔案存放在 `.scratch/` 底下。

## 慣例

- 一個功能一個資料夾：`.scratch/<功能名稱>/`
- 規格放在 `.scratch/<功能名稱>/spec.md`
- 實作工單一張一檔，放在 `.scratch/<功能名稱>/issues/<NN>-<簡稱>.md`，從 `01` 開始編號，不可合併成單一工單檔
- 分類狀態寫在每份議題檔開頭附近的 `Status:` 那一行（可用的字串見 `triage-labels.md`）
- 留言與討論紀錄附加在檔案最下方的 `## Comments` 標題底下

## 當技能說「發佈到議題追蹤系統」

在 `.scratch/<功能名稱>/` 底下建立新檔案（資料夾不存在就先建立）。

## 當技能說「取得相關工單」

讀取所指路徑的檔案。使用者通常會直接給路徑或工單編號。

## Wayfinding 操作

供 `/wayfinder` 使用。**地圖**是一份檔案，每張工單各有一份**子檔案**。

- **地圖**：`.scratch/<工作名稱>/map.md`（內容為 Notes、Decisions-so-far、Fog 三段）。
- **子工單**：`.scratch/<工作名稱>/issues/NN-<簡稱>.md`，從 `01` 開始編號，內文寫要回答的問題。`Type:` 那一行記錄工單類型（`research`／`prototype`／`grilling`／`task`）；`Status:` 那一行記錄 `claimed`／`resolved`。
- **阻擋關係**：在開頭附近寫一行 `Blocked by: NN, NN`。所列的檔案全部為 `resolved` 時，該工單才算解除阻擋。
- **前緣**：掃描 `.scratch/<工作名稱>/issues/`，找出未完成、未被阻擋、未被認領的檔案；編號最小的優先。
- **認領**：動工前先把狀態設為 `Status: claimed` 並存檔。
- **解決**：把答案附加在 `## Answer` 標題底下，把狀態設為 `Status: resolved`，再到 `map.md` 的 Decisions-so-far 附加一筆脈絡指引（摘要加連結）。
