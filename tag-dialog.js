const previewEl = document.querySelector("#clip-preview");
const tagListEl = document.querySelector("#tag-list");
const suggestionBlockEl = document.querySelector(".suggestion-block");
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
let appSettings = {
  aiSuggestionsEnabled: false
};
let selectedTags = new Set();
let suggestedTags = {
  existing: [],
  new: []
};
let suggestionRequest = null;
let baseSessionPromise = null;
let baseSession = null;
const AI_READY_TIMEOUT_MS = 30000;
const TAG_EXCERPT_LENGTH = 900;
const TAG_SCHEMA = {
  type: "object",
  properties: {
    existing: {
      type: "array",
      maxItems: 5,
      uniqueItems: true,
      items: {
        type: "string"
      }
    },
    new: {
      type: "array",
      minItems: 2,
      maxItems: 5,
      uniqueItems: true,
      items: {
        type: "string"
      }
    }
  },
  required: ["existing", "new"],
  additionalProperties: false
};

function t(key, params) {
  return ClipNoteI18n.t(key, params);
}

function setMessage(message) {
  messageEl.textContent = message || "";
}

function setSuggestionMessage(message) {
  suggestionMessageEl.textContent = message || "";
}

function setSuggestionLoading(isLoading) {
  suggestionMessageEl.classList.toggle("is-loading", isLoading);
}

function setSuggestionStatus(message, { loading = false } = {}) {
  setSuggestionLoading(loading);
  setSuggestionMessage(message);
}

function nowMs() {
  return Math.round(performance.now());
}

function logAiTiming(label, startedAt, extra = {}) {
  console.info("ClipNote AI timing:", {
    step: label,
    durationMs: nowMs() - startedAt,
    ...extra
  });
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
    tagListEl.textContent = t("tag.noTags");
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
    container.textContent = t("tag.noSuggestions");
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
      });
    }
  });
}

function getTaggingInitialPrompts() {
  const systemPrompt = appSettings.aiSystemPrompt || ClipNoteStore.DEFAULT_AI_SYSTEM_PROMPT;
  return [
    {
      role: "system",
      content: systemPrompt
    }
  ];
}

function getLanguageModelOptions({ includeLanguageContract = true } = {}) {
  return {
    initialPrompts: getTaggingInitialPrompts(),
    ...(includeLanguageContract
      ? {
        expectedOutputs: [
          { type: "text", languages: ["en"] }
        ]
      }
      : {})
  };
}

function getLanguageModelAvailabilityOptions() {
  return {
    expectedOutputs: [
      { type: "text", languages: ["en"] }
    ]
  };
}

async function ensureBaseSession(languageModel, timeout) {
  if (baseSession) {
    return baseSession;
  }

  if (!baseSessionPromise) {
    baseSessionPromise = (async () => {
      try {
        const createStartedAt = nowMs();
        const session = await createLanguageModelSession(
          languageModel,
          getLanguageModelOptions(),
          timeout
        );
        logAiTiming("baseSessionCreate", createStartedAt);
        return session;
      } catch (error) {
        if (error?.name !== "NotSupportedError") {
          throw error;
        }

        console.info("ClipNote AI falling back to language-neutral base session:", error?.name);
        const fallbackStartedAt = nowMs();
        const session = await createLanguageModelSession(
          languageModel,
          getLanguageModelOptions({ includeLanguageContract: false }),
          timeout
        );
        logAiTiming("baseSessionCreateFallback", fallbackStartedAt, { reason: error?.name });
        return session;
      }
    })();
  }

  try {
    baseSession = await baseSessionPromise;
    return baseSession;
  } catch (error) {
    baseSessionPromise = null;
    throw error;
  }
}

function destroyBaseSession() {
  baseSession?.destroy?.();
  baseSession = null;
  baseSessionPromise = null;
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
  const template = appSettings.aiUserPromptTemplate || ClipNoteStore.DEFAULT_AI_USER_PROMPT_TEMPLATE;
  return template
    .replaceAll("{{existingTags}}", existingTags)
    .replaceAll("{{title}}", draft?.title || "")
    .replaceAll("{{text}}", String(draft?.text || "").slice(0, TAG_EXCERPT_LENGTH));
}

async function promptForSuggestedTags(session, timeout) {
  const prompt = buildTagPrompt();
  if (typeof session.measureContextUsage === "function") {
    session.measureContextUsage(prompt, {
      responseConstraint: TAG_SCHEMA,
      omitResponseConstraintInput: true
    }).then((usage) => {
      console.info("ClipNote AI context usage:", usage);
    }).catch(() => {});
  }

  try {
    return await session.prompt(prompt, {
      signal: timeout.signal,
      responseConstraint: TAG_SCHEMA,
      omitResponseConstraintInput: true
    });
  } catch (error) {
    if (error?.name !== "NotSupportedError") {
      throw error;
    }

    return session.prompt(prompt, {
      signal: timeout.signal
    });
  }
}

async function generateSuggestedTags({ force = false } = {}) {
  if (!appSettings.aiSuggestionsEnabled) {
    setSuggestionStatus(t("tag.aiOff"));
    return null;
  }

  if (suggestionRequest) {
    setSuggestionStatus(t("tag.analyzing"), { loading: true });
    return suggestionRequest;
  }

  suggestionRequest = runSuggestedTagsGeneration();
  try {
    return await suggestionRequest;
  } finally {
    suggestionRequest = null;
  }
}

