(function () {
  const DEFAULT_TAG = "未分類";
  const NOTES_KEY = "clipnote.notes";
  const TAGS_KEY = "clipnote.tags";
  const DRAFT_KEY = "clipnote.pendingDraft";
  const NOTION_SETTINGS_KEY = "clipnote.notionSettings";
  const MAX_NOTION_MARKDOWN_LENGTH = 480000;
  const MAX_NOTION_RICH_TEXT_LENGTH = 2000;

  function storageGet(keys) {
    return chrome.storage.local.get(keys);
  }

  function storageSet(values) {
    return chrome.storage.local.set(values);
  }

  function storageRemove(key) {
    return chrome.storage.local.remove(key);
  }

  function normalizeTag(tag) {
    return String(tag || "").trim();
  }

  function sameTag(a, b) {
    return normalizeTag(a).toLocaleLowerCase() === normalizeTag(b).toLocaleLowerCase();
  }

  function uniqueTags(tags) {
    const result = [];
    for (const rawTag of tags || []) {
      const tag = normalizeTag(rawTag);
      if (!tag) {
        continue;
      }
      if (!result.some((existing) => sameTag(existing, tag))) {
        result.push(tag);
      }
    }
    return result;
  }

  function ensureDefaultTag(tags) {
    const cleanTags = uniqueTags(tags);
    if (!cleanTags.some((tag) => sameTag(tag, DEFAULT_TAG))) {
      cleanTags.unshift(DEFAULT_TAG);
    }
    return cleanTags;
  }

  function sortNotes(notes) {
    return [...notes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function createId() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
      return `note_${globalThis.crypto.randomUUID()}`;
    }
    return `note_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  function normalizeString(value) {
    return String(value || "").trim();
  }

  function normalizeNotionPageId(value) {
    return normalizeString(value).replace(/-/g, "");
  }

  function normalizeNotionTargetType(value) {
    return ["database", "data_source"].includes(value) ? value : "page";
  }

  function normalizeNotionSettings(settings) {
    return {
      token: normalizeString(settings?.token),
      targetType: normalizeNotionTargetType(settings?.targetType),
      parentPageId: normalizeNotionPageId(settings?.parentPageId),
      dataSourceId: normalizeNotionPageId(settings?.dataSourceId),
      databaseId: normalizeNotionPageId(settings?.databaseId)
    };
  }

  function normalizeNote(note) {
    const createdAt = new Date(note?.createdAt);
    return {
      id: normalizeString(note?.id) || createId(),
      text: normalizeString(note?.text),
      url: normalizeString(note?.url),
      title: normalizeString(note?.title) || "未命名網頁",
      createdAt: Number.isNaN(createdAt.getTime()) ? new Date().toISOString() : createdAt.toISOString(),
      tags: uniqueTags(note?.tags).length ? uniqueTags(note?.tags) : [DEFAULT_TAG],
      notionPageUrl: normalizeString(note?.notionPageUrl),
      notionSyncedAt: normalizeString(note?.notionSyncedAt)
    };
  }

  function normalizeDraft(draft) {
    const text = normalizeString(draft?.text);
    if (!text) {
      return null;
    }

    return {
      text,
      url: normalizeString(draft?.url),
      title: normalizeString(draft?.title) || "未命名網頁"
    };
  }

  function isSupportedUrl(url) {
    if (!url) {
      return false;
    }

    try {
      return ["http:", "https:"].includes(new URL(url).protocol);
    } catch {
      return false;
    }
  }

  async function getNotes() {
    const data = await storageGet({ [NOTES_KEY]: [] });
    const storedNotes = Array.isArray(data[NOTES_KEY]) ? data[NOTES_KEY] : [];
    return sortNotes(storedNotes.map(normalizeNote).filter((note) => note.text));
  }

  async function setNotes(notes) {
    const cleanNotes = (Array.isArray(notes) ? notes : [])
      .map(normalizeNote)
      .filter((note) => note.text);
    await storageSet({ [NOTES_KEY]: sortNotes(cleanNotes) });
  }

  async function getTags() {
    const data = await storageGet({ [TAGS_KEY]: [DEFAULT_TAG] });
    return ensureDefaultTag(Array.isArray(data[TAGS_KEY]) ? data[TAGS_KEY] : [DEFAULT_TAG]);
  }

  async function setTags(tags) {
    await storageSet({ [TAGS_KEY]: ensureDefaultTag(tags) });
  }

  async function addTags(tags) {
    const currentTags = await getTags();
    const nextTags = ensureDefaultTag([...currentTags, ...uniqueTags(tags)]);
    await setTags(nextTags);
    return nextTags;
  }

  async function getNotionSettings() {
    const data = await storageGet({ [NOTION_SETTINGS_KEY]: {} });
    return normalizeNotionSettings(data[NOTION_SETTINGS_KEY]);
  }

  async function setNotionSettings(settings) {
    const cleanSettings = normalizeNotionSettings(settings);
    await storageSet({ [NOTION_SETTINGS_KEY]: cleanSettings });
    return cleanSettings;
  }

  async function saveDraft(draft) {
    const cleanDraft = normalizeDraft(draft);
    if (!cleanDraft) {
      await clearDraft();
      return null;
    }
    await storageSet({ [DRAFT_KEY]: cleanDraft });
    return cleanDraft;
  }

  async function getDraft() {
    const data = await storageGet({ [DRAFT_KEY]: null });
    return normalizeDraft(data[DRAFT_KEY]);
  }

  async function clearDraft() {
    await storageRemove(DRAFT_KEY);
  }

  async function createNoteFromDraft(draft, tags) {
    const cleanDraft = normalizeDraft(draft);
    if (!cleanDraft) {
      throw new Error("沒有可儲存的摘錄。");
    }

    const cleanTags = uniqueTags(tags);
    const finalTags = cleanTags.length ? cleanTags : [DEFAULT_TAG];
    const note = {
      id: createId(),
      text: cleanDraft.text,
      url: cleanDraft.url,
      title: cleanDraft.title,
      createdAt: new Date().toISOString(),
      tags: finalTags
    };

    const notes = await getNotes();
    await setNotes([note, ...notes]);
    await addTags(finalTags);
    await clearDraft();
    return note;
  }

  async function deleteNote(noteId) {
    const notes = await getNotes();
    await setNotes(notes.filter((note) => note.id !== noteId));
  }

  async function updateNote(noteId, changes) {
    const notes = await getNotes();
    const nextNotes = notes.map((note) => (
      note.id === noteId ? normalizeNote({ ...note, ...changes }) : note
    ));
    await setNotes(nextNotes);
    return nextNotes.find((note) => note.id === noteId) || null;
  }

  function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return new Intl.DateTimeFormat("zh-TW", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function formatDateForFile(value = new Date()) {
    const date = new Date(value);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function buildMarkdown(notes) {
    const lines = [
      "# ClipNote Export",
      "",
      `Exported at: ${formatDateForFile()}`,
      ""
    ];

    for (const note of sortNotes(notes)) {
      lines.push(`## ${note.title || "未命名網頁"}`);
      lines.push("");
      lines.push(`> ${String(note.text || "").replace(/\n/g, "\n> ")}`);
      lines.push("");
      lines.push(`Source: ${note.url || ""}`);
      lines.push(`Tags: ${(note.tags || [DEFAULT_TAG]).join(", ")}`);
      lines.push(`Created At: ${formatDateTime(note.createdAt)}`);
      lines.push("");
    }

    return lines.join("\n");
  }

  function getNoteTags(note) {
    return (note.tags || [DEFAULT_TAG]).filter(Boolean);
  }

  function formatTagsForTitle(note) {
    return getNoteTags(note)
      .slice(0, 3)
      .map((tag) => `[${tag}]`)
      .join(" ");
  }

  function buildNotionPageTitle(note) {
    const tagPrefix = formatTagsForTitle(note);
    const title = note.title || "ClipNote";
    return tagPrefix ? `${tagPrefix} ${title}` : title;
  }

  function buildNotionTagHashtags(note) {
    return getNoteTags(note)
      .map((tag) => `#${String(tag).replace(/\s+/g, "_")}`)
      .join(" ");
  }

  function buildNotionMarkdown(note) {
    const tags = getNoteTags(note);
    const hashtags = buildNotionTagHashtags(note);
    const lines = [
      `Tags: ${tags.join(", ")}`,
      hashtags,
      "",
      "---",
      "",
      String(note.text || ""),
      "",
      "---",
      "",
      `Source: ${note.url || ""}`,
      `Created At: ${formatDateTime(note.createdAt)}`
    ];

    return lines.join("\n").slice(0, MAX_NOTION_MARKDOWN_LENGTH);
  }

  function truncateNotionRichText(value) {
    return String(value || "").slice(0, MAX_NOTION_RICH_TEXT_LENGTH);
  }

  function truncateNotionUrl(value) {
    const url = normalizeString(value).slice(0, MAX_NOTION_RICH_TEXT_LENGTH);
    return url || null;
  }

  function splitNotionRichText(value) {
    const text = String(value || "");
    const chunks = [];
    for (let index = 0; index < text.length; index += MAX_NOTION_RICH_TEXT_LENGTH) {
      chunks.push(text.slice(index, index + MAX_NOTION_RICH_TEXT_LENGTH));
    }
    return chunks.length ? chunks : [""];
  }

  function textRichText(value) {
    return [
      {
        type: "text",
        text: {
          content: truncateNotionRichText(value)
        }
      }
    ];
  }

  function buildNotionChildren(note) {
    const tags = getNoteTags(note);
    const children = [
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: textRichText(`Tags: ${tags.join(", ")}`)
        }
      },
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: textRichText(buildNotionTagHashtags(note))
        }
      }
    ];

    for (const chunk of splitNotionRichText(note.text)) {
      children.push({
        object: "block",
        type: "quote",
        quote: {
          rich_text: textRichText(chunk)
        }
      });
    }

    children.push(
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: textRichText(`Source: ${note.url || ""}`)
        }
      },
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: textRichText(`Created At: ${formatDateTime(note.createdAt)}`)
        }
      }
    );

    return children.slice(0, 100);
  }

  function buildNotionDataSourceProperties(note) {
    return {
      Name: {
        title: textRichText(note.title || "ClipNote")
      },
      Tags: {
        multi_select: getNoteTags(note)
          .slice(0, 100)
          .map((tag) => ({ name: truncateNotionRichText(tag) }))
      },
      Source: {
        url: truncateNotionUrl(note.url)
      },
      Created: {
        date: {
          start: note.createdAt
        }
      }
    };
  }

  globalThis.ClipNoteStore = {
    DEFAULT_TAG,
    addTags,
    buildMarkdown,
    buildNotionChildren,
    buildNotionDataSourceProperties,
    buildNotionMarkdown,
    buildNotionPageTitle,
    clearDraft,
    createNoteFromDraft,
    deleteNote,
    formatDateForFile,
    formatDateTime,
    getDraft,
    getNotionSettings,
    getNotes,
    getTags,
    isSupportedUrl,
    normalizeTag,
    sameTag,
    saveDraft,
    setNotionSettings,
    updateNote,
    uniqueTags
  };
})();
