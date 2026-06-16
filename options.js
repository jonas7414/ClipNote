const formEl = document.querySelector("#settings-form");
const aiSuggestionsEnabledEl = document.querySelector("#ai-suggestions-enabled");
const aiSystemPromptEl = document.querySelector("#ai-system-prompt");
const aiUserPromptTemplateEl = document.querySelector("#ai-user-prompt-template");
const resetAiPromptButton = document.querySelector("#reset-ai-prompt");
const tokenEl = document.querySelector("#token");
const targetTypeEl = document.querySelector("#target-type");
const parentPageIdEl = document.querySelector("#parent-page-id");
const dataSourceIdEl = document.querySelector("#data-source-id");
const databaseIdEl = document.querySelector("#database-id");
const tagRoutesEl = document.querySelector("#tag-routes");
const addTagRouteButton = document.querySelector("#add-tag-route");
const toggleTokenButton = document.querySelector("#toggle-token");
const testNotionButton = document.querySelector("#test-notion");
const messageEl = document.querySelector("#message");

let availableTags = [];
let tagRoutes = [];

function setMessage(message) {
  messageEl.textContent = message || "";
}

function setSavingState(isSaving) {
  formEl.querySelector("button[type='submit']").disabled = isSaving;
  aiSuggestionsEnabledEl.disabled = isSaving;
  aiSystemPromptEl.disabled = isSaving;
  aiUserPromptTemplateEl.disabled = isSaving;
  resetAiPromptButton.disabled = isSaving;
  toggleTokenButton.disabled = isSaving;
  testNotionButton.disabled = isSaving;
  tokenEl.disabled = isSaving;
  targetTypeEl.disabled = isSaving;
  parentPageIdEl.disabled = isSaving;
  dataSourceIdEl.disabled = isSaving;
  databaseIdEl.disabled = isSaving;
  addTagRouteButton.disabled = isSaving;
  for (const field of tagRoutesEl.querySelectorAll("input, select, button")) {
    field.disabled = isSaving;
  }
}

function isValidNotionId(value) {
  return Boolean(ClipNoteStore.extractNotionId(value));
}

function hasInvalidHeaderCharacters(value) {
  return /[^\x20-\x7E\s]/.test(String(value || ""));
}

function updateTargetFields() {
  parentPageIdEl.closest("label").hidden = targetTypeEl.value !== "page";
  dataSourceIdEl.closest("label").hidden = targetTypeEl.value !== "data_source";
  databaseIdEl.closest("label").hidden = targetTypeEl.value !== "database";
}

function resetAiPromptFields() {
  aiSystemPromptEl.value = ClipNoteStore.DEFAULT_AI_SYSTEM_PROMPT;
  aiUserPromptTemplateEl.value = ClipNoteStore.DEFAULT_AI_USER_PROMPT_TEMPLATE;
}

function createTargetOptions(selectedValue) {
  const options = [
    ["page", "父頁子頁"],
    ["database", "Database 表格"],
    ["data_source", "Data source 表格"]
  ];
  return options.map(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === selectedValue;
    return option;
  });
}

function getRouteTargetId(route) {
  if (route.targetType === "data_source") {
    return route.dataSourceId || "";
  }
  if (route.targetType === "database") {
    return route.databaseId || "";
  }
  return route.parentPageId || "";
}

function setRouteTargetId(route, value) {
  route.parentPageId = route.targetType === "page" ? value : "";
  route.dataSourceId = route.targetType === "data_source" ? value : "";
  route.databaseId = route.targetType === "database" ? value : "";
}

