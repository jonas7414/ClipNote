# ClipNote

ClipNote 是一個 Chrome Extension MVP。使用者可在任意網頁選取文字，透過右鍵選單儲存成筆記，並在儲存當下選擇多個標籤或略過為「未分類」。

## 功能

- 右鍵儲存選取文字
- 儲存來源網址、網頁標題、建立時間
- 儲存時選擇多標籤或新增標籤
- 略過標籤時自動標記為「未分類」
- Popup 顯示最近 20 筆筆記
- 搜尋摘錄、標題、網址與標籤
- 長筆記前 200 字預覽，可展開全文
- 刪除筆記
- 開啟原始來源網址
- 匯出全部筆記為 Markdown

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

## 主要檔案

- `manifest.json`: Chrome Extension 設定
- `background.js`: 右鍵選單與儲存流程入口
- `storage.js`: 本地資料存取與共用工具
- `tag-dialog.html`: 儲存時的標籤選擇小視窗
- `popup.html`: 筆記列表、搜尋、刪除、匯出介面
- `ClipNote_MVP_Spec.md`: MVP 規格書
