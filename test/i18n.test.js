const assert = require("node:assert/strict");
const { describe, it } = require("node:test");

const ClipNoteI18n = require("../i18n.js");

describe("ClipNoteI18n translations", () => {
  it("keeps English and Traditional Chinese keys in sync", () => {
    const zhKeys = Object.keys(ClipNoteI18n.translations["zh-Hant"]).sort();
    const enKeys = Object.keys(ClipNoteI18n.translations.en).sort();

    assert.deepEqual(enKeys, zhKeys);
  });

  it("formats translated strings with named placeholders", () => {
    assert.equal(
      ClipNoteI18n.t("popup.selectedCount", { count: 3 }, "en"),
      "3 selected"
    );
    assert.equal(
      ClipNoteI18n.t("popup.selectedCount", { count: 3 }, "zh-Hant"),
      "已選取 3 筆"
    );
  });
});
