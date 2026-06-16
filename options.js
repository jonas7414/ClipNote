const formEl = document.querySelector("#settings-form");
const tokenEl = document.querySelector("#token");
const targetTypeEl = document.querySelector("#target-type");
const parentPageIdEl = document.querySelector("#parent-page-id");
const dataSourceIdEl = document.querySelector("#data-source-id");
const databaseIdEl = document.querySelector("#database-id");
const toggleTokenButton = document.querySelector("#toggle-token");
const testNotionButton = document.querySelector("#test-notion");
const messageEl = document.querySelector("#message");

function setMessage(message) {
  messageEl.textContent = message || "";
}

function setSavingState(isSaving) {
  formEl.querySelector("button[type='submit']").disabled = isSaving;
  toggleTokenButton.disabled = isSaving;
  testNotionButton.disabled = isSaving;
  tokenEl.disabled = isSaving;
  targetTypeEl.disabled = isSaving;
  parentPageIdEl.disabled = isSaving;
  dataSourceIdEl.disabled = isSaving;
  databaseIdEl.disabled = isSaving;
}

function isValidNotionId(value) {
  const cleanValue = String(value || "").trim().replace(/-/g, "");
  return /^[0-9a-f]{32}$/i.test(cleanValue);
}

function updateTargetFields() {
  parentPageIdEl.closest("label").hidden = targetTypeEl.value !== "page";
  dataSourceIdEl.closest("label").hidden = targetTypeEl.value !== "data_source";
  databaseIdEl.closest("label").hidden = targetTypeEl.value !== "database";
}

async function loadSettings() {
  try {
    const settings = await ClipNoteStore.getNotionSettings();
    tokenEl.value = settings.token;
    targetTypeEl.value = settings.targetType;
    parentPageIdEl.value = settings.parentPageId;
    dataSourceIdEl.value = settings.dataSourceId;
    databaseIdEl.value = settings.databaseId;
    updateTargetFields();
  } catch {
    setMessage("讀取設定失敗。");
  }
}

function validateSettings() {
  if (!tokenEl.value.trim()) {
    setMessage("請填寫 Notion integration token。");
    return false;
  }

  if (targetTypeEl.value === "page" && !isValidNotionId(parentPageIdEl.value)) {
    setMessage("請填寫有效的 Notion parent page id。");
    return false;
  }

  if (targetTypeEl.value === "data_source" && !isValidNotionId(dataSourceIdEl.value)) {
    setMessage("請填寫有效的 Notion data source id。");
    return false;
  }

  if (targetTypeEl.value === "database" && !isValidNotionId(databaseIdEl.value)) {
    setMessage("請填寫有效的 Notion database id。");
    return false;
  }

  return true;
}

function getSettingsFromForm() {
  return {
    token: tokenEl.value,
    targetType: targetTypeEl.value,
    parentPageId: parentPageIdEl.value,
    dataSourceId: dataSourceIdEl.value,
    databaseId: databaseIdEl.value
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
  await ClipNoteStore.setNotionSettings(getSettingsFromForm());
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
  if (!validateSettings()) {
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
toggleTokenButton.addEventListener("click", toggleTokenVisibility);
testNotionButton.addEventListener("click", testNotionConnection);

loadSettings();
