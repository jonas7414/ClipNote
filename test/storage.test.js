const assert = require("node:assert/strict");
const { describe, it } = require("node:test");

const ClipNoteStore = require("../storage.js");

describe("ClipNoteStore tag utilities", () => {
  it("normalizes tags and removes case-insensitive duplicates", () => {
    assert.deepEqual(
      ClipNoteStore.uniqueTags([" Research ", "research", "", "Work"]),
      ["Research", "Work"]
    );
  });
});

describe("ClipNoteStore app settings", () => {
  it("normalizes AI prompt settings", () => {
    const settings = ClipNoteStore.normalizeAppSettings({
      aiSuggestionsEnabled: true,
      language: "en",
      aiSystemPrompt: "  system prompt  ",
      aiUserPromptTemplate: "\nuser prompt\n"
    });

    assert.equal(settings.aiSuggestionsEnabled, true);
    assert.equal(settings.language, "en");
    assert.equal(settings.aiSystemPrompt, "system prompt");
    assert.equal(settings.aiUserPromptTemplate, "user prompt");
    assert.match(ClipNoteStore.DEFAULT_AI_USER_PROMPT_TEMPLATE, /\{\{text\}\}/);
  });

  it("falls back to the default language for unsupported values", () => {
    const settings = ClipNoteStore.normalizeAppSettings({ language: "fr" });

    assert.equal(settings.language, ClipNoteStore.DEFAULT_LANGUAGE);
  });
});

describe("ClipNoteStore markdown export", () => {
  it("includes note text, source, tags, and created time", () => {
    const markdown = ClipNoteStore.buildMarkdown([
      {
        title: "Example",
        text: "Line one\nLine two",
        url: "https://example.com",
        tags: ["Research"],
        createdAt: "2026-06-16T00:00:00.000Z"
      }
    ]);

    assert.match(markdown, /## Example/);
    assert.match(markdown, /> Line one\n> Line two/);
    assert.match(markdown, /Source: https:\/\/example\.com/);
    assert.match(markdown, /Tags: Research/);
  });
});

describe("ClipNoteStore Notion ID parsing", () => {
  it("extracts page ids from Notion urls and plain ids", () => {
    assert.equal(
      ClipNoteStore.extractNotionId("https://www.notion.so/Workspace/Page-37d1177cde0380bbac2bf810d880c82a?pvs=4"),
      "37d1177cde0380bbac2bf810d880c82a"
    );
    assert.equal(
      ClipNoteStore.extractNotionId("37d1177c-de03-80bb-ac2b-f810d880c82a"),
      "37d1177cde0380bbac2bf810d880c82a"
    );
  });

  it("ignores Notion view ids in query strings", () => {
    assert.equal(
      ClipNoteStore.extractNotionId("https://app.notion.com/p/37d1177cde0380bbac2bf810d880c82a?v=37d1177cde0380f78a73000c6f4b7051"),
      "37d1177cde0380bbac2bf810d880c82a"
    );
  });
});

describe("ClipNoteStore Notion token parsing", () => {
  it("removes copied whitespace from Notion tokens", () => {
    assert.equal(
      ClipNoteStore.normalizeNotionToken("  ntn_abc\n123\t "),
      "ntn_abc123"
    );
  });
});

describe("ClipNoteStore Notion tag routes", () => {
  it("normalizes complete tag routes and removes duplicate tags", () => {
    const settings = ClipNoteStore.normalizeNotionSettings({
      tagRoutes: [
        {
          tag: " AI ",
          targetType: "page",
          targetId: "https://www.notion.so/AI-37d1177cde0380bbac2bf810d880c82a"
        },
        {
          tag: "ai",
          targetType: "database",
          targetId: "37d1177cde0380f78a73000c6f4b7051"
        },
        {
          tag: "Work",
          targetType: "database",
          databaseId: "37d1177c-de03-80bb-ac2b-f810d880c82b"
        },
        {
          tag: "Missing target",
          targetType: "page"
        }
      ]
    });

    assert.deepEqual(settings.tagRoutes, [
      {
        tag: "AI",
        targetType: "page",
        parentPageId: "37d1177cde0380bbac2bf810d880c82a",
        dataSourceId: "",
        databaseId: ""
      },
      {
        tag: "Work",
        targetType: "database",
        parentPageId: "",
        dataSourceId: "",
        databaseId: "37d1177cde0380bbac2bf810d880c82b"
      }
    ]);
  });

  it("matches the first note tag with a configured Notion route", () => {
    const route = ClipNoteStore.getMatchingNotionTagRoute(
      { tags: ["Research", "AI"] },
      {
        tagRoutes: [
          { tag: "AI", targetType: "page", parentPageId: "a" },
          { tag: "Research", targetType: "page", parentPageId: "b" }
        ]
      }
    );

    assert.equal(route.tag, "Research");
  });
});

describe("ClipNoteStore Notion children", () => {
  it("keeps all rich text chunks for long notes", () => {
    const longText = "a".repeat(202000);
    const children = ClipNoteStore.buildNotionChildren({
      title: "Long note",
      text: longText,
      url: "https://example.com",
      tags: ["Research"],
      createdAt: "2026-06-16T00:00:00.000Z"
    });

    const quoteBlocks = children.filter((child) => child.type === "quote");

    assert.equal(quoteBlocks.length, 101);
    assert.equal(children.length, 105);
    assert.equal(
      quoteBlocks.map((block) => block.quote.rich_text[0].text.content.length)
        .reduce((sum, length) => sum + length, 0),
      longText.length
    );
  });
});