async function runSuggestedTagsGeneration() {
  if (!draft) {
    return;
  }

  const totalStartedAt = nowMs();
  console.info("ClipNote AI timing:", {
    step: "start",
    existingTagCount: tags.length,
    clipLength: String(draft.text || "").length,
    promptPreviewLength: buildTagPrompt().length
  });

  const languageModel = getLanguageModelApi();
  if (!languageModel?.availability || !languageModel?.create) {
    suggestTagsButton.disabled = true;
    setSuggestionStatus(t("tag.aiUnsupported"));
    renderSuggestions();
    return;
  }

  suggestTagsButton.disabled = true;
  setSuggestionStatus(t("tag.analyzing"), { loading: true });

  let taskSession = null;
  let canRetry = true;
  let timeout = createTimeoutController(AI_READY_TIMEOUT_MS);
  const languageModelOptions = getLanguageModelOptions();
  try {
    const availabilityStartedAt = nowMs();
    const availability = await languageModel.availability(getLanguageModelAvailabilityOptions());
    logAiTiming("availability", availabilityStartedAt, { availability });
    if (isLanguageModelUnavailable(availability)) {
      canRetry = false;
      setSuggestionStatus(t("tag.deviceUnsupported"));
      return;
    }

    if (needsUserActivatedModelSetup(availability) && !navigator.userActivation?.isActive) {
      setSuggestionStatus(t("tag.clickAiToAnalyze"));
      suggestTagsButton.disabled = false;
      return;
    }

    setSuggestionStatus(t("tag.analyzing"), { loading: true });
    const base = await ensureBaseSession(languageModel, timeout);
    const cloneStartedAt = nowMs();
    taskSession = typeof base.clone === "function"
      ? await base.clone()
      : await createLanguageModelSession(languageModel, languageModelOptions, timeout);
    logAiTiming(typeof base.clone === "function" ? "cloneSession" : "createTaskSession", cloneStartedAt);

    const promptStartedAt = nowMs();
    const response = await promptForSuggestedTags(taskSession, timeout);
    logAiTiming("prompt", promptStartedAt, {
      responseLength: String(response || "").length
    });

    const renderStartedAt = nowMs();
    suggestedTags = parseSuggestedTags(response);
    setSuggestionStatus(suggestedTags.existing.length || suggestedTags.new.length
      ? t("tag.applySuggestionHint")
      : t("tag.noUsableSuggestions"));
    renderSuggestions();
    logAiTiming("parseAndRender", renderStartedAt, {
      existingCount: suggestedTags.existing.length,
      newCount: suggestedTags.new.length
    });
  } catch (error) {
    console.warn("ClipNote AI suggestion failed:", error);
    if (error?.name === "AbortError" || error?.name === "InvalidStateError") {
      destroyBaseSession();
    }
    setSuggestionStatus(error?.name === "AbortError"
      ? t("tag.aiNotReady")
      : error?.name === "NotSupportedError"
      ? t("tag.modelLanguageUnsupported")
      : t("tag.aiFailed"));
  } finally {
    logAiTiming("total", totalStartedAt);
    timeout.clear();
    taskSession?.destroy?.();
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
    setSuggestionStatus(t("tag.appliedSuggestion"));
    renderTags();
  } catch {
    setSuggestionStatus(t("tag.applySuggestionFailed"));
  }
}

async function addNewTag() {
  const tag = ClipNoteStore.normalizeTag(newTagInput.value);
  if (!tag) {
    setMessage(t("tag.enterTagName"));
    return;
  }

  if (tags.some((existing) => ClipNoteStore.sameTag(existing, tag))) {
    selectedTags.add(tags.find((existing) => ClipNoteStore.sameTag(existing, tag)));
    newTagInput.value = "";
    setMessage(t("tag.selectedExisting"));
    renderTags();
    return;
  }

  try {
    addTagButton.disabled = true;
    tags = await ClipNoteStore.addTags([tag]);
    selectedTags.add(tag);
    newTagInput.value = "";
    setMessage(t("tag.addedTag"));
    renderTags();
  } catch {
    setMessage(t("tag.addTagFailed"));
  } finally {
    addTagButton.disabled = false;
  }
}

async function saveWithTags(tagValues) {
  if (!draft) {
    setMessage(t("tag.noDraft"));
    return;
  }

  setSavingState(true);
  try {
    await ClipNoteStore.createNoteFromDraft(draft, tagValues);
    destroyBaseSession();
    window.close();
  } catch (error) {
    setSavingState(false);
    setMessage(error?.message || t("tag.saveFailed"));
  }
}

async function init() {
  try {
    await ClipNoteI18n.init();
    [draft, tags, appSettings] = await Promise.all([
      ClipNoteStore.getDraft(),
      ClipNoteStore.getTags(),
      ClipNoteStore.getAppSettings()
    ]);
  } catch {
    previewEl.textContent = t("tag.readFailed");
    setUnavailableState();
    renderTags();
    return;
  }

  if (!draft) {
    previewEl.textContent = t("tag.noPendingDraft");
    saveButton.disabled = true;
    skipButton.disabled = true;
    renderTags();
    return;
  }

  previewEl.textContent = truncateText(draft.text, 100);
  renderTags();
  suggestionBlockEl.hidden = !appSettings.aiSuggestionsEnabled;
  suggestTagsButton.disabled = !appSettings.aiSuggestionsEnabled;
  if (appSettings.aiSuggestionsEnabled) {
    renderSuggestions();
    setSuggestionStatus(t("tag.analyzing"), { loading: true });
    setTimeout(() => {
      generateSuggestedTags();
    }, 0);
  }
}

addTagButton.addEventListener("click", addNewTag);
suggestTagsButton.addEventListener("click", () => {
  generateSuggestedTags({ force: true });
});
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
    destroyBaseSession();
    window.close();
  } catch {
    setSavingState(false);
    setMessage(t("tag.cancelFailed"));
  }
});

window.addEventListener("beforeunload", destroyBaseSession);

init();
