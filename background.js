importScripts("storage.js");

const MENU_ID = "clipnote-save-selection";

function createContextMenu() {
  return new Promise((resolve) => {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: MENU_ID,
        title: "儲存到 ClipNote",
        contexts: ["selection"]
      }, () => {
        if (chrome.runtime.lastError) {
          console.warn("ClipNote menu setup failed:", chrome.runtime.lastError.message);
        }
        resolve();
      });
    });
  });
}

function openTagDialog() {
  return new Promise((resolve) => {
    chrome.windows.create({
      url: chrome.runtime.getURL("tag-dialog.html"),
      type: "popup",
      width: 460,
      height: 620,
      focused: true
    }, () => {
      if (chrome.runtime.lastError) {
        console.warn("ClipNote tag dialog failed:", chrome.runtime.lastError.message);
      }
      resolve();
    });
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await createContextMenu();
    await ClipNoteStore.addTags([ClipNoteStore.DEFAULT_TAG]);
  } catch (error) {
    console.warn("ClipNote install setup failed:", error);
  }
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) {
    return;
  }

  const text = String(info.selectionText || "").trim();
  if (!text) {
    return;
  }

  try {
    await ClipNoteStore.saveDraft({
      text,
      url: info.pageUrl || tab?.url || "",
      title: tab?.title || "未命名網頁"
    });
    await openTagDialog();
  } catch (error) {
    console.warn("ClipNote save selection failed:", error);
  }
});
