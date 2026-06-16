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

function t(key, params) {
  return ClipNoteI18n.t(key, params);
}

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
        reject(new Error(response?.error || t("common.operationFailed")));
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
  bulkCountEl.textContent = t("popup.selectedCount", { count: selectedCount });
  deleteSelectedButton.disabled = selectedCount === 0;
  clearSelectionButton.disabled = selectedCount === 0;
}

function openSource(url) {
  if (!ClipNoteStore.isSupportedUrl(url)) {
    setSummary(t("popup.noSource"));
    return;
  }

  chrome.tabs.create({ url }, () => {
    if (chrome.runtime.lastError) {
      setSummary(t("popup.openSourceFailed"));
    }
  });
}

function openNotionSettings() {
  chrome.runtime.openOptionsPage(() => {
    if (chrome.runtime.lastError) {
      setSummary(t("popup.openSettingsFailed"));
    }
  });
}

async function syncNote(noteId) {
  if (syncingNoteIds.has(noteId)) {
    return;
  }

  syncingNoteIds.add(noteId);
  render();
  setSummary(t("popup.syncingNotion"));
  let nextSummary = "";
  try {
    const result = await sendRuntimeMessage({ type: "SYNC_NOTE_TO_NOTION", noteId });
    allNotes = await ClipNoteStore.getNotes();
    if (result?.status === "skipped") {
      nextSummary = t("popup.noteAlreadySynced");
    } else if (result?.status === "in_progress") {
      nextSummary = t("popup.noteSyncing");
    } else {
      nextSummary = t("popup.syncedOne");
    }
  } catch (error) {
    nextSummary = error?.message || t("popup.notionSyncFailed");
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
  setSummary(t("popup.syncingNotion"));
  let nextSummary = "";
  try {
    const result = await sendRuntimeMessage({ type: "SYNC_ALL_NOTES_TO_NOTION" });
    allNotes = await ClipNoteStore.getNotes();
    if (result.status === "in_progress") {
      nextSummary = t("popup.batchSyncing");
    } else if (result.failed) {
      const firstFailure = result.failures?.[0];
      const failureText = firstFailure
        ? t("popup.firstFailure", {
          title: firstFailure.title || firstFailure.noteId,
          error: firstFailure.error
        })
        : t("popup.someSyncFailed");
      nextSummary = t("popup.batchPartial", {
        synced: result.synced,
        failed: result.failed,
        skipped: result.skipped,
        failureText
      });
    } else {
      nextSummary = t("popup.batchSynced", {
        synced: result.synced,
        skipped: result.skipped
      });
    }
  } catch (error) {
    nextSummary = error?.message || t("popup.notionSyncFailed");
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

  if (!confirm(t("popup.confirmDeleteSelected", { count: selectedIds.length }))) {
    return;
  }

  deleteSelectedButton.disabled = true;
  clearSelectionButton.disabled = true;
  selectVisibleButton.disabled = true;
  setSummary(t("popup.deletingSelected"));
  try {
    await ClipNoteStore.deleteNotes(selectedIds);
    selectedNoteIds.clear();
    allNotes = await ClipNoteStore.getNotes();
    reconcileSelectedNotes();
    render();
    setSummary(t("popup.deletedSelected", { count: selectedIds.length }));
  } catch {
    render();
    setSummary(t("popup.batchDeleteFailed"));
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
    ? t("popup.summarySearch", { total })
    : t("popup.summaryRecent", { shown: Math.min(total, SEARCH_LIMIT), total });
  selectVisibleButton.disabled = notes.length === 0;
  updateBulkActions();

  for (const note of notes) {
    const article = document.createElement("article");
    article.className = selectedNoteIds.has(note.id) ? "note selected" : "note";

    const heading = document.createElement("div");
    heading.className = "note-heading";

    const selectLabel = document.createElement("label");
    selectLabel.className = "note-select";
    selectLabel.title = t("popup.selectNoteTitle");

    const selectInput = document.createElement("input");
    selectInput.type = "checkbox";
    selectInput.checked = selectedNoteIds.has(note.id);
    selectInput.setAttribute("aria-label", t("popup.selectNote", {
      title: note.title || t("common.untitled")
    }));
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
    title.textContent = note.title || t("common.untitled");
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
        expandedIds.has(note.id) ? t("common.collapse") : t("common.expand"),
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
      actions.append(createButton(t("common.source"), "note-action", () => openSource(note.url)));
    }

    if (note.notionPageUrl) {
      actions.append(createButton("Notion", "note-action", () => openSource(note.notionPageUrl)));
    } else {
      const isSyncingThisNote = syncingNoteIds.has(note.id);
      const syncButton = createButton(
        isSyncingThisNote ? t("common.syncing") : t("common.sync"),
        "note-action",
        () => syncNote(note.id)
      );
      syncButton.disabled = isSyncingThisNote || isSyncingAllNotes;
      actions.append(syncButton);
    }

    actions.append(createButton(t("common.delete"), "note-action danger", async () => {
      if (!confirm(t("popup.confirmDeleteOne"))) {
        return;
      }
      try {
        await ClipNoteStore.deleteNote(note.id);
        allNotes = await ClipNoteStore.getNotes();
        selectedNoteIds.delete(note.id);
        reconcileSelectedNotes();
        render();
      } catch {
        setSummary(t("popup.deleteFailed"));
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
        setSummary(t("popup.exportFailed"));
      }
    });
  } catch {
    if (url) {
      URL.revokeObjectURL(url);
    }
    setExportState(false);
    setSummary(t("popup.exportFailed"));
  }
}

async function init() {
  try {
    await ClipNoteI18n.init();
    allNotes = await ClipNoteStore.getNotes();
    render();
  } catch {
    notesEl.textContent = "";
    emptyEl.hidden = false;
    setSummary(t("popup.readFailed"));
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
