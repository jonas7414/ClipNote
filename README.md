# ClipNote

ClipNote 是一個 Chrome Extension MVP。使用者可在任意網頁選取文字，透過右鍵選單儲存成筆記，並在儲存當下選擇多個標籤或略過為「未分類」。

## 功能

- 右鍵儲存選取文字
- 儲存來源網址、網頁標題、建立時間
- 儲存時選擇多標籤或新增標籤
- 略過標籤時自動標記為「未分類」
- 支援 Chrome Built-in AI 可用時推薦標籤
- Popup 顯示最近 20 筆筆記
- 搜尋摘錄、標題、網址與標籤
- 長筆記前 200 字預覽，可展開全文
- 刪除筆記
- 開啟原始來源網址
- 匯出全部筆記為 Markdown
- 同步筆記到 Notion 指定頁面底下

## 安裝測試

1. 開啟 Chrome。
2. 前往 `chrome://extensions/`。
3. 開啟「開發人員模式」。
4. 點擊「載入未封裝項目」。
5. 選擇此資料夾：`/home/jonas/chrome_plugin_example`。

## 使用方式

1. 在任意網頁選取文字。
2. 按右鍵，點擊「儲存到 ClipNote」。
3. 在小視窗選擇既有標籤、新增標籤，或點擊「略過」。
4. 點擊瀏覽器工具列上的 ClipNote 圖示，即可查看、搜尋、刪除或匯出筆記。

## Chrome Built-in AI 標籤推薦

儲存摘錄時，標籤視窗會在支援的 Chrome 環境中使用 Prompt API 產生 3 到 5 個推薦標籤。

- 模型已可用時會自動產生推薦。
- AI 會先檢查既有標籤是否適合，再另外推薦新的標籤。
- 綠色推薦代表適合的既有標籤；藍色推薦代表新增推薦標籤。
- 如果模型需要下載或準備，請點擊「AI 推薦」按鈕觸發。
- 不支援的 Chrome 版本、硬體或作業系統會顯示提示，仍可手動新增標籤。
- 可到 `chrome://on-device-internals` 查看本機模型狀態。

## Notion 設定

ClipNote 可同步到指定 Notion 父頁底下的子頁、Notion database，或 Notion data source 表格。

1. 到 Notion 建立 integration，取得 Internal Integration Token。
2. 確認 integration 具備 Insert Content 權限。
3. 在 Notion 開啟要放筆記的父頁面，將該頁分享給 integration。
4. 若使用父頁子頁模式，複製父頁面的 Page ID。
5. 若使用 Database 或 Data source 表格模式，建立或選擇一個 Notion database，並確認有以下欄位：
   - `Name`: title
   - `Tags`: multi_select
   - `Source`: url
   - `Created`: date
6. 在 `chrome://extensions/` 找到 ClipNote，點擊「詳細資料」再開啟「擴充功能選項」。
7. 選擇同步目標，填入 token 與對應 ID 後儲存。Database 模式填 Database ID；Data source 模式填 Data Source ID。
8. 回到 ClipNote popup，點擊 `N` 可同步尚未同步的全部筆記；單筆筆記也可點「同步」。

Notion ID 注意事項：

- Notion URL 裡 `?v=...` 後面的值是 view ID，不是 database ID。
- Database ID 通常是 URL 中 `?` 前面的 32 字元 ID。
- 例如 `https://app.notion.com/p/37d1177cde0380bbac2bf810d880c82a?v=37d1177cde0380f78a73000c6f4b7051`：
  - `37d1177cde0380bbac2bf810d880c82a` 是可用的 Database ID。
  - `37d1177cde0380f78a73000c6f4b7051` 是 view ID，不要填進 Database ID。
- 若 database 是嵌在一般頁面裡，請在 Notion 內開啟該 database 的完整頁面或複製 database 連結，再取 database ID。
- 設定頁可按「測試連線」確認 ID、權限與欄位型別是否正確。

實作對照 Notion 官方 API：

- 使用 `POST https://api.notion.com/v1/pages` 建立頁面。
- REST request 會帶 `Authorization: Bearer <token>`。
- REST request 會帶 `Notion-Version: 2025-09-03`。
- 父頁子頁模式使用 `parent.page_id`；Database 模式會先 `GET /v1/databases/{database_id}` 解析第一個 data source，再使用 `parent.data_source_id`；Data source 模式直接使用 `parent.data_source_id`。
- Data source 模式會把 `Tags` 寫入 Notion `multi_select` 欄位。
- 頁面內容使用 Notion block `children` 建立，不依賴 Markdown 匯入。
- 同步時會處理 `429`、`503`、`504`，依照 `Retry-After` 或 exponential backoff 等待後重試。

Notion tag 呈現：

- Notion 子頁標題會加上最多 3 個標籤前綴，例如 `[技術] [研究] Article Title`。
- Notion 內容最上方會放 `Tags: ...` 與 hashtag 列，例如 `#技術 #Chrome_Extension`，方便在 Notion 搜尋。
- Data source 模式會使用真正的 Notion `multi_select` tag 欄位，適合後續在 Notion 篩選與排序。

## 主要檔案

- `manifest.json`: Chrome Extension 設定
- `background.js`: 右鍵選單與儲存流程入口
- `storage.js`: 本地資料存取與共用工具
- `tag-dialog.html`: 儲存時的標籤選擇小視窗
- `popup.html`: 筆記列表、搜尋、刪除、匯出介面
- `options.html`: Notion token 與父頁面設定
- `ClipNote_MVP_Spec.md`: MVP 規格書