function renderTagRoutes() {
  tagRoutesEl.innerHTML = "";

  for (const [index, route] of tagRoutes.entries()) {
    const row = document.createElement("div");
    row.className = "route-row";

    const tagLabel = document.createElement("label");
    const tagText = document.createElement("span");
    tagText.textContent = "Tag";
    const tagInput = document.createElement("input");
    tagInput.type = "text";
    tagInput.setAttribute("list", "clipnote-tags");
    tagInput.value = route.tag || "";
    tagInput.placeholder = "例如：AI";
    tagInput.addEventListener("input", () => {
      tagRoutes[index].tag = tagInput.value;
    });
    tagLabel.append(tagText, tagInput);

    const targetTypeLabel = document.createElement("label");
    const targetTypeText = document.createElement("span");
    targetTypeText.textContent = "目標";
    const targetTypeSelect = document.createElement("select");
    targetTypeSelect.append(...createTargetOptions(route.targetType || "page"));
    targetTypeSelect.addEventListener("change", () => {
      const currentTargetId = getRouteTargetId(tagRoutes[index]);
      tagRoutes[index].targetType = targetTypeSelect.value;
      setRouteTargetId(tagRoutes[index], currentTargetId);
      renderTagRoutes();
    });
    targetTypeLabel.append(targetTypeText, targetTypeSelect);

    const targetIdLabel = document.createElement("label");
    const targetIdText = document.createElement("span");
    targetIdText.textContent = "Notion 網址或 ID";
    const targetIdInput = document.createElement("input");
    targetIdInput.type = "text";
    targetIdInput.value = getRouteTargetId(route);
    targetIdInput.placeholder = "貼上 Notion 網址或 ID";
    targetIdInput.addEventListener("input", () => {
      setRouteTargetId(tagRoutes[index], targetIdInput.value);
    });
    targetIdLabel.append(targetIdText, targetIdInput);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "route-remove";
    removeButton.textContent = "刪除";
    removeButton.addEventListener("click", () => {
      tagRoutes.splice(index, 1);
      renderTagRoutes();
    });

    row.append(tagLabel, targetTypeLabel, targetIdLabel, removeButton);
    tagRoutesEl.append(row);
  }

  let dataList = document.querySelector("#clipnote-tags");
  if (!dataList) {
    dataList = document.createElement("datalist");
    dataList.id = "clipnote-tags";
    document.body.append(dataList);
  }
  dataList.innerHTML = "";
  for (const tag of availableTags) {
    const option = document.createElement("option");
    option.value = tag;
    dataList.append(option);
  }
}

async function loadSettings() {
  try {
    const [appSettings, notionSettings, storedTags] = await Promise.all([
      ClipNoteStore.getAppSettings(),
      ClipNoteStore.getNotionSettings(),
      ClipNoteStore.getTags()
    ]);
    availableTags = storedTags;
    tagRoutes = notionSettings.tagRoutes.map((route) => ({ ...route }));
    aiSuggestionsEnabledEl.checked = appSettings.aiSuggestionsEnabled;
    aiSystemPromptEl.value = appSettings.aiSystemPrompt || ClipNoteStore.DEFAULT_AI_SYSTEM_PROMPT;
    aiUserPromptTemplateEl.value = appSettings.aiUserPromptTemplate || ClipNoteStore.DEFAULT_AI_USER_PROMPT_TEMPLATE;
    tokenEl.value = notionSettings.token;
    targetTypeEl.value = notionSettings.targetType;
    parentPageIdEl.value = notionSettings.parentPageId;
    dataSourceIdEl.value = notionSettings.dataSourceId;
    databaseIdEl.value = notionSettings.databaseId;
    updateTargetFields();
    renderTagRoutes();
  } catch {
    setMessage("讀取設定失敗。");
  }
}

