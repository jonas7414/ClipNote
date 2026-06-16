(function () {
  const DEFAULT_LANGUAGE = "zh-Hant";

  const translations = {
    "zh-Hant": {
      "app.name": "ClipNote",
      "common.cancel": "取消",
      "common.save": "儲存",
      "common.skip": "略過",
      "common.delete": "刪除",
      "common.settings": "設定",
      "common.notion": "Notion",
      "common.source": "來源",
      "common.sync": "同步",
      "common.syncing": "同步中",
      "common.expand": "展開",
      "common.collapse": "收合",
      "common.untitled": "未命名網頁",
      "common.defaultTag": "未分類",
      "common.operationFailed": "操作失敗。",

      "popup.title": "筆記",
      "popup.searchLabel": "搜尋",
      "popup.searchPlaceholder": "搜尋摘錄、標題、網址或標籤",
      "popup.summaryRecent": "最近 {{shown}} 筆，共 {{total}} 筆",
      "popup.summarySearch": "搜尋結果 {{total}} 筆",
      "popup.empty": "目前沒有筆記。",
      "popup.selectedCount": "已選取 {{count}} 筆",
      "popup.selectVisible": "全選目前",
      "popup.clearSelection": "清除",
      "popup.deleteSelected": "刪除選取",
      "popup.notionSettings": "Notion 設定",
      "popup.syncAllNotion": "同步全部到 Notion",
      "popup.exportMarkdown": "匯出 Markdown",
      "popup.readFailed": "讀取筆記失敗，請稍後再試。",
      "popup.noSource": "這筆筆記沒有可開啟的來源網址。",
      "popup.openSourceFailed": "無法開啟來源網址。",
      "popup.openSettingsFailed": "無法開啟 Notion 設定頁。",
      "popup.syncingNotion": "同步 Notion 中...",
      "popup.noteAlreadySynced": "這筆筆記已同步過。",
      "popup.noteSyncing": "這筆筆記正在同步中。",
      "popup.syncedOne": "已同步 1 筆到 Notion。",
      "popup.notionSyncFailed": "Notion 同步失敗。",
      "popup.batchSyncing": "Notion 批次同步正在進行中。",
      "popup.batchPartial": "已同步 {{synced}} 筆，失敗 {{failed}} 筆，略過 {{skipped}} 筆。{{failureText}}",
      "popup.firstFailure": "第一筆失敗：{{title}} - {{error}}",
      "popup.someSyncFailed": "有筆記同步失敗。",
      "popup.batchSynced": "已同步 {{synced}} 筆到 Notion，略過 {{skipped}} 筆。",
      "popup.confirmDeleteSelected": "確定要刪除選取的 {{count}} 筆筆記？",
      "popup.deletingSelected": "刪除選取筆記中...",
      "popup.deletedSelected": "已刪除 {{count}} 筆筆記。",
      "popup.batchDeleteFailed": "批次刪除失敗，請稍後再試。",
      "popup.selectNote": "選取 {{title}}",
      "popup.selectNoteTitle": "選取筆記",
      "popup.confirmDeleteOne": "確定要刪除這筆筆記？",
      "popup.deleteFailed": "刪除失敗，請稍後再試。",
      "popup.exportFailed": "匯出失敗，請稍後再試。",

      "options.title": "ClipNote 設定",
      "options.aiSection": "AI 推薦",
      "options.enableAi": "啟用 Chrome Built-in AI 標籤推薦",
      "options.aiNote": "關閉時不會啟動 Chrome AI 模型，也不會下載模型；標籤視窗不顯示推薦區塊。",
      "options.aiPrompt": "AI Prompt",
      "options.resetPrompt": "重設 Prompt",
      "options.systemPrompt": "AI 系統 Prompt",
      "options.userPrompt": "AI 請求 Prompt 模板",
      "options.promptNote": "模板可使用 {{existingTags}}、{{title}}、{{text}}。輸出仍需符合 {\"existing\":[\"tag\"],\"new\":[\"tag\"]}。",
      "options.languageSection": "語言",
      "options.languageLabel": "介面語言",
      "options.languageNote": "語言設定會套用到 popup、Options、標籤視窗與右鍵選單。",
      "options.langZh": "繁體中文",
      "options.langEn": "English",
      "options.shortcutsSection": "快捷鍵",
      "options.openShortcuts": "開啟快捷鍵設定",
      "options.shortcutsNote": "Chrome 不允許擴充功能直接改寫快捷鍵；請在 Chrome 的快捷鍵設定頁手動調整。",
      "options.currentShortcuts": "目前建議快捷鍵",
      "options.openClipNote": "開啟 ClipNote",
      "options.saveSelection": "儲存目前選取文字",
      "options.macOpenShortcut": "macOS 預設為 Control Shift C",
      "options.macSaveShortcut": "macOS 預設為 Control Shift S",
      "options.notionSection": "Notion 同步",
      "options.tokenLabel": "Internal Integration Token",
      "options.tokenNote": "Token 會儲存在本機 Chrome storage，請使用只授權目標頁面或表格的 Notion integration。",
      "options.targetType": "同步目標",
      "options.targetPage": "父頁子頁",
      "options.targetDatabase": "Database 表格",
      "options.targetDataSource": "Data source 表格",
      "options.parentPageId": "Parent Page ID",
      "options.parentPagePlaceholder": "Notion 頁面網址或 ID",
      "options.dataSourceId": "Data Source ID",
      "options.dataSourcePlaceholder": "Notion data source 網址或 ID",
      "options.databaseId": "Database ID",
      "options.databasePlaceholder": "Notion database 網址或 ID",
      "options.tagRouting": "依 Tag 分流",
      "options.addRoute": "新增規則",
      "options.routeNote": "符合規則的筆記會同步到指定目標；沒有符合 tag 時使用上方預設同步目標。",
      "options.show": "顯示",
      "options.hide": "隱藏",
      "options.testNotion": "測試連線",
      "options.saveSettings": "儲存",
      "options.readFailed": "讀取設定失敗。",
      "options.routeTag": "Tag",
      "options.routeTagPlaceholder": "例如：AI",
      "options.routeTarget": "目標",
      "options.routeTargetId": "Notion 網址或 ID",
      "options.routeTargetPlaceholder": "貼上 Notion 網址或 ID",
      "options.notionTokenRequired": "請填寫 Notion integration token。",
      "options.invalidToken": "Notion token 只能包含英數與一般符號，請移除中文、全形符號或註解。",
      "options.invalidParentPage": "請填寫有效的 Notion parent page id。",
      "options.invalidDataSource": "請填寫有效的 Notion data source id。",
      "options.invalidDatabase": "請填寫有效的 Notion database id。",
      "options.routeMissingTag": "Tag 分流規則缺少 tag。",
      "options.routeInvalidTarget": "Tag「{{tag}}」的 Notion 目標無效。",
      "options.saved": "已儲存設定。",
      "options.saveFailed": "儲存設定失敗。",
      "options.testingNotion": "測試 Notion 設定中...",
      "options.notionAvailable": "Notion 設定可用。",
      "options.notionTestFailed": "Notion 測試失敗。",
      "options.promptReset": "已重設 AI prompt，按下儲存後生效。",
      "options.openShortcutsFailed": "無法開啟 Chrome 快捷鍵設定頁。",

      "tag.title": "選擇標籤",
      "tag.preview": "摘錄",
      "tag.existing": "既有標籤",
      "tag.suggestions": "推薦標籤",
      "tag.aiSuggest": "AI 推薦",
      "tag.suitableExisting": "適合的既有標籤",
      "tag.newSuggestions": "新增推薦標籤",
      "tag.newTag": "新增標籤",
      "tag.newTagPlaceholder": "例如：技術、研究、工作",
      "tag.add": "新增",
      "tag.noTags": "尚無標籤",
      "tag.noSuggestions": "尚無推薦",
      "tag.aiOff": "AI 推薦已關閉，可到設定頁開啟。",
      "tag.analyzing": "分析中...",
      "tag.aiUnsupported": "此 Chrome 版本不支援內建 AI。",
      "tag.deviceUnsupported": "此裝置目前無法使用內建 AI。",
      "tag.clickAiToAnalyze": "請點擊「AI 推薦」開始分析。",
      "tag.applySuggestionHint": "點擊推薦標籤即可套用。",
      "tag.noUsableSuggestions": "沒有產生可用推薦。",
      "tag.aiNotReady": "Chrome AI 輔助模型尚未就緒，請稍後再按一次 AI 推薦。",
      "tag.modelLanguageUnsupported": "目前模型不支援這段內容的語言。",
      "tag.aiFailed": "AI 推薦失敗，仍可手動新增標籤。",
      "tag.appliedSuggestion": "已套用推薦標籤。",
      "tag.applySuggestionFailed": "套用推薦標籤失敗。",
      "tag.enterTagName": "請輸入標籤名稱。",
      "tag.selectedExisting": "已選取既有標籤。",
      "tag.addedTag": "已新增標籤。",
      "tag.addTagFailed": "新增標籤失敗，請稍後再試。",
      "tag.noDraft": "沒有可儲存的摘錄。",
      "tag.saveFailed": "儲存失敗，請稍後再試。",
      "tag.readFailed": "讀取摘錄失敗。",
      "tag.noPendingDraft": "目前沒有待儲存的摘錄。",
      "tag.cancelFailed": "取消失敗，請稍後再試。",

      "background.contextMenuSave": "儲存到 ClipNote",
      "background.noActiveTab": "找不到目前分頁。",
      "background.untitledPage": "未命名網頁",
      "background.operationFailed": "操作失敗。",
      "background.notionTokenRequired": "請先到設定頁填寫 Notion token。",
      "background.invalidToken": "Notion token 含有不支援的字元，請重新貼上純 token，不要包含中文、全形符號或註解。",
      "background.dataSourceRequired": "請先到設定頁填寫 Notion data source id。",
      "background.databaseRequired": "請先到設定頁填寫 Notion database id。",
      "background.parentPageRequired": "請先到設定頁填寫 Notion parent page id。",
      "background.notionApiFailed": "{{code}}{{message}}",
      "background.notionApiStatusFailed": "Notion API 失敗 ({{status}})",
      "background.databaseDataSourceMissing": "找不到這個 database 的 data source，請確認 integration 有權限。",
      "background.unnamedDataSource": "未命名 data source",
      "background.propertyMissing": "Notion 表格缺少欄位「{{name}}」。",
      "background.propertyWrongType": "Notion 欄位「{{name}}」型別需為 {{type}}，目前是 {{actual}}。",
      "background.parentPageAccessible": "父頁可存取。",
      "background.dataSourceAccessible": "{{target}} 可存取，欄位 schema 正確。",
      "background.noteNotFound": "找不到這筆筆記。",
      "background.noteInProgress": "這筆筆記正在同步中。",
      "background.syncFailed": "同步失敗。"
    },
    en: {
      "app.name": "ClipNote",
      "common.cancel": "Cancel",
      "common.save": "Save",
      "common.skip": "Skip",
      "common.delete": "Delete",
      "common.settings": "Settings",
      "common.notion": "Notion",
      "common.source": "Source",
      "common.sync": "Sync",
      "common.syncing": "Syncing",
      "common.expand": "Expand",
      "common.collapse": "Collapse",
      "common.untitled": "Untitled page",
      "common.defaultTag": "Uncategorized",
      "common.operationFailed": "Operation failed.",

      "popup.title": "Notes",
      "popup.searchLabel": "Search",
      "popup.searchPlaceholder": "Search clips, titles, URLs, or tags",
      "popup.summaryRecent": "Recent {{shown}} of {{total}}",
      "popup.summarySearch": "{{total}} search results",
      "popup.empty": "No notes yet.",
      "popup.selectedCount": "{{count}} selected",
      "popup.selectVisible": "Select visible",
      "popup.clearSelection": "Clear",
      "popup.deleteSelected": "Delete selected",
      "popup.notionSettings": "Notion settings",
      "popup.syncAllNotion": "Sync all to Notion",
      "popup.exportMarkdown": "Export Markdown",
      "popup.readFailed": "Failed to read notes. Please try again later.",
      "popup.noSource": "This note has no source URL.",
      "popup.openSourceFailed": "Could not open the source URL.",
      "popup.openSettingsFailed": "Could not open Notion settings.",
      "popup.syncingNotion": "Syncing Notion...",
      "popup.noteAlreadySynced": "This note has already been synced.",
      "popup.noteSyncing": "This note is syncing.",
      "popup.syncedOne": "Synced 1 note to Notion.",
      "popup.notionSyncFailed": "Notion sync failed.",
      "popup.batchSyncing": "Batch Notion sync is already running.",
      "popup.batchPartial": "Synced {{synced}}, failed {{failed}}, skipped {{skipped}}. {{failureText}}",
      "popup.firstFailure": "First failure: {{title}} - {{error}}",
      "popup.someSyncFailed": "Some notes failed to sync.",
      "popup.batchSynced": "Synced {{synced}} notes to Notion, skipped {{skipped}}.",
      "popup.confirmDeleteSelected": "Delete {{count}} selected notes?",
      "popup.deletingSelected": "Deleting selected notes...",
      "popup.deletedSelected": "Deleted {{count}} notes.",
      "popup.batchDeleteFailed": "Batch delete failed. Please try again later.",
      "popup.selectNote": "Select {{title}}",
      "popup.selectNoteTitle": "Select note",
      "popup.confirmDeleteOne": "Delete this note?",
      "popup.deleteFailed": "Delete failed. Please try again later.",
      "popup.exportFailed": "Export failed. Please try again later.",

      "options.title": "ClipNote Settings",
      "options.aiSection": "AI Suggestions",
      "options.enableAi": "Enable Chrome Built-in AI tag suggestions",
      "options.aiNote": "When off, ClipNote will not start or download the Chrome AI model, and the tag dialog will hide suggestions.",
      "options.aiPrompt": "AI Prompt",
      "options.resetPrompt": "Reset Prompt",
      "options.systemPrompt": "AI System Prompt",
      "options.userPrompt": "AI Request Prompt Template",
      "options.promptNote": "Template variables: {{existingTags}}, {{title}}, {{text}}. Output must still match {\"existing\":[\"tag\"],\"new\":[\"tag\"]}.",
      "options.languageSection": "Language",
      "options.languageLabel": "Interface language",
      "options.languageNote": "Language applies to the popup, Options, tag dialog, and context menu.",
      "options.langZh": "Traditional Chinese",
      "options.langEn": "English",
      "options.shortcutsSection": "Shortcuts",
      "options.openShortcuts": "Open shortcut settings",
      "options.shortcutsNote": "Chrome does not let extensions change shortcuts directly. Adjust them manually in Chrome shortcut settings.",
      "options.currentShortcuts": "Current suggested shortcuts",
      "options.openClipNote": "Open ClipNote",
      "options.saveSelection": "Save selected text",
      "options.macOpenShortcut": "macOS default: Control Shift C",
      "options.macSaveShortcut": "macOS default: Control Shift S",
      "options.notionSection": "Notion Sync",
      "options.tokenLabel": "Internal Integration Token",
      "options.tokenNote": "The token is stored in local Chrome storage. Use a Notion integration limited to the target page or database.",
      "options.targetType": "Sync target",
      "options.targetPage": "Child pages under parent page",
      "options.targetDatabase": "Database",
      "options.targetDataSource": "Data source",
      "options.parentPageId": "Parent Page ID",
      "options.parentPagePlaceholder": "Notion page URL or ID",
      "options.dataSourceId": "Data Source ID",
      "options.dataSourcePlaceholder": "Notion data source URL or ID",
      "options.databaseId": "Database ID",
      "options.databasePlaceholder": "Notion database URL or ID",
      "options.tagRouting": "Tag Routing",
      "options.addRoute": "Add rule",
      "options.routeNote": "Matching notes sync to the configured target. Notes without a matching tag use the default target above.",
      "options.show": "Show",
      "options.hide": "Hide",
      "options.testNotion": "Test connection",
      "options.saveSettings": "Save",
      "options.readFailed": "Failed to read settings.",
      "options.routeTag": "Tag",
      "options.routeTagPlaceholder": "Example: AI",
      "options.routeTarget": "Target",
      "options.routeTargetId": "Notion URL or ID",
      "options.routeTargetPlaceholder": "Paste a Notion URL or ID",
      "options.notionTokenRequired": "Enter a Notion integration token.",
      "options.invalidToken": "Notion token can only contain letters, numbers, and standard symbols. Remove non-ASCII text or notes.",
      "options.invalidParentPage": "Enter a valid Notion parent page id.",
      "options.invalidDataSource": "Enter a valid Notion data source id.",
      "options.invalidDatabase": "Enter a valid Notion database id.",
      "options.routeMissingTag": "A tag routing rule is missing its tag.",
      "options.routeInvalidTarget": "The Notion target for tag \"{{tag}}\" is invalid.",
      "options.saved": "Settings saved.",
      "options.saveFailed": "Failed to save settings.",
      "options.testingNotion": "Testing Notion settings...",
      "options.notionAvailable": "Notion settings are valid.",
      "options.notionTestFailed": "Notion test failed.",
      "options.promptReset": "AI prompt reset. Save to apply.",
      "options.openShortcutsFailed": "Could not open Chrome shortcut settings.",

      "tag.title": "Choose Tags",
      "tag.preview": "Clip",
      "tag.existing": "Existing Tags",
      "tag.suggestions": "Suggested Tags",
      "tag.aiSuggest": "AI Suggest",
      "tag.suitableExisting": "Suitable existing tags",
      "tag.newSuggestions": "New tag suggestions",
      "tag.newTag": "New tag",
      "tag.newTagPlaceholder": "Example: tech, research, work",
      "tag.add": "Add",
      "tag.noTags": "No tags",
      "tag.noSuggestions": "No suggestions",
      "tag.aiOff": "AI suggestions are off. Enable them in Options.",
      "tag.analyzing": "Analyzing...",
      "tag.aiUnsupported": "This Chrome version does not support built-in AI.",
      "tag.deviceUnsupported": "Built-in AI is unavailable on this device.",
      "tag.clickAiToAnalyze": "Click \"AI Suggest\" to start analysis.",
      "tag.applySuggestionHint": "Click a suggested tag to apply it.",
      "tag.noUsableSuggestions": "No usable suggestions were generated.",
      "tag.aiNotReady": "Chrome AI is not ready yet. Try AI Suggest again later.",
      "tag.modelLanguageUnsupported": "The model does not support this content language.",
      "tag.aiFailed": "AI suggestions failed. You can still add tags manually.",
      "tag.appliedSuggestion": "Suggested tag applied.",
      "tag.applySuggestionFailed": "Failed to apply suggested tag.",
      "tag.enterTagName": "Enter a tag name.",
      "tag.selectedExisting": "Existing tag selected.",
      "tag.addedTag": "Tag added.",
      "tag.addTagFailed": "Failed to add tag. Please try again later.",
      "tag.noDraft": "No clip to save.",
      "tag.saveFailed": "Save failed. Please try again later.",
      "tag.readFailed": "Failed to read the clip.",
      "tag.noPendingDraft": "There is no pending clip to save.",
      "tag.cancelFailed": "Cancel failed. Please try again later.",

      "background.contextMenuSave": "Save to ClipNote",
      "background.noActiveTab": "Could not find the active tab.",
      "background.untitledPage": "Untitled page",
      "background.operationFailed": "Operation failed.",
      "background.notionTokenRequired": "Enter a Notion token in Options first.",
      "background.invalidToken": "Notion token contains unsupported characters. Paste the plain token only, without non-ASCII text or notes.",
      "background.dataSourceRequired": "Enter a Notion data source id in Options first.",
      "background.databaseRequired": "Enter a Notion database id in Options first.",
      "background.parentPageRequired": "Enter a Notion parent page id in Options first.",
      "background.notionApiFailed": "{{code}}{{message}}",
      "background.notionApiStatusFailed": "Notion API failed ({{status}})",
      "background.databaseDataSourceMissing": "Could not find a data source for this database. Check that the integration has access.",
      "background.unnamedDataSource": "Untitled data source",
      "background.propertyMissing": "Notion database is missing the \"{{name}}\" property.",
      "background.propertyWrongType": "Notion property \"{{name}}\" must be {{type}}, currently {{actual}}.",
      "background.parentPageAccessible": "Parent page is accessible.",
      "background.dataSourceAccessible": "{{target}} is accessible and the schema is valid.",
      "background.noteNotFound": "Could not find this note.",
      "background.noteInProgress": "This note is already syncing.",
      "background.syncFailed": "Sync failed."
    }
  };

  function normalizeLanguage(language) {
    return Object.prototype.hasOwnProperty.call(translations, language) ? language : DEFAULT_LANGUAGE;
  }

  function format(template, params = {}) {
    return String(template || "").replace(/\{\{(\w+)\}\}/g, (_, key) => (
      Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : `{{${key}}}`
    ));
  }

  function t(key, params = {}, language = currentLanguage) {
    const lang = normalizeLanguage(language);
    const fallback = translations[DEFAULT_LANGUAGE][key] || key;
    return format(translations[lang][key] || fallback, params);
  }

  let currentLanguage = DEFAULT_LANGUAGE;

  async function getStoredLanguage() {
    try {
      if (globalThis.ClipNoteStore?.getAppSettings) {
        const settings = await ClipNoteStore.getAppSettings();
        return normalizeLanguage(settings.language);
      }
    } catch {
      // Fall back to the default language if storage is unavailable.
    }
    return DEFAULT_LANGUAGE;
  }

  async function init() {
    currentLanguage = await getStoredLanguage();
    applyDocument();
    return currentLanguage;
  }

  function setLanguage(language) {
    currentLanguage = normalizeLanguage(language);
    applyDocument();
    return currentLanguage;
  }

  function applyDocument(root = globalThis.document) {
    if (!root?.querySelectorAll) {
      return;
    }

    root.documentElement.lang = currentLanguage === "en" ? "en" : "zh-Hant";
    for (const element of root.querySelectorAll("[data-i18n]")) {
      element.textContent = t(element.dataset.i18n);
    }
    for (const element of root.querySelectorAll("[data-i18n-placeholder]")) {
      element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
    }
    for (const element of root.querySelectorAll("[data-i18n-title]")) {
      element.setAttribute("title", t(element.dataset.i18nTitle));
    }
    for (const element of root.querySelectorAll("[data-i18n-aria-label]")) {
      element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
    }
    for (const element of root.querySelectorAll("[data-i18n-value]")) {
      element.setAttribute("value", t(element.dataset.i18nValue));
    }
    if (root.title) {
      const titleElement = root.querySelector("title[data-i18n]");
      if (titleElement) {
        root.title = t(titleElement.dataset.i18n);
      }
    }
  }

  globalThis.ClipNoteI18n = {
    DEFAULT_LANGUAGE,
    translations,
    applyDocument,
    get language() {
      return currentLanguage;
    },
    init,
    normalizeLanguage,
    setLanguage,
    t
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = globalThis.ClipNoteI18n;
  }
})();
