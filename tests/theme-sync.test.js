const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const presets = require("../theme-presets.js");
const themeSync = require("../theme-sync.js");
const themeCss = fs.readFileSync(path.join(__dirname, "..", "theme.css"), "utf8");

const settings = {
  activeThemeId: "smpp-smpp",
  accentColor: null,
  contrastColor: "auto"
};

test("all bundled Smartschool++ presets satisfy the shared schema", () => {
  assert.equal(presets.length, 70);
  assert.equal(new Set(presets.map((theme) => theme.id)).size, presets.length);
  presets.forEach((theme) => {
    const palette = themeSync.getPaletteVariables(theme);
    [
      "--pplus-page-background",
      "--pplus-surface-background",
      "--pplus-elevated-background",
      "--pplus-border-color",
      "--pplus-text-color"
    ].forEach((property) => {
      assert.ok(palette[property], `${theme.id} is missing ${property}`);
    });
  });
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

test("Smartschool themes map backgrounds, surfaces, borders, text, and overlays", () => {
  const theme = presets.find((item) => item.id === "smpp-smpp");
  assert.deepEqual(themeSync.getPaletteVariables(theme), {
    "--pplus-page-background": "#22265d",
    "--pplus-surface-background": "#303582",
    "--pplus-elevated-background": "#3e44a7",
    "--pplus-border-color": "#4a4fad",
    "--pplus-sidebar-background": "#1717301a",
    "--pplus-overlay-background": "#1717304d",
    "--pplus-text-color": "#eeefff",
    "--pplus-secondary-text-color": "#eeefff"
  });

  const values = new Map();
  const root = {
    style: {
      setProperty: (name, value) => values.set(name, value),
      removeProperty: (name) => values.delete(name)
    },
    dataset: {}
  };
  root.style.setProperty("--pplus-accent", "#123456");
  themeSync.applyPalette(root, theme);
  assert.equal(root.dataset.pplusThemePalette, "true");
  assert.equal(values.get("--pplus-page-background"), "#22265d");
  assert.equal(values.get("--pplus-text-color"), "#eeefff");

  themeSync.applyPalette(root, { id: "pelckmans-default", cssProperties: {} });
  assert.equal(root.dataset.pplusThemePalette, undefined);
  assert.equal(values.size, 1);
  assert.equal(values.get("--pplus-accent"), "#123456");
});

test("portal content surfaces paint the active theme backgrounds", () => {
  assert.match(
    themeCss,
    /html\[data-pplus-theme-palette="true"\]\s+\.content-body\s*\{[^}]*background-color:\s*var\(--pplus-page-background,\s*transparent\)\s*!important;/s
  );
  assert.match(
    themeCss,
    /html\[data-pplus-theme-palette="true"\]\s+\.content-header,\s*html\[data-pplus-theme-palette="true"\]\s+\.content-footer\s*\{[^}]*background-color:\s*var\(\s*--pplus-surface-background,\s*var\(--pplus-page-background,\s*transparent\)\s*\)\s*!important;/s
  );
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