function validateSettings({ requireNotionToken = false } = {}) {
  const hasNotionSettings = Boolean(
    tokenEl.value.trim()
    || parentPageIdEl.value.trim()
    || dataSourceIdEl.value.trim()
    || databaseIdEl.value.trim()
    || tagRoutes.some((route) => (
      route.tag?.trim()
      || getRouteTargetId(route).trim()
    ))
  );

  if (requireNotionToken && !tokenEl.value.trim()) {
    setMessage("請填寫 Notion integration token。");
    return false;
  }

  if (tokenEl.value.trim() && hasInvalidHeaderCharacters(tokenEl.value)) {
    setMessage("Notion token 只能包含英數與一般符號，請移除中文、全形符號或註解。");
    return false;
  }

  if (!requireNotionToken && !hasNotionSettings) {
    return true;
  }

  if (targetTypeEl.value === "page" && (requireNotionToken || parentPageIdEl.value.trim()) && !isValidNotionId(parentPageIdEl.value)) {
    setMessage("請填寫有效的 Notion parent page id。");
    return false;
  }

  if (targetTypeEl.value === "data_source" && (requireNotionToken || dataSourceIdEl.value.trim()) && !isValidNotionId(dataSourceIdEl.value)) {
    setMessage("請填寫有效的 Notion data source id。");
    return false;
  }

  if (targetTypeEl.value === "database" && (requireNotionToken || databaseIdEl.value.trim()) && !isValidNotionId(databaseIdEl.value)) {
    setMessage("請填寫有效的 Notion database id。");
    return false;
  }

  for (const route of tagRoutes) {
    const hasTag = Boolean(route.tag?.trim());
    const hasTarget = Boolean(getRouteTargetId(route).trim());
    if (!hasTag && !hasTarget) {
      continue;
    }
    if (!hasTag) {
      setMessage("Tag 分流規則缺少 tag。");
      return false;
    }
    if (!hasTarget || !isValidNotionId(getRouteTargetId(route))) {
      setMessage(`Tag「${route.tag.trim()}」的 Notion 目標無效。`);
      return false;
    }
  }

  return true;
}

function getTagRoutesFromForm() {
  return tagRoutes
    .map((route) => ({
      tag: route.tag,
      targetType: route.targetType,
      parentPageId: route.parentPageId,
      dataSourceId: route.dataSourceId,
      databaseId: route.databaseId
    }));
}

function getSettingsFromForm() {
  return {
    token: tokenEl.value,
    targetType: targetTypeEl.value,
    parentPageId: parentPageIdEl.value,
    dataSourceId: dataSourceIdEl.value,
    databaseId: databaseIdEl.value,
    tagRoutes: getTagRoutesFromForm()
  };
}

function sendRuntimeMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (!response?.ok) {
        reject(new Error(response?.error || "操作失敗。"));
        return;
      }
      resolve(response.result);
    });
  });
}

async function saveSettingsToStore() {
  await Promise.all([
    ClipNoteStore.setAppSettings({
      aiSuggestionsEnabled: aiSuggestionsEnabledEl.checked,
      aiSystemPrompt: aiSystemPromptEl.value,
      aiUserPromptTemplate: aiUserPromptTemplateEl.value
    }),
    ClipNoteStore.setNotionSettings(getSettingsFromForm())
  ]);
}

async function saveSettings(event) {
  event.preventDefault();

  if (!validateSettings()) {
    return;
  }

  setSavingState(true);
  try {
    await saveSettingsToStore();
    setMessage("已儲存 Notion 設定。");
  } catch {
    setMessage("儲存設定失敗。");
  } finally {
    setSavingState(false);
  }
}

async function testNotionConnection() {
  if (!validateSettings({ requireNotionToken: true })) {
    return;
  }

  setSavingState(true);
  setMessage("測試 Notion 設定中...");
  try {
    await saveSettingsToStore();
    const result = await sendRuntimeMessage({ type: "TEST_NOTION_CONNECTION" });
    setMessage(result.message || "Notion 設定可用。");
  } catch (error) {
    setMessage(error?.message || "Notion 測試失敗。");
  } finally {
    setSavingState(false);
  }
}

function toggleTokenVisibility() {
  const isHidden = tokenEl.type === "password";
  tokenEl.type = isHidden ? "text" : "password";
  toggleTokenButton.textContent = isHidden ? "隱藏" : "顯示";
}

formEl.addEventListener("submit", saveSettings);
targetTypeEl.addEventListener("change", updateTargetFields);
resetAiPromptButton.addEventListener("click", () => {
  resetAiPromptFields();
  setMessage("已重設 AI prompt，按下儲存後生效。");
});
addTagRouteButton.addEventListener("click", () => {
  tagRoutes.push({
    tag: "",
    targetType: "page",
    parentPageId: "",
    dataSourceId: "",
    databaseId: ""
  });
  renderTagRoutes();
});
toggleTokenButton.addEventListener("click", toggleTokenVisibility);
testNotionButton.addEventListener("click", testNotionConnection);

loadSettings();
