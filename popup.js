const SEARCH_LIMIT = 20;
const PREVIEW_LIMIT = 200;

const notesEl = document.querySelector("#notes");
const emptyEl = document.querySelector("#empty");
const searchEl = document.querySelector("#search");
const summaryEl = document.querySelector("#summary-text");
const exportButton = document.querySelector("#export");

let allNotes = [];
let expandedIds = new Set();

function setExportState(isExporting) {
  exportButton.disabled = isExporting;
  exportButton.setAttribute("aria-busy", String(isExporting));
}

function setSummary(message) {
  summaryEl.textContent = message;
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

function render() {
  const { query, total, notes } = getVisibleNotes();
  notesEl.innerHTML = "";

  emptyEl.hidden = total !== 0;
  summaryEl.textContent = query
    ? `搜尋結果 ${total} 筆`
    : `最近 ${Math.min(total, SEARCH_LIMIT)} 筆，共 ${total} 筆`;

  for (const note of notes) {
    const article = document.createElement("article");
    article.className = "note";

    const title = document.createElement("h2");
    title.className = "note-title";
    title.textContent = note.title || "未命名網頁";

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

    actions.append(createButton("刪除", "note-action danger", async () => {
      if (!confirm("確定要刪除這筆筆記？")) {
        return;
      }
      try {
        await ClipNoteStore.deleteNote(note.id);
        allNotes = await ClipNoteStore.getNotes();
        render();
      } catch {
        setSummary("刪除失敗，請稍後再試。");
      }
    }));

    article.append(title, text, meta, actions);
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
exportButton.addEventListener("click", exportMarkdown);

init();
