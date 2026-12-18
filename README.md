# JobMap

以地圖為主要介面的求職情境：求職者依所在位置與距離尋找職缺。

本專案沒有真後端，所有 API 由 MSW 在瀏覽器裡模擬，職缺資料存在瀏覽器的 localStorage。

## 安裝與啟動

### 環境需求

- Node.js 22.12 以上（版本記在 `.nvmrc`）
- pnpm 11
- Google Maps 瀏覽器金鑰，需在 Google Cloud 啟用 Maps JavaScript API、Places API (New) 與 Geocoding API。免費的地圖金鑰可從 [Google Maps Platform 的示範金鑰頁面](https://mapsplatform.google.com/intl/zh-TW_tw/maps-demo-key/?utm_experiment=13103295)申請
- 要提交程式碼的話，另需在本機安裝 Gitleaks 與 TruffleHog（提交前會掃描機密，找不到工具就擋下提交）

### 步驟

```bash
pnpm install
cp .env.example .env.local   # 再填入金鑰
pnpm dev
```

### 環境變數

放在不進版控的 `.env.local`，範例見 `.env.example`。

| 變數                       | 必填 | 說明                                                   |
| -------------------------- | ---- | ------------------------------------------------------ |
| `VITE_GOOGLE_MAPS_API_KEY` | 是   | Google Maps 瀏覽器金鑰；請在 Google Cloud 設定網址限制 |
| `VITE_GOOGLE_MAPS_MAP_ID`  | 否   | 地圖標記需要的 Map ID；留空則使用 Google 的示範 Map ID |

未啟用 Places API (New) 時，只有地址搜尋框會顯示錯誤，其餘功能照常。

未啟用 Geocoding API 時，只有職缺表單拖動圖釘會顯示錯誤（圖釘彈回原位、地址不變），其餘功能照常。金鑰若有限制可用的 API，也要把 Geocoding API 加進去。

## 功能

- 依搜尋中心與搜尋範圍（1 到 30 公里，預設 5 公里）列出職缺，依距離排序
- 清單與地圖同步：點清單，地圖移到該職缺的標記；點標記，清單捲到該筆
- 以分頁篩選僱用類型（全部、正職、打工），各分頁顯示筆數
- 搜尋中心可以是我的位置、搜尋到的地址，或地圖目前畫面的中心（「搜尋此區域」）
- 取不到我的位置時，改用預設位置（台北車站）並顯示提示
- 新增、編輯、刪除職缺；表單裡可拖動圖釘指定位置，地址會跟著換成圖釘所在位置的地址
- 搜尋範圍與目前分頁會記住，重新整理後沿用
- 測試面板（畫面角落的齒輪）：手動製造 API 失敗、調整回應延遲、把職缺重設成初始的 100 筆

用語的定義見 [`GLOSSARY.md`](GLOSSARY.md)。

## 畫面

畫面中的職缺都是模擬 API 的假資料。

![首頁：左側職缺清單依距離排序，右側地圖顯示搜尋範圍圓與職缺標記](docs/screenshots/01-home.png)

### 新增職缺

| 填寫表單、選地址、拖動圖釘                               | 存檔後出現在清單                                               |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| ![新增職缺表單](docs/screenshots/02-create-job-form.png) | ![新職缺出現在清單第一筆](docs/screenshots/03-job-created.png) |

### 失敗處理

| 表單驗證                                                             | 寫入失敗時保留表單內容                                                       | 讀取失敗可重試                                                        |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| ![空白送出時各欄位顯示提示](docs/screenshots/04-form-validation.png) | ![存檔時斷線，顯示無法連線且內容保留](docs/screenshots/05-write-failure.png) | ![讀取失敗的錯誤畫面與重試按鈕](docs/screenshots/06-read-failure.png) |

職缺文字裡的 HTML 只會以純文字顯示：

<img src="docs/screenshots/07-xss-shown-as-text.png" alt="職稱中的 img 標籤以純文字顯示在清單上" width="420" />

### 手機版面

| 面板收合，以地圖為主                              | 面板上拉，以清單為主                               |
| ------------------------------------------------- | -------------------------------------------------- |
| ![手機版地圖](docs/screenshots/08-mobile-map.png) | ![手機版清單](docs/screenshots/09-mobile-list.png) |

## 使用方式

### 指令

| 指令              | 做什麼                                   |
| ----------------- | ---------------------------------------- |
| `pnpm dev`        | 啟動開發伺服器                           |
| `pnpm build`      | 型別檢查後打包到 `dist/`                 |
| `pnpm preview`    | 在本機預覽打包結果                       |
| `pnpm test`       | 跑一次全部測試                           |
| `pnpm test:watch` | 監看模式跑測試                           |
| `pnpm lint`       | ESLint（含分層規則）與 Prettier 格式檢查 |
| `pnpm format`     | 以 Prettier 排版                         |

### 測試面板

畫面角落的齒輪按鈕，所有人都看得到。

- **讀取失敗**：伺服器錯誤、離線、逾時、回應格式不符
- **寫入失敗**：伺服器錯誤、離線、逾時
- **回應延遲**：每個請求回應前等待的毫秒數（預設 300）
- **重設資料**：把職缺還原成初始的 100 筆，不影響搜尋偏好

失敗設定只存在記憶體，重新整理就還原。

## 架構

技術：React 19、TypeScript、Vite、Tailwind CSS、TanStack Query、axios、zod、MSW、Google Maps（`@vis.gl/react-google-maps`）、Vitest 與 Testing Library。

### 分層

採 clean architecture，依賴方向只能由外向內。這條規則由 ESLint 檢查（`eslint.config.js`），違反時 `pnpm lint` 會失敗。

```
presentation ──┐
               ├──> application ──> domain
infrastructure ┘
```

| 層               | 位置                 | 放什麼                                                            | 可以引用                |
| ---------------- | -------------------- | ----------------------------------------------------------------- | ----------------------- |
| `domain`         | `src/domain`         | 職缺、座標、搜尋範圍的規則與型別；不依賴任何外部套件              | 只有自己                |
| `application`    | `src/application`    | 對外部世界的介面（職缺存取、定位、地址搜尋、地圖）與搜尋偏好      | `domain`                |
| `infrastructure` | `src/infrastructure` | 介面的實作：HTTP、Google Maps、瀏覽器定位、localStorage、模擬 API | `domain`、`application` |
| `presentation`   | `src/presentation`   | React 元件與 hooks                                                | `domain`、`application` |

兩個例外：

- **組裝點** `src/main.tsx`：唯一可以同時引用 `infrastructure` 與 `presentation` 的檔案，負責把真的實作注入 `App`。
- **測試輔助** `src/test`：假的地圖、定位、地址搜尋等實作，可引用全部四層，但只有測試檔能引用它。

`presentation` 不直接碰 `infrastructure`，所以測試時可以把 Google Maps 與定位換成假的實作，不需要金鑰與網路。

### 資料流

```
元件 ──> TanStack Query ──> JobRepository（介面）
                                │
                    job-api-repository（axios + zod 驗證回應）
                                │  HTTP /api/...
                    MSW 模擬 API（篩選距離、排序、計算筆數）
                                │
                           localStorage
```

- 距離篩選、排序都在 API 端做，前端只送出座標、公里數與僱用類型。日後換成真後端時，前端的查詢方式不必更動。
- 模擬 API 把職缺寫進 localStorage 是刻意的，讓新增、編輯、刪除的結果在重新整理後仍然存在。
- 打包後的正式版同樣使用模擬 API。

這個決定的理由與後果見 [`docs/adr/0001-distance-filter-in-mock-api-with-localstorage.md`](docs/adr/0001-distance-filter-in-mock-api-with-localstorage.md)。

### 目錄

```
src/
  domain/            職缺、座標、搜尋範圍的規則
  application/       介面與搜尋偏好
  infrastructure/
    google-maps/     地圖、標記聚合、地址搜尋
    mock-api/        MSW handlers、初始職缺、localStorage 儲存
  presentation/
    jobs/            清單、詳情、新增與編輯表單
    map/             地圖面板與地圖上的按鈕
    search/          搜尋中心、搜尋範圍
    address/         地址搜尋框
    layout/          清單面板（手機版為底部面板）
    test-panel/      測試面板
    errors/ shared/  錯誤畫面、共用的對話框
  test/              測試輔助（假實作、測試用的 App 組裝）
  main.tsx           組裝點
vite/                打包設定用的程式（內容安全政策）
docs/adr/            架構決策紀錄
```

### 安全

- 打包時會加上內容安全政策（CSP），限制網頁能載入與連線的來源（`vite/content-security-policy.ts`）。Google 若改從別的主機提供地圖指令碼，地圖會載不出來，要在這個檔案補上主機。
- 提交前以 Gitleaks 與 TruffleHog 掃描暫存的變更，發現疑似機密即中止提交（`.husky/pre-commit`）。
