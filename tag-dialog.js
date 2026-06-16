const previewEl = document.querySelector("#clip-preview");
const tagListEl = document.querySelector("#tag-list");
const existingSuggestionListEl = document.querySelector("#existing-suggestion-list");
const newSuggestionListEl = document.querySelector("#new-suggestion-list");
const suggestionMessageEl = document.querySelector("#suggestion-message");
const suggestTagsButton = document.querySelector("#suggest-tags");
const newTagInput = document.querySelector("#new-tag");
const addTagButton = document.querySelector("#add-tag");
const saveButton = document.querySelector("#save");
const skipButton = document.querySelector("#skip");
const cancelButton = document.querySelector("#cancel");
const messageEl = document.querySelector("#message");

let draft = null;
let tags = [];
let selectedTags = new Set();
let suggestedTags = {
  existing: [],
  new: []
};
const AI_READY_TIMEOUT_MS = 30000;

function setMessage(message) {
  messageEl.textContent = message || "";
}

function setSuggestionMessage(message) {
  suggestionMessageEl.textContent = message || "";
}

function setSavingState(isSaving) {
  saveButton.disabled = isSaving;
  skipButton.disabled = isSaving;
  cancelButton.disabled = isSaving;
  addTagButton.disabled = isSaving;
  newTagInput.disabled = isSaving;
  suggestTagsButton.disabled = isSaving;
}

function setUnavailableState() {
  saveButton.disabled = true;
  skipButton.disabled = true;
  addTagButton.disabled = true;
  newTagInput.disabled = true;
  suggestTagsButton.disabled = true;
}

function truncateText(text, length) {
  return text.length > length ? `${text.slice(0, length)}...` : text;
}

function renderTags() {
  tagListEl.innerHTML = "";

  if (!tags.length) {
    tagListEl.textContent = "尚無標籤";
    return;
  }

  for (const tag of tags) {
    const label = document.createElement("label");
    label.className = "tag-option";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = tag;
    input.checked = selectedTags.has(tag);
    input.addEventListener("change", () => {
      if (input.checked) {
        selectedTags.add(tag);
      } else {
        selectedTags.delete(tag);
      }
    });

    const text = document.createElement("span");
    text.textContent = tag;

    label.append(input, text);
    tagListEl.append(label);
  }
}

function renderSuggestions() {
  existingSuggestionListEl.innerHTML = "";
  newSuggestionListEl.innerHTML = "";

  renderSuggestionGroup(existingSuggestionListEl, suggestedTags.existing, "existing");
  renderSuggestionGroup(newSuggestionListEl, suggestedTags.new, "new");
}

function renderSuggestionGroup(container, groupTags, type) {
  if (!groupTags.length) {
    container.textContent = "尚無推薦";
    return;
  }

  for (const tag of groupTags) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `tag-suggestion ${type === "existing" ? "existing-suggestion" : "new-suggestion"}`;
    button.textContent = tag;
    button.addEventListener("click", async () => {
      await selectSuggestedTag(tag, type);
    });
    container.append(button);
  }
}

function getLanguageModelApi() {
  return globalThis.LanguageModel || globalThis.ai?.languageModel || null;
}

function isLanguageModelReady(availability) {
  return ["available", "readily"].includes(availability);
}

function isLanguageModelUnavailable(availability) {
  return ["unavailable", "no"].includes(availability);
}

function needsUserActivatedModelSetup(availability) {
  return ["downloadable", "downloading", "after-download"].includes(availability);
}

function formatModelProgress(event) {
  const loaded = Number(event.loaded || 0);
  const total = Number(event.total || 0);
  if (total > 1) {
    const percent = Math.round((loaded / total) * 100);
    return percent > 0 ? `${percent}%` : "";
  }
  if (loaded > 0 && loaded <= 1) {
    const percent = Math.round(loaded * 100);
    return percent > 0 ? `${percent}%` : "";
  }
  return "";
}

function createTimeoutController(timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  return {
    signal: controller.signal,
    clear() {
      clearTimeout(timeoutId);
    }
  };
}

async function createLanguageModelSession(languageModel, options, timeout) {
  return languageModel.create({
    ...options,
    signal: timeout.signal,
    monitor(monitorTarget) {
      monitorTarget.addEventListener("downloadprogress", (event) => {
        const progress = formatModelProgress(event);
        console.info("ClipNote AI model progress:", {
          loaded: event.loaded,
          total: event.total,
          progress
        });
        setSuggestionMessage(progress
          ? `準備 AI 模型 ${progress}...`
          : "準備 AI 模型...");
      });
    }
  });
}

