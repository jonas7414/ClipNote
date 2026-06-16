const formEl = document.querySelector("#settings-form");
const aiSuggestionsEnabledEl = document.querySelector("#ai-suggestions-enabled");
const aiSystemPromptEl = document.querySelector("#ai-system-prompt");
const aiUserPromptTemplateEl = document.querySelector("#ai-user-prompt-template");
const resetAiPromptButton = document.querySelector("#reset-ai-prompt");
const openShortcutsButton = document.querySelector("#open-shortcuts");
const languageEl = document.querySelector("#language");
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

function t(key, params) {
  return ClipNoteI18n.t(key, params);
}

function setMessage(message) {
  messageEl.textContent = message || "";
}

function setSavingState(isSaving) {
  formEl.querySelector("button[type='submit']").disabled = isSaving;
  aiSuggestionsEnabledEl.disabled = isSaving;
  aiSystemPromptEl.disabled = isSaving;
  aiUserPromptTemplateEl.disabled = isSaving;
  resetAiPromptButton.disabled = isSaving;
  openShortcutsButton.disabled = isSaving;
  languageEl.disabled = isSaving;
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
    ["page", t("options.targetPage")],
    ["database", t("options.targetDatabase")],
    ["data_source", t("options.targetDataSource")]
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
    tagText.textContent = t("options.routeTag");
    const tagInput = document.createElement("input");
    tagInput.type = "text";
    tagInput.setAttribute("list", "clipnote-tags");
    tagInput.value = route.tag || "";
    tagInput.placeholder = t("options.routeTagPlaceholder");
    tagInput.addEventListener("input", () => {
      tagRoutes[index].tag = tagInput.value;
    });
    tagLabel.append(tagText, tagInput);

    const targetTypeLabel = document.createElement("label");
    const targetTypeText = document.createElement("span");
    targetTypeText.textContent = t("options.routeTarget");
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
    targetIdText.textContent = t("options.routeTargetId");
    const targetIdInput = document.createElement("input");
    targetIdInput.type = "text";
    targetIdInput.value = getRouteTargetId(route);
    targetIdInput.placeholder = t("options.routeTargetPlaceholder");
    targetIdInput.addEventListener("input", () => {
      setRouteTargetId(tagRoutes[index], targetIdInput.value);
    });
    targetIdLabel.append(targetIdText, targetIdInput);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "route-remove";
    removeButton.textContent = t("common.delete");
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
    languageEl.value = appSettings.language;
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
    setMessage(t("options.readFailed"));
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
    setMessage(t("options.notionTokenRequired"));
    return false;
  }

  if (tokenEl.value.trim() && hasInvalidHeaderCharacters(tokenEl.value)) {
    setMessage(t("options.invalidToken"));
    return false;
  }

  if (!requireNotionToken && !hasNotionSettings) {
    return true;
  }

  if (targetTypeEl.value === "page" && (requireNotionToken || parentPageIdEl.value.trim()) && !isValidNotionId(parentPageIdEl.value)) {
    setMessage(t("options.invalidParentPage"));
    return false;
  }

  if (targetTypeEl.value === "data_source" && (requireNotionToken || dataSourceIdEl.value.trim()) && !isValidNotionId(dataSourceIdEl.value)) {
    setMessage(t("options.invalidDataSource"));
    return false;
  }

  if (targetTypeEl.value === "database" && (requireNotionToken || databaseIdEl.value.trim()) && !isValidNotionId(databaseIdEl.value)) {
    setMessage(t("options.invalidDatabase"));
    return false;
  }

  for (const route of tagRoutes) {
    const hasTag = Boolean(route.tag?.trim());
    const hasTarget = Boolean(getRouteTargetId(route).trim());
    if (!hasTag && !hasTarget) {
      continue;
    }
    if (!hasTag) {
      setMessage(t("options.routeMissingTag"));
      return false;
    }
    if (!hasTarget || !isValidNotionId(getRouteTargetId(route))) {
      setMessage(t("options.routeInvalidTarget", { tag: route.tag.trim() }));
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
        reject(new Error(response?.error || t("common.operationFailed")));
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
      language: languageEl.value,
      aiSystemPrompt: aiSystemPromptEl.value,
      aiUserPromptTemplate: aiUserPromptTemplateEl.value
    }),
    ClipNoteStore.setNotionSettings(getSettingsFromForm())
  ]);
  ClipNoteI18n.setLanguage(languageEl.value);
  await sendRuntimeMessage({ type: "UPDATE_I18N_LANGUAGE" }).catch(() => null);
}

async function saveSettings(event) {
  event.preventDefault();

  if (!validateSettings()) {
    return;
  }

  setSavingState(true);
  try {
    await saveSettingsToStore();
    setMessage(t("options.saved"));
  } catch {
    setMessage(t("options.saveFailed"));
  } finally {
    setSavingState(false);
  }
}

async function testNotionConnection() {
  if (!validateSettings({ requireNotionToken: true })) {
    return;
  }

  setSavingState(true);
  setMessage(t("options.testingNotion"));
  try {
    await saveSettingsToStore();
    const result = await sendRuntimeMessage({ type: "TEST_NOTION_CONNECTION" });
    setMessage(result.message || t("options.notionAvailable"));
  } catch (error) {
    setMessage(error?.message || t("options.notionTestFailed"));
  } finally {
    setSavingState(false);
  }
}

function toggleTokenVisibility() {
  const isHidden = tokenEl.type === "password";
  tokenEl.type = isHidden ? "text" : "password";
  toggleTokenButton.textContent = isHidden ? t("options.hide") : t("options.show");
}

function openShortcutSettings() {
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" }, () => {
    if (chrome.runtime.lastError) {
      setMessage(t("options.openShortcutsFailed"));
    }
  });
}

formEl.addEventListener("submit", saveSettings);
targetTypeEl.addEventListener("change", updateTargetFields);
languageEl.addEventListener("change", () => {
  ClipNoteI18n.setLanguage(languageEl.value);
  renderTagRoutes();
});
openShortcutsButton.addEventListener("click", openShortcutSettings);
resetAiPromptButton.addEventListener("click", () => {
  resetAiPromptFields();
  setMessage(t("options.promptReset"));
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

async function init() {
  await ClipNoteI18n.init();
  await loadSettings();
}

init();
