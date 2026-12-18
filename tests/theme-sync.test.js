const test = require("node:test");
const assert = require("node:assert/strict");
const presets = require("../theme-presets.js");
const themeSync = require("../theme-sync.js");

const settings = {
  activeThemeId: "smpp-smpp",
  accentColor: null,
  contrastColor: "auto"
};

test("all bundled Smartschool++ presets satisfy the shared schema", () => {
  assert.equal(presets.length, 70);
  assert.equal(new Set(presets.map((theme) => theme.id)).size, presets.length);
  const bundle = themeSync.createBundle(presets, settings);
  assert.equal(bundle.themes.length, presets.length);
  assert.equal(bundle.themes.find((theme) => theme.id === "smpp-smpp").displayName, "Smartschool++");
});

test("theme bundles round-trip only compatible appearance settings", () => {
  const bundle = themeSync.createBundle(
    [{ id: "pelckmans-default", displayName: "Default", cssProperties: {} }, ...presets],
    settings
  );
  const imported = themeSync.validateBundle(JSON.stringify(bundle));
  assert.deepEqual(imported, bundle);
  assert.equal(imported.settings.activeThemeId, settings.activeThemeId);
  assert.equal(imported.themes.some((theme) => theme.id === "pelckmans-default"), false);
});

test("imports reject invalid palette values, duplicate IDs, and unsupported settings", () => {
  const valid = themeSync.createBundle(presets.slice(0, 1), {
    activeThemeId: null,
    accentColor: "#123456",
    contrastColor: "white"
  });

  assert.throws(
    () => themeSync.validateBundle({ ...valid, themes: [{ ...valid.themes[0], cssProperties: { "--color-accent": "url(https://evil)" } }] }),
    /ongeldig|dubbele/i
  );
  assert.throws(
    () => themeSync.validateBundle({ ...valid, themes: [valid.themes[0], valid.themes[0]] }),
    /dubbele/i
  );
  assert.throws(
    () => themeSync.validateBundle({ ...valid, settings: { ...valid.settings, accentColor: "red" } }),
    /instellingen/i
  );
  assert.throws(() => themeSync.validateBundle("{"), /geldige JSON/i);
});

test("theme merging replaces matching IDs and preserves unrelated themes", () => {
  const existing = [{ id: "custom", displayName: "Old", cssProperties: { "--color-accent": "#111111" } }];
  const incoming = [
    { id: "custom", displayName: "Updated", cssProperties: { "--color-accent": "#222222" } },
    { id: "second", displayName: "Second", cssProperties: { "--color-accent": "#333333" } }
  ];
  const merged = themeSync.mergeThemes(existing, incoming);
  assert.deepEqual(merged.map((theme) => theme.id), ["custom", "second"]);
  assert.equal(merged[0].displayName, "Updated");
  assert.equal(merged[0].cssProperties["--color-accent"], "#222222");
});

test("oversized JSON imports are rejected before parsing", () => {
  assert.throws(() => themeSync.validateBundle(" ".repeat(256 * 1024 + 1)), /te groot/i);
});