function normalizeSuggestedTagsPayload(payload) {
  const existingSuggestions = ClipNoteStore.uniqueTags(payload?.existing || payload?.existingTags || [])
    .filter((tag) => tags.some((existing) => ClipNoteStore.sameTag(existing, tag)))
    .map((tag) => tags.find((existing) => ClipNoteStore.sameTag(existing, tag)) || tag)
    .slice(0, 5);

  const newSuggestions = ClipNoteStore.uniqueTags(payload?.new || payload?.newTags || payload?.suggested || [])
    .filter((tag) => !tags.some((existing) => ClipNoteStore.sameTag(existing, tag)))
    .slice(0, 5);

  return {
    existing: existingSuggestions,
    new: newSuggestions
  };
}

function parseSuggestedTags(value) {
  const rawText = String(value || "").trim();
  if (!rawText) {
    return { existing: [], new: [] };
  }

  const jsonText = rawText.match(/\{[\s\S]*\}/)?.[0] || rawText.match(/\[[\s\S]*\]/)?.[0] || rawText;
  try {
    const parsed = JSON.parse(jsonText);
    if (Array.isArray(parsed)) {
      return normalizeSuggestedTagsPayload({ new: parsed });
    }
    return normalizeSuggestedTagsPayload(parsed);
  } catch {
    return normalizeSuggestedTagsPayload({ new: rawText
      .split(/[,，\n]/)
      .map((tag) => tag.replace(/^[-*\d.\s]+/, "")) });
  }
}

function buildTagPrompt() {
  const existingTags = tags.length ? tags.join(", ") : ClipNoteStore.DEFAULT_TAG;
  return [
    "Review the existing tags first and choose any that fit this clipped note.",
    "Then suggest additional concise English tags only if useful.",
    "Return only JSON with this shape: {\"existing\":[\"tag\"],\"new\":[\"tag\"]}.",
    "The existing array must contain only tags from Existing tags.",
    "The new array must not duplicate any Existing tags.",
    `Existing tags: ${existingTags}`,
    `Page title: ${draft?.title || ""}`,
    `Clip text: ${String(draft?.text || "").slice(0, 3000)}`
  ].join("\n\n");
}

async function promptForSuggestedTags(session, timeout) {
  const responseConstraint = {
    type: "object",
    properties: {
      existing: {
        type: "array",
        maxItems: 5,
        items: {
          type: "string"
        }
      },
      new: {
        type: "array",
        maxItems: 5,
        items: {
          type: "string"
        }
      }
    }
  };

  try {
    return await session.prompt(buildTagPrompt(), {
      signal: timeout.signal,
      responseConstraint
    });
  } catch (error) {
    if (error?.name !== "NotSupportedError") {
      throw error;
    }

    return session.prompt(buildTagPrompt(), {
      signal: timeout.signal
    });
  }
}

async function generateSuggestedTags() {
  if (!draft) {
    return;
  }

  const languageModel = getLanguageModelApi();
  if (!languageModel?.availability || !languageModel?.create) {
    suggestTagsButton.disabled = true;
    setSuggestionMessage("此 Chrome 版本不支援內建 AI。");
    renderSuggestions();
    return;
  }

  suggestTagsButton.disabled = true;
  setSuggestionMessage("檢查 AI 模型狀態...");

  let session = null;
  let canRetry = true;
  let timeout = createTimeoutController(AI_READY_TIMEOUT_MS);
  const languageModelOptions = {
    expectedOutputs: [
      { type: "text", languages: ["en"] }
    ]
  };
  try {
    const availability = await languageModel.availability(languageModelOptions);
    console.info("ClipNote AI availability:", availability);
    if (isLanguageModelUnavailable(availability)) {
      canRetry = false;
      setSuggestionMessage("此裝置目前無法使用內建 AI。");
      return;
    }

    if (needsUserActivatedModelSetup(availability) && !navigator.userActivation?.isActive) {
      setSuggestionMessage(`AI 狀態：${availability}。請點擊「AI 推薦」等待 Chrome 準備輔助模型。`);
      suggestTagsButton.disabled = false;
      return;
    }

    setSuggestionMessage(isLanguageModelReady(availability)
      ? "產生推薦標籤..."
      : `等待 Chrome 準備 AI 輔助模型 (${availability})...`);
    try {
      session = await createLanguageModelSession(languageModel, languageModelOptions, timeout);
    } catch (error) {
      if (error?.name !== "AbortError" && error?.name !== "NotSupportedError") {
        throw error;
      }

      console.info("ClipNote AI falling back to unconstrained session:", error?.name);
      timeout.clear();
      timeout = createTimeoutController(AI_READY_TIMEOUT_MS);
      setSuggestionMessage("改用相容模式等待 Chrome 準備 AI...");
      session = await createLanguageModelSession(languageModel, {}, timeout);
    }

    const response = await promptForSuggestedTags(session, timeout);

    suggestedTags = parseSuggestedTags(response);
    setSuggestionMessage(suggestedTags.existing.length || suggestedTags.new.length
      ? "點擊推薦標籤即可套用。"
      : "沒有產生可用推薦。");
    renderSuggestions();
  } catch (error) {
    setSuggestionMessage(error?.name === "AbortError"
      ? "Chrome AI 輔助模型尚未就緒，請稍後再按一次 AI 推薦。"
      : error?.name === "NotSupportedError"
      ? "目前模型不支援這段內容的語言。"
      : "AI 推薦失敗，仍可手動新增標籤。");
  } finally {
    timeout.clear();
    session?.destroy?.();
    suggestTagsButton.disabled = !canRetry;
  }
}

