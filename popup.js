const SEARCH_LIMIT = 20;
const PREVIEW_LIMIT = 200;

const notesEl = document.querySelector("#notes");
const emptyEl = document.querySelector("#empty");
const searchEl = document.querySelector("#search");
const summaryEl = document.querySelector("#summary-text");
const bulkActionsEl = document.querySelector("#bulk-actions");
const bulkCountEl = document.querySelector("#bulk-count");
const selectVisibleButton = document.querySelector("#select-visible");
const clearSelectionButton = document.querySelector("#clear-selection");
const deleteSelectedButton = document.querySelector("#delete-selected");
const exportButton = document.querySelector("#export");
const notionSettingsButton = document.querySelector("#notion-settings");
const syncNotionButton = document.querySelector("#sync-notion");

let allNotes = [];
let expandedIds = new Set();
let syncingNoteIds = new Set();
let selectedNoteIds = new Set();
let isSyncingAllNotes = false;

function setExportState(isExporting) {
  exportButton.disabled = isExporting;
  exportButton.setAttribute("aria-busy", String(isExporting));
}

function setSyncState(isSyncing) {
  syncNotionButton.disabled = isSyncing;
  syncNotionButton.setAttribute("aria-busy", String(isSyncing));
}

function setSummary(message) {
  summaryEl.textContent = message;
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

function matchesQuery(note, query) {
  if (!query) {
    return true;
  }

  const haystack = [
    note.text,
    note.title,
    note.url,
    ...(note.tags || [])
  ].join(" ").toLocaleLowerCase();

  return haystack.includes(query.toLocaleLowerCase());
}

function getVisibleNotes() {
  const query = searchEl.value.trim();
  const filtered = allNotes.filter((note) => matchesQuery(note, query));
  return {
    query,
    total: filtered.length,
    notes: query ? filtered : filtered.slice(0, SEARCH_LIMIT)
  };
}

function reconcileSelectedNotes() {
  const noteIds = new Set(allNotes.map((note) => note.id));
  selectedNoteIds = new Set([...selectedNoteIds].filter((noteId) => noteIds.has(noteId)));
}

function noteTextForDisplay(note) {
  const text = note.text || "";
  if (expandedIds.has(note.id) || text.length <= PREVIEW_LIMIT) {
    return text;
  }
  return `${text.slice(0, PREVIEW_LIMIT)}...`;
}

function createButton(label, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function updateBulkActions() {
  const selectedCount = selectedNoteIds.size;
  bulkActionsEl.hidden = false;
  bulkCountEl.textContent = `已選取 ${selectedCount} 筆`;
  deleteSelectedButton.disabled = selectedCount === 0;
  clearSelectionButton.disabled = selectedCount === 0;
}

function openSource(url) {
  if (!ClipNoteStore.isSupportedUrl(url)) {
    setSummary("這筆筆記沒有可開啟的來源網址。");
    return;
  }

  chrome.tabs.create({ url }, () => {
    if (chrome.runtime.lastError) {
      setSummary("無法開啟來源網址。");
    }
  });
}

function openNotionSettings() {
  chrome.runtime.openOptionsPage(() => {
    if (chrome.runtime.lastError) {
      setSummary("無法開啟 Notion 設定頁。");
    }
  });
}

async function syncNote(noteId) {
  if (syncingNoteIds.has(noteId)) {
    return;
  }

  syncingNoteIds.add(noteId);
  render();
  setSummary("同步 Notion 中...");
  let nextSummary = "";
  try {
    const result = await sendRuntimeMessage({ type: "SYNC_NOTE_TO_NOTION", noteId });
    allNotes = await ClipNoteStore.getNotes();
    if (result?.status === "skipped") {
      nextSummary = "這筆筆記已同步過。";
    } else if (result?.status === "in_progress") {
      nextSummary = "這筆筆記正在同步中。";
    } else {
      nextSummary = "已同步 1 筆到 Notion。";
    }
  } catch (error) {
    nextSummary = error?.message || "Notion 同步失敗。";
  } finally {
    syncingNoteIds.delete(noteId);
    render();
    setSummary(nextSummary);
  }
}

async function syncAllNotes() {
  if (isSyncingAllNotes) {
    return;
  }

  isSyncingAllNotes = true;
  setSyncState(true);
  render();
  setSummary("同步 Notion 中...");
  let nextSummary = "";
  try {
    const result = await sendRuntimeMessage({ type: "SYNC_ALL_NOTES_TO_NOTION" });
    allNotes = await ClipNoteStore.getNotes();
    if (result.status === "in_progress") {
      nextSummary = "Notion 批次同步正在進行中。";
    } else if (result.failed) {
      const firstFailure = result.failures?.[0];
      const failureText = firstFailure
        ? `第一筆失敗：${firstFailure.title || firstFailure.noteId} - ${firstFailure.error}`
        : "有筆記同步失敗。";
      nextSummary = `已同步 ${result.synced} 筆，失敗 ${result.failed} 筆，略過 ${result.skipped} 筆。${failureText}`;
    } else {
      nextSummary = `已同步 ${result.synced} 筆到 Notion，略過 ${result.skipped} 筆。`;
    }
  } catch (error) {
    nextSummary = error?.message || "Notion 同步失敗。";
  } finally {
    isSyncingAllNotes = false;
    setSyncState(false);
    render();
    setSummary(nextSummary);
  }
}

async function deleteSelectedNotes() {
  const selectedIds = [...selectedNoteIds];
  if (!selectedIds.length) {
    return;
  }

  if (!confirm(`確定要刪除選取的 ${selectedIds.length} 筆筆記？`)) {
    return;
  }

  deleteSelectedButton.disabled = true;
  clearSelectionButton.disabled = true;
  selectVisibleButton.disabled = true;
  setSummary("刪除選取筆記中...");
  try {
    await ClipNoteStore.deleteNotes(selectedIds);
    selectedNoteIds.clear();
    allNotes = await ClipNoteStore.getNotes();
    reconcileSelectedNotes();
    render();
    setSummary(`已刪除 ${selectedIds.length} 筆筆記。`);
  } catch {
    render();
    setSummary("批次刪除失敗，請稍後再試。");
  }
}

function selectVisibleNotes() {
  const { notes } = getVisibleNotes();
  for (const note of notes) {
    selectedNoteIds.add(note.id);
  }
  render();
}

function clearSelection() {
  selectedNoteIds.clear();
  render();
}

function render() {
  const { query, total, notes } = getVisibleNotes();
  reconcileSelectedNotes();
  notesEl.innerHTML = "";

  emptyEl.hidden = total !== 0;
  summaryEl.textContent = query
    ? `搜尋結果 ${total} 筆`
    : `最近 ${Math.min(total, SEARCH_LIMIT)} 筆，共 ${total} 筆`;
  selectVisibleButton.disabled = notes.length === 0;
  updateBulkActions();

  for (const note of notes) {
    const article = document.createElement("article");
    article.className = selectedNoteIds.has(note.id) ? "note selected" : "note";

    const heading = document.createElement("div");
    heading.className = "note-heading";

    const selectLabel = document.createElement("label");
    selectLabel.className = "note-select";
    selectLabel.title = "選取筆記";

    const selectInput = document.createElement("input");
    selectInput.type = "checkbox";
    selectInput.checked = selectedNoteIds.has(note.id);
    selectInput.setAttribute("aria-label", `選取 ${note.title || "未命名網頁"}`);
    selectInput.addEventListener("change", () => {
      if (selectInput.checked) {
        selectedNoteIds.add(note.id);
      } else {
        selectedNoteIds.delete(note.id);
      }
      render();
    });
    selectLabel.append(selectInput);

    const title = document.createElement("h2");
    title.className = "note-title";
    title.textContent = note.title || "未命名網頁";
    heading.append(selectLabel, title);

    const text = document.createElement("p");
    text.className = "note-text";
    text.textContent = noteTextForDisplay(note);

    const meta = document.createElement("div");
    meta.className = "meta";
    for (const tagName of note.tags || [ClipNoteStore.DEFAULT_TAG]) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = tagName;
      meta.append(tag);
    }

    const time = document.createElement("span");
    time.className = "time";
    time.textContent = ClipNoteStore.formatDateTime(note.createdAt);
    meta.append(time);

    const actions = document.createElement("div");
    actions.className = "note-actions";

    if ((note.text || "").length > PREVIEW_LIMIT) {
      actions.append(createButton(
        expandedIds.has(note.id) ? "收合" : "展開",
        "note-action",
        () => {
          if (expandedIds.has(note.id)) {
            expandedIds.delete(note.id);
          } else {
            expandedIds.add(note.id);
          }
          render();
        }
      ));
    }

    if (ClipNoteStore.isSupportedUrl(note.url)) {
      actions.append(createButton("來源", "note-action", () => openSource(note.url)));
    }

    if (note.notionPageUrl) {
      actions.append(createButton("Notion", "note-action", () => openSource(note.notionPageUrl)));
    } else {
      const isSyncingThisNote = syncingNoteIds.has(note.id);
      const syncButton = createButton(
        isSyncingThisNote ? "同步中" : "同步",
        "note-action",
        () => syncNote(note.id)
      );
      syncButton.disabled = isSyncingThisNote || isSyncingAllNotes;
      actions.append(syncButton);
    }

    actions.append(createButton("刪除", "note-action danger", async () => {
      if (!confirm("確定要刪除這筆筆記？")) {
        return;
      }
      try {
        await ClipNoteStore.deleteNote(note.id);
        allNotes = await ClipNoteStore.getNotes();
        selectedNoteIds.delete(note.id);
        reconcileSelectedNotes();
        render();
      } catch {
        setSummary("刪除失敗，請稍後再試。");
      }
    }));

    article.append(heading, text, meta, actions);
    notesEl.append(article);
  }
}

async function exportMarkdown() {
  setExportState(true);
  let url = "";

  try {
    const notes = await ClipNoteStore.getNotes();
    const markdown = ClipNoteStore.buildMarkdown(notes);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    url = URL.createObjectURL(blob);

    chrome.downloads.download({
      url,
      filename: `clipnote-export-${ClipNoteStore.formatDateForFile()}.md`,
      saveAs: true
    }, () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
      setExportState(false);
      if (chrome.runtime.lastError) {
        setSummary("匯出失敗，請稍後再試。");
      }
    });
  } catch {
    if (url) {
      URL.revokeObjectURL(url);
    }
    setExportState(false);
    setSummary("匯出失敗，請稍後再試。");
  }
}

async function init() {
  try {
    allNotes = await ClipNoteStore.getNotes();
    render();
  } catch {
    notesEl.textContent = "";
    emptyEl.hidden = false;
    setSummary("讀取筆記失敗，請稍後再試。");
  }
}

searchEl.addEventListener("input", render);
selectVisibleButton.addEventListener("click", selectVisibleNotes);
clearSelectionButton.addEventListener("click", clearSelection);
deleteSelectedButton.addEventListener("click", deleteSelectedNotes);
exportButton.addEventListener("click", exportMarkdown);
notionSettingsButton.addEventListener("click", openNotionSettings);
syncNotionButton.addEventListener("click", syncAllNotes);

init();
