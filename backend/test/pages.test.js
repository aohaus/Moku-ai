// Checks on the game pages at the repo root (not the backend itself).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");

// "🦉 Moku Series ▶" (#hub-link, SPEC.md §4) goes to the game list (hub.html),
// not index.html: for someone logged in that is the "Welcome back" entrance
// page, which felt like landing on a title screen (2026-11-21).
test("pages: every #hub-link goes to hub.html", () => {
  const wrong = [];
  for (const file of fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"))) {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    for (const m of html.matchAll(/<a\b[^>]*\bid="hub-link"[^>]*>/g)) {
      const href = /\bhref="([^"]*)"/.exec(m[0]);
      if (!href || href[1] !== "hub.html") wrong.push(`${file}: ${m[0]}`);
    }
  }
  assert.deepEqual(wrong, []);
});

// Offline mode (SPEC.md §16): sw.js reads the pack that moku-account.js
// fills, so both must use the same cache name.
test("pages: the offline pack has the same cache name in sw.js and moku-account.js", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const account = fs.readFileSync(path.join(ROOT, "shared", "moku-account.js"), "utf8");
  const name = (text) => (/OFFLINE_CACHE\s*=\s*'([^']+)'/.exec(text) || [])[1];
  assert.ok(name(sw), "sw.js has OFFLINE_CACHE");
  assert.equal(name(account), name(sw));
});

test("pages: sw.js and moku-account.js use the same Offline Mode markers", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const account = fs.readFileSync(path.join(ROOT, "shared", "moku-account.js"), "utf8");
  for (const marker of ["__moku-offline-pack__", "__moku-offline-mode__"]) {
    assert.ok(sw.includes(marker), `sw.js has ${marker}`);
    assert.ok(account.includes(marker), `moku-account.js has ${marker}`);
  }
  // moku-gate.js and moku-errors.js read the switch from the same localStorage key.
  for (const f of ["shared/moku-account.js", "shared/moku-gate.js", "shared/moku-errors.js"]) {
    assert.ok(fs.readFileSync(path.join(ROOT, f), "utf8").includes("mokuhub:offline-mode"), `${f} reads mokuhub:offline-mode`);
  }
});

// The double-line frame around title screens (#title-frame) is hidden on every
// game (2026-11-26, a parent asked). The Classic pages stay frozen as they were.
test("pages: #title-frame is hidden on every game except the Classic pages", () => {
  const shown = [];
  for (const file of fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && !f.endsWith("-classic.html"))) {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    if (!html.includes('id="title-frame"')) continue;
    if (!/#title-frame\s*\{\s*display:\s*none\s*!important;?\s*\}/.test(html)) shown.push(file);
  }
  assert.deepEqual(shown, []);
});

// The top-right link says "🦉 Home ▶" (2026-11-26, a parent asked; it was
// "🦉 Moku Series ▶"). The Classic pages stay frozen as they were.
test("pages: #hub-link says Home on every game except the Classic pages", () => {
  const old = [];
  for (const file of fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && !f.endsWith("-classic.html"))) {
    if (fs.readFileSync(path.join(ROOT, file), "utf8").includes("Moku Series ▶")) old.push(file);
  }
  assert.deepEqual(old, []);
});

// "🎉 Just Arrived!" on the hub (SPEC.md §7): a new title shows there for 7 days
// from CATALOG[].arrived (or the day of opensAt). A title that still has its NEW
// badge must say when it arrived, or it never shows up there (2026-11-26).
const BEFORE_ARRIVED = ["mfg", "mfr", "mw6", "mbr", "mch", "mwr", "mdp", "mml", "ceo"];
// Older titles that got NEW back for new content, not a new arrival: they must
// not show in "Just Arrived" as a new game (Moku Rhythm Cafe's Christmas songs,
// 2026-12-17). A big new mode should use CATALOG[].news instead (SPEC.md §7).
const NEW_CONTENT = ["mrc"];
test("pages: every NEW title in the hub CATALOG has arrived or opensAt", () => {
  const hub = fs.readFileSync(path.join(ROOT, "hub.html"), "utf8");
  const missing = [];
  for (const m of hub.matchAll(/^\s{4}(\w+):\s*\{ name: [^\n]*newUntil: '(\d{4}-\d{2}-\d{2})'[^\n]*$/gm)) {
    if (BEFORE_ARRIVED.includes(m[1])) continue; // titles from before the rule
    if (NEW_CONTENT.includes(m[1])) continue; // old title, NEW for new content
    if (!/\barrived: '\d{4}-\d{2}-\d{2}'|\bopensAt:/.test(m[0])) missing.push(m[1]);
  }
  assert.deepEqual(missing, []);
});

// The series used to live at aohaus.github.io/Moku/. Links there land on the
// old copy (Angry Mokumoku's all-clear share text pointed there, 2026-12-03).
// Share the public address instead (SPEC.md §11 Share Moku Series).
test("pages: no link goes back to the old aohaus.github.io/Moku/ site", () => {
  const wrong = [];
  const files = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"))
    .concat(fs.readdirSync(path.join(ROOT, "shared")).filter((f) => f.endsWith(".js")).map((f) => "shared/" + f));
  for (const file of files) {
    const text = fs.readFileSync(path.join(ROOT, file), "utf8");
    text.split("\n").forEach((line, i) => {
      if (/github\.io\/Moku(\/|["'`])/i.test(line)) wrong.push(`${file}:${i + 1}`);
    });
  }
  assert.deepEqual(wrong, []);
});

// The sound on/off switch was removed from every game on 2026-12-04
// (players use the device volume). Moku Watch 6 Lazy keeps its Sound setting
// because it is part of the watch's own Settings app. Classic pages are frozen.
test("pages: no game has a sound on/off switch (except Moku Watch 6 Lazy)", () => {
  const wrong = [];
  const keep = new Set(["moku-watch-6-lazy.html", "admin.html"]);
  for (const file of fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && !keep.has(f) && !f.includes("-classic"))) {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    const hits = html.match(/aria-label="(?:Toggle )?Sound"|title="Toggle Sound"|Sound: (?:On|ON)|Audio: ON|id="(?:soundBtn|soundToggleBtn|btnSound|btnSoundToggle|btnMuteInGame|mSound)"|data-action="sound"/g);
    if (hits) wrong.push(`${file}: ${[...new Set(hits)].join(", ")}`);
  }
  assert.deepEqual(wrong, []);
});

// Moku Wrap (event-moku-wrap.html, backend/src/wrap.js) keeps its own lists of
// the games. A new game in the hub CATALOG must be in both, or its plays are lost.
test("pages: every hub game is known to Moku Wrap (page NAMES and wrap.js)", () => {
  const hub = fs.readFileSync(path.join(ROOT, "hub.html"), "utf8");
  const page = fs.readFileSync(path.join(ROOT, "event-moku-wrap.html"), "utf8");
  const { gameOfKey } = require("../src/wrap");
  const missing = [];
  for (const m of hub.matchAll(/^\s{4}(\w+):\s*\{ name: [^\n]*?gameId: '([a-z0-9-]+)'/gm)) {
    if (!page.includes(`'${m[2]}': [`)) missing.push(`event-moku-wrap.html NAMES: ${m[2]}`);
    if (gameOfKey(`moku:${m[2]}:progress`) !== m[2]) missing.push(`wrap.js: ${m[2]}`);
    if (gameOfKey(`moku:played:${m[1]}`) !== m[2]) missing.push(`wrap.js CARD_GAMES: ${m[1]}`);
  }
  assert.deepEqual(missing, []);
});
