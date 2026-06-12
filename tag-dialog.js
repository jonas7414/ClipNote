const previewEl = document.querySelector("#clip-preview");
const tagListEl = document.querySelector("#tag-list");
const newTagInput = document.querySelector("#new-tag");
const addTagButton = document.querySelector("#add-tag");
const saveButton = document.querySelector("#save");
const skipButton = document.querySelector("#skip");
const cancelButton = document.querySelector("#cancel");
const messageEl = document.querySelector("#message");

let draft = null;
let tags = [];
let selectedTags = new Set();

function setMessage(message) {
  messageEl.textContent = message || "";
}

function setSavingState(isSaving) {
  saveButton.disabled = isSaving;
  skipButton.disabled = isSaving;
  cancelButton.disabled = isSaving;
  addTagButton.disabled = isSaving;
  newTagInput.disabled = isSaving;
}

function setUnavailableState() {
  saveButton.disabled = true;
  skipButton.disabled = true;
  addTagButton.disabled = true;
  newTagInput.disabled = true;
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
}

addTagButton.addEventListener("click", addNewTag);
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
