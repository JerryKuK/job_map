# 領域文件

各工程技能在探索程式碼時，應如何使用本專案的領域文件。

## 探索前先讀這些

- 專案根目錄的 **`GLOSSARY.md`**，或
- 專案根目錄的 **`GLOSSARY-MAP.md`**（若存在）：它會指向每個情境各自的 `GLOSSARY.md`，請讀與主題相關的每一份。
- **`docs/adr/`**：讀與即將處理的範圍有關的 ADR。多情境專案還要查看 `src/<情境>/docs/adr/` 中屬於該情境的決策。

這些檔案若不存在，**直接繼續，不必提出**。不要指出它們缺少，也不要建議預先建立。`/domain-modeling` 技能（經由 `/grill-with-docs` 與 `/improve-codebase-architecture` 觸發）會在用語或決策真正定案時才建立它們。

## 檔案結構

單一情境的專案（大多數專案，本專案屬於這一種）：

```
/
├── GLOSSARY.md
├── docs/adr/
│   └── 0001-distance-filter-in-mock-api-with-localstorage.md
└── src/
```

多情境的專案（根目錄有 `GLOSSARY-MAP.md`）：

```
/
├── GLOSSARY-MAP.md
├── docs/adr/                          ← 全系統的決策
└── src/
    ├── ordering/
    │   ├── GLOSSARY.md
    │   └── docs/adr/                  ← 該情境專屬的決策
    └── billing/
        ├── GLOSSARY.md
        └── docs/adr/
```

## 使用詞彙表的用語

當你的產出提到某個領域概念（議題標題、重構提案、假設、測試名稱），請使用 `GLOSSARY.md` 所定義的用語，不要改用詞彙表明確列為避免的同義詞。

如果需要的概念還不在詞彙表中，這是一個訊號：要嘛你在發明專案不使用的語言（請重新考慮），要嘛確實有缺口（記下來交給 `/domain-modeling`）。

## 指出與 ADR 的衝突

如果你的產出與既有的 ADR 相牴觸，請明確指出，不要默默推翻：

> _與 ADR-0007（event-sourced orders）牴觸，但值得重新討論，因為…_