async function selectSuggestedTag(tag, type) {
  const cleanTag = ClipNoteStore.normalizeTag(tag);
  if (!cleanTag) {
    return;
  }

  try {
    if (type === "new" && !tags.some((existing) => ClipNoteStore.sameTag(existing, cleanTag))) {
      tags = await ClipNoteStore.addTags([cleanTag]);
      renderTags();
    }
    const storedTag = tags.find((existing) => ClipNoteStore.sameTag(existing, cleanTag)) || cleanTag;
    selectedTags.add(storedTag);
    setSuggestionMessage("已套用推薦標籤。");
    renderTags();
  } catch {
    setSuggestionMessage("套用推薦標籤失敗。");
  }
}

async function addNewTag() {
  const tag = ClipNoteStore.normalizeTag(newTagInput.value);
  if (!tag) {
    setMessage("請輸入標籤名稱。");
    return;
  }

  if (tags.some((existing) => ClipNoteStore.sameTag(existing, tag))) {
    selectedTags.add(tags.find((existing) => ClipNoteStore.sameTag(existing, tag)));
    newTagInput.value = "";
    setMessage("已選取既有標籤。");
    renderTags();
    return;
  }

  try {
    addTagButton.disabled = true;
    tags = await ClipNoteStore.addTags([tag]);
    selectedTags.add(tag);
    newTagInput.value = "";
    setMessage("已新增標籤。");
    renderTags();
  } catch {
    setMessage("新增標籤失敗，請稍後再試。");
  } finally {
    addTagButton.disabled = false;
  }
}

async function saveWithTags(tagValues) {
  if (!draft) {
    setMessage("沒有可儲存的摘錄。");
    return;
  }

  setSavingState(true);
  try {
    await ClipNoteStore.createNoteFromDraft(draft, tagValues);
    window.close();
  } catch (error) {
    setSavingState(false);
    setMessage(error?.message || "儲存失敗，請稍後再試。");
  }
}

async function init() {
  try {
    draft = await ClipNoteStore.getDraft();
    tags = await ClipNoteStore.getTags();
  } catch {
    previewEl.textContent = "讀取摘錄失敗。";
    setUnavailableState();
    renderTags();
    return;
  }

  if (!draft) {
    previewEl.textContent = "目前沒有待儲存的摘錄。";
    saveButton.disabled = true;
    skipButton.disabled = true;
    renderTags();
    return;
  }

  previewEl.textContent = truncateText(draft.text, 100);
  renderTags();
  renderSuggestions();
  generateSuggestedTags();
}

addTagButton.addEventListener("click", addNewTag);
suggestTagsButton.addEventListener("click", generateSuggestedTags);
newTagInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addNewTag();
  }
});

saveButton.addEventListener("click", () => {
  const tagsToSave = [...selectedTags];
  saveWithTags(tagsToSave.length ? tagsToSave : [ClipNoteStore.DEFAULT_TAG]);
});

skipButton.addEventListener("click", () => {
  saveWithTags([ClipNoteStore.DEFAULT_TAG]);
});

cancelButton.addEventListener("click", async () => {
  try {
    setSavingState(true);
    await ClipNoteStore.clearDraft();
    window.close();
  } catch {
    setSavingState(false);
    setMessage("取消失敗，請稍後再試。");
  }
});

init();
