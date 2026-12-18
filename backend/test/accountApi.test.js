// Run: node --test backend/test   (no AWS needed — uses the in-memory store)
const test = require("node:test");
const assert = require("node:assert/strict");
const { createAccountApi } = require("../src/accountApi");
const { createMemoryStore } = require("../src/memoryStore");
const token = require("../src/token");
const { createFakePasskey } = require("./fakePasskey");

const SECRET = "test-secret-test-secret-test-secret-00";
const ADMIN_PASS = "owls sip tea at dusk";

function setup({ maxUsers = 100, restampBudgetMs } = {}) {
  let clock = Date.parse("2026-10-24T00:00:00Z");
  const store = createMemoryStore();
  const api = createAccountApi(store, {
    authSecret: SECRET,
    inviteCode: "owl-invite",
    maxUsers,
    now: () => clock,
    restampBudgetMs,
    passkeyOrigins: ["https://dechatgpt.com", "https://aohaus.github.io"],
  });
  const call = async (method, path, body, tok, origin = "https://dechatgpt.com") => {
    const [rawPath, qs] = path.split("?");
    const res = await api({
      requestContext: { http: { method } },
      rawPath,
      queryStringParameters: qs ? Object.fromEntries(new URLSearchParams(qs)) : undefined,
      headers: { "user-agent": "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)", origin, ...(tok ? { authorization: `Bearer ${tok}` } : {}) },
      body: body ? JSON.stringify(body) : "",
    });
    return { status: res.statusCode, body: JSON.parse(res.body) };
  };
  const register = (loginId, pin = "258094", extra = {}) =>
    call("POST", "/auth/register", { inviteCode: "owl-invite", loginId, pin, displayName: "Aoi", ...extra });
  // Like scripts/accounts.js create-admin.
  const makeAdmin = async (loginId = "admin", pin = "881047") => {
    await store.createUser(
      { loginId, uid: "ad" + loginId.padEnd(14, "0"), displayName: "Admin", role: "admin",
        pinHash: await require("../src/pin").hashPin(pin), tv: 1, failCount: 0, lockedUntil: 0,
        passHash: await require("../src/pin").hashPin(ADMIN_PASS), passVer: 1,
        lastSeenAt: 0, createdAt: new Date(clock).toISOString() },
      0,
      { uncounted: true }
    );
    // The admin page's token (passphrase + passkey), not the hub's (PIN).
    return adminLogin(loginId);
  };
  // admin.html: passphrase, then Face ID (made the first time).
  const adminKey = createFakePasskey();
  const adminLogin = async (loginId = "admin", passphrase = ADMIN_PASS) => {
    const step = await call("POST", "/auth/admin-login", { loginId, passphrase });
    if (step.status !== 200) return undefined;
    const { mode, options } = step.body.passkey;
    const credential = mode === "setup" ? adminKey.create(options) : adminKey.get(options);
    const res = await call("POST", "/auth/admin-login/passkey", { credential });
    return res.body.token;
  };
  return { call, register, makeAdmin, adminLogin, adminKey, store, advance: (ms) => (clock += ms) };
}

test("register → login → me", async () => {
  const { call, register } = setup();
  const r = await register("Aoi_01");
  assert.equal(r.status, 201);
  assert.equal(r.body.user.loginId, "aoi_01");
  assert.match(r.body.user.tag, /^u[0-9a-f]{5}$/);

  const l = await call("POST", "/auth/login", { loginId: "AOI_01", pin: "258094" });
  assert.equal(l.status, 200);
  const me = await call("GET", "/auth/me", null, l.body.token);
  assert.deepEqual(me.body.user, r.body.user);
});

test("sign-up needs the invite code, a free ID and room", async () => {
  const { register } = setup({ maxUsers: 2 });
  assert.equal((await register("aoi", "258094", { inviteCode: "nope" })).body.error, "bad_invite");
  assert.equal((await register("aoi", "111111")).body.error, "weak_pin");
  assert.equal((await register("aoi", "123456")).body.error, "weak_pin");
  assert.equal((await register("a")).body.error, "invalid_login_id");
  assert.equal((await register("aoi")).status, 201);
  assert.equal((await register("AOI")).body.error, "id_taken");
  assert.equal((await register("ren")).status, 201);
  assert.equal((await register("mio")).body.error, "full");
});

test("display name is cleaned for leaderboards", async () => {
  const { register } = setup();
  const r = await register("aoi", "258094", { displayName: "  A#o*i|/\\ the great owl " });
  assert.equal(r.body.user.displayName, "Aoi the grea");
});

test("wrong PINs lock the account, and the lock expires", async () => {
  const { call, register, advance } = setup();
  await register("aoi");
  for (let i = 0; i < 4; i++) {
    assert.equal((await call("POST", "/auth/login", { loginId: "aoi", pin: "9999" })).status, 401);
  }
  const fifth = await call("POST", "/auth/login", { loginId: "aoi", pin: "9999" });
  assert.equal(fifth.body.error, "locked");
  assert.equal(fifth.body.retryAfterSec, 15 * 60);
  // Even the right PIN is refused while locked.
  assert.equal((await call("POST", "/auth/login", { loginId: "aoi", pin: "258094" })).body.error, "locked");
  advance(15 * 60 * 1000 + 1);
  assert.equal((await call("POST", "/auth/login", { loginId: "aoi", pin: "258094" })).status, 200);
});

test("unknown ID and wrong PIN look the same", async () => {
  const { call, register } = setup();
  await register("aoi");
  const a = await call("POST", "/auth/login", { loginId: "nobody", pin: "258094" });
  const b = await call("POST", "/auth/login", { loginId: "aoi", pin: "0000" });
  assert.deepEqual(a, b);
});

test("cloud save uses revisions to catch conflicts", async () => {
  const { call, register } = setup();
  const tok = (await register("aoi")).body.token;
  assert.deepEqual((await call("GET", "/save", null, tok)).body, { save: null });

  const p1 = await call("PUT", "/save", { data: { "moku:x": "1" }, baseRev: 0, device: "iPad" }, tok);
  assert.equal(p1.body.rev, 1);
  const p2 = await call("PUT", "/save", { data: { "moku:x": "2" }, baseRev: 1 }, tok);
  assert.equal(p2.body.rev, 2);
  // A device still on rev 1 must not overwrite rev 2.
  const stale = await call("PUT", "/save", { data: { "moku:x": "old" }, baseRev: 1 }, tok);
  assert.equal(stale.status, 409);
  assert.equal(stale.body.rev, 2);

  const g = await call("GET", "/save", null, tok);
  assert.deepEqual(g.body.save.data, { "moku:x": "2" });
  assert.equal(g.body.save.rev, 2);

  assert.equal((await call("PUT", "/save", { data: { k: 5 }, baseRev: 2 }, tok)).status, 400);
  const big = { k: "x".repeat(301 * 1024) };
  assert.equal((await call("PUT", "/save", { data: big, baseRev: 2 }, tok)).status, 413);
});

test("save endpoints need a valid token", async () => {
  const { call, register } = setup();
  const tok = (await register("aoi")).body.token;
  assert.equal((await call("GET", "/save")).status, 401);
  assert.equal((await call("GET", "/save", null, tok + "x")).status, 401);
  const forged = token.sign({ lid: "aoi", uid: "x", name: "Aoi", tv: 1 }, "another-secret-another-secret-0000");
  assert.equal((await call("GET", "/save", null, forged)).status, 401);
});

test("changing the PIN logs out other devices", async () => {
  const { call, register } = setup();
  const oldTok = (await register("aoi")).body.token;
  const bad = await call("POST", "/auth/pin", { currentPin: "0000", newPin: "482619" }, oldTok);
  assert.equal(bad.status, 401);
  const ok = await call("POST", "/auth/pin", { currentPin: "258094", newPin: "482619" }, oldTok);
  assert.equal(ok.status, 200);
  assert.equal((await call("GET", "/auth/me", null, oldTok)).status, 401);
  assert.equal((await call("GET", "/auth/me", null, ok.body.token)).status, 200);
  assert.equal((await call("POST", "/auth/login", { loginId: "aoi", pin: "482619" })).status, 200);
});

test("tokens expire", () => {
  const t0 = Date.now();
  const t = token.sign({ lid: "aoi" }, SECRET, t0);
  assert.equal(token.verify(t, SECRET, t0 + 1000).lid, "aoi");
  assert.equal(token.verify(t, SECRET, t0 + (token.TOKEN_TTL_SEC + 1) * 1000), null);
});

test("players list: public names only, newest first, online within 5 min", async () => {
  const { call, register, advance } = setup();
  const aoi = (await register("aoi", "258094", { displayName: "Aoi" })).body.token;
  advance(10 * 60 * 1000);
  const ren = (await register("ren", "482619", { displayName: "Ren" })).body.token;

  assert.equal((await call("GET", "/players")).status, 401);
  const res = await call("GET", "/players", null, ren);
  assert.equal(res.status, 200);
  const humans = res.body.players.filter((p) => !p.alley);   // Moku Alley's CPU friends have their own test
  const [first, second] = humans;
  assert.equal(first.displayName, "Ren");
  assert.equal(first.you, true);
  assert.equal(first.online, true);
  assert.equal(second.displayName, "Aoi");
  assert.equal(second.online, false); // last seen 10 min ago
  assert.equal(second.you, false);
  for (const p of humans) {
    assert.deepEqual(Object.keys(p).sort(), ["card", "displayName", "lastSeenAt", "online", "tag", "you"]);
    assert.equal(p.card, null);
  }

  // Any authenticated call counts as being seen.
  await call("GET", "/auth/me", null, aoi);
  const again = (await call("GET", "/players", null, ren)).body.players.filter((p) => !p.alley);
  assert.equal(again[0].displayName, "Aoi");
  assert.equal(again[0].online, true);
});

test("players list: Hollow cards from PUT /save, cleaned", async () => {
  const { call, register } = setup();
  const aoi = (await register("aoi", "258094", { displayName: "Aoi" })).body.token;
  const ren = (await register("ren", "482619", { displayName: "Ren" })).body.token;
  const card = {
    level: 4,
    outfit: { head: "wizard-hat", mood: "mood-cookie-eyes", face: "<script>", neck: 7, bg: "bg-japan", extra: "x" },
    highlights: [
      { icon: "🍀", title: "Luckiest Steps", value: "8 in a row", game: "moku-bridge" },
      { title: "", value: "no title" },
      { title: "A very long title that keeps going and going", value: "v", game: "NOT OK" },
      { title: "3", value: "x" }, { title: "4", value: "x" }, { title: "5", value: "x" },
    ],
    plays: { "moku-drop": 12, "moku-chess": 3.4, "NOT OK": 5, "moyomoyo": "9", "moku-fight": -1 },
    records: { "moku-drop": 8200, "moku-watch-6-lazy": 87.6, "NOT OK": 5, "moyomoyo": "900", "moku-fight": -2, "mk-mobile": 0, "angry-mokumoku": 5e12 },
  };
  assert.equal((await call("PUT", "/save", { data: { "moku:x": "1" }, baseRev: 0, card }, aoi)).status, 200);
  const got = (await call("GET", "/players", null, ren)).body.players.find((p) => p.displayName === "Aoi").card;
  assert.equal(got.level, 4);
  assert.deepEqual(got.outfit, { head: "wizard-hat", mood: "mood-cookie-eyes", bg: "bg-japan" });
  assert.equal(got.highlights.length, 3); // 4 kept, the one without a title dropped
  assert.deepEqual(got.highlights[0], { icon: "🍀", title: "Luckiest Steps", value: "8 in a row", game: "moku-bridge" });
  assert.equal(got.highlights[1].title.length, 32);
  assert.equal(got.highlights[1].game, "");
  assert.deepEqual(got.plays, { "moku-drop": 12, "moku-chess": 3 });
  assert.deepEqual(got.records, { "moku-drop": 8200, "moku-watch-6-lazy": 88, "angry-mokumoku": 1e9 });
  assert.ok(got.updatedAt);

  // A save without a card (game pages) keeps the last card.
  assert.equal((await call("PUT", "/save", { data: { "moku:x": "2" }, baseRev: 1 }, aoi)).status, 200);
  const kept = (await call("GET", "/players", null, ren)).body.players.find((p) => p.displayName === "Aoi").card;
  assert.equal(kept.outfit.head, "wizard-hat");
});

test("the server keeps an exact copy of the shared meaning network", () => {
  const fs = require("fs");
  const path = require("path");
  const shared = fs.readFileSync(path.join(__dirname, "../../shared/moku-ontology.js"), "utf8");
  const vendor = fs.readFileSync(path.join(__dirname, "../src/vendor/moku-ontology.js"), "utf8");
  assert.ok(shared === vendor, "backend/src/vendor/moku-ontology.js differs: cp shared/moku-ontology.js backend/src/vendor/");
});

test("players/kin: Birds Like You and one surprise, from public cards only", async () => {
  const { call, register, makeAdmin } = setup();
  const save = (tok, card) => call("PUT", "/save", { data: { "moku:x": "1" }, baseRev: 0, card }, tok);
  const me = (await register("ren", "482619", { displayName: "Ren" })).body.token;
  assert.equal((await call("GET", "/players/kin")).status, 401);

  // no card yet: nothing to compare
  const empty = await call("GET", "/players/kin", null, me);
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body.kin, []);
  assert.equal(empty.body.surprise, null);
  assert.equal(empty.body.me.spirit, "");

  await save(me, { records: { "moku-chess": 5 } });
  const sora = (await register("sora", "482619", { displayName: "Sora" })).body.token;
  await save(sora, { records: { "moku-chess": 2, "moku-drop": 900 } });           // same game
  const aoi = (await register("aoi", "482619", { displayName: "Aoi" })).body.token;
  await save(aoi, { records: { "moku-fishing": 40 } });                           // different game, same patience
  const kai = (await register("kai", "482619", { displayName: "Kai" })).body.token;
  await save(kai, { records: { "moku-kart": 6 } });                               // nothing in common
  await register("mio", "482619", { displayName: "Mio" });                          // no card
  await save(await makeAdmin(), { records: { "moku-chess": 9 } });                // admins never show up

  const r = (await call("GET", "/players/kin", null, me)).body;
  assert.equal(r.me.spirit, "thinker");
  assert.match(r.me.text, /Quiet Thinkers/);
  assert.equal(r.surprise.displayName, "Aoi");
  assert.deepEqual(r.surprise.sharedGames, []);
  assert.match(r.surprise.link.text, /Patien/);
  assert.deepEqual(r.kin.map((p) => p.displayName), ["Sora"]);
  assert.deepEqual(r.kin[0].sharedGames, ["moku-chess"]);
  assert.ok(r.kin[0].score > r.surprise.score);
  for (const p of [...r.kin, r.surprise]) {
    assert.deepEqual(Object.keys(p).sort(), ["displayName", "link", "online", "score", "sharedGames", "tag"]);
    assert.match(p.tag, /^u[0-9a-f]{5}$/);
  }
  assert.ok(!JSON.stringify(r).includes("aoi\""), "never a Player ID");
});

test("admin: only the admin role gets in; kids can't take reserved IDs", async () => {
  const { call, register, makeAdmin } = setup({ maxUsers: 1 });
  const admin = await makeAdmin("admin", "881047");
  assert.ok(admin);
  assert.equal((await call("GET", "/auth/me", null, admin)).body.user.admin, true);

  // The admin doesn't use up a player slot.
  const kid = (await register("aoi")).body.token;
  assert.equal((await call("GET", "/admin/users", null, kid)).status, 403);
  assert.equal((await call("GET", "/admin/users")).status, 401);
  assert.equal((await register("Admin", "258094", { inviteCode: "owl-invite" })).body.error, "id_taken");

  const list = (await call("GET", "/admin/users", null, admin)).body;
  assert.equal(list.count, 1);
  assert.equal(list.maxUsers, 1);
  assert.deepEqual(list.users.map((u) => [u.loginId, u.admin]), [["admin", true], ["aoi", false]]);
  assert.ok(!JSON.stringify(list).includes("pinHash"));

  // Hidden from the kids' Players list.
  const players = (await call("GET", "/players", null, kid)).body.players.filter((p) => !p.alley);
  assert.deepEqual(players.map((p) => p.displayName), ["Aoi"]);
});

test("admin: add, rename, change PIN, unlock and delete a player", async () => {
  const { call, register, makeAdmin } = setup();
  const admin = await makeAdmin();
  const created = await call("POST", "/admin/users", { loginId: "ren", displayName: "Ren", pin: "482619" }, admin);
  assert.equal(created.status, 201);
  assert.equal(created.body.user.loginId, "ren");
  assert.equal((await call("POST", "/admin/users", { loginId: "ren", pin: "482619" }, admin)).body.error, "id_taken");
  assert.equal((await call("POST", "/admin/users", { loginId: "mio", pin: "111111" }, admin)).body.error, "weak_pin");

  const aoi = (await register("aoi")).body.token;
  await call("PUT", "/save", { data: { "moku:x": "1" }, baseRev: 0 }, aoi);

  // Rename only: the player stays logged in and gets a fresh token with the new name.
  const renamed = await call("PATCH", "/admin/users/aoi", { displayName: "Aoi-chan" }, admin);
  assert.equal(renamed.body.user.displayName, "Aoi-chan");
  const me = await call("GET", "/auth/me", null, aoi);
  assert.equal(me.status, 200);
  assert.equal(token.verify(me.body.token, SECRET).name, "Aoi-chan");

  // New Player ID: account and cloud save move; old devices are logged out.
  const moved = await call("PATCH", "/admin/users/aoi", { loginId: "AOI2" }, admin);
  assert.equal(moved.body.user.loginId, "aoi2");
  assert.equal(moved.body.user.save.rev, 1);
  assert.equal((await call("GET", "/auth/me", null, aoi)).status, 401);
  assert.equal((await call("PATCH", "/admin/users/aoi2", { loginId: "ren" }, admin)).body.error, "id_taken");
  assert.equal((await call("PATCH", "/admin/users/aoi2", { loginId: "admin" }, admin)).body.error, "id_taken");
  assert.equal((await call("PATCH", "/admin/users/nobody", { unlock: true }, admin)).status, 404);

  // Locked out by wrong PINs → admin unlocks; then sets a new PIN.
  for (let i = 0; i < 5; i++) await call("POST", "/auth/login", { loginId: "aoi2", pin: "9999" });
  const locked = (await call("GET", "/admin/users", null, admin)).body.users.find((u) => u.loginId === "aoi2");
  assert.ok(locked.lockedUntil);
  await call("PATCH", "/admin/users/aoi2", { unlock: true }, admin);
  assert.equal((await call("POST", "/auth/login", { loginId: "aoi2", pin: "258094" })).status, 200);
  await call("PATCH", "/admin/users/aoi2", { pin: "369147" }, admin);
  assert.equal((await call("POST", "/auth/login", { loginId: "aoi2", pin: "369147" })).status, 200);

  // Delete (account + save); the admin can't delete themselves.
  assert.equal((await call("DELETE", "/admin/users/admin", null, admin)).body.error, "cannot_delete_self");
  assert.equal((await call("DELETE", "/admin/users/aoi2", null, admin)).status, 200);
  assert.equal((await call("POST", "/auth/login", { loginId: "aoi2", pin: "369147" })).status, 401);
  assert.equal((await call("DELETE", "/admin/users/aoi2", null, admin)).status, 404);
});

test("access log: logins, play (changed save keys), settings changes — never PINs", async () => {
  const { call, register, makeAdmin, advance } = setup();
  const admin = await makeAdmin();
  const aoi = (await register("aoi")).body.token;
  await call("POST", "/auth/login", { loginId: "aoi", pin: "9999" });
  await call("POST", "/auth/login", { loginId: "nobody", pin: "258094" });
  await call("POST", "/auth/login", { loginId: "aoi", pin: "258094" });
  advance(1000);
  await call("PUT", "/save", { data: { "moku:moku-fight:progress": "{}", "moku:stats:streak": "1" }, baseRev: 0, device: "iPad" }, aoi);
  // Only the sync stamp changed → not a "play".
  await call("PUT", "/save", { data: { "moku:moku-fight:progress": "{}", "moku:stats:streak": "1", "moku:meta:saved-at": "{}" }, baseRev: 1 }, aoi);
  advance(1000);
  assert.equal((await call("GET", "/admin/logs", null, aoi)).status, 403);
  await call("POST", "/auth/pin", { currentPin: "258094", newPin: "482619" }, aoi);
  await call("PATCH", "/admin/users/aoi", { displayName: "Aoi-chan", pin: "369147" }, admin);

  const { logs } = (await call("GET", "/admin/logs?days=1", null, admin)).body;
  const types = logs.map((l) => l.type);
  assert.deepEqual(types.filter((t) => t !== "login").slice(0, 6),
    ["admin_update", "pin_change", "play", "login_failed", "login_failed", "register"]);
  const play = logs.find((l) => l.type === "play");
  assert.deepEqual(play.detail.keys, ["moku:moku-fight:progress"]);
  assert.equal(play.device, "iPad");
  assert.equal(logs.find((l) => l.type === "register").device, "iPad");
  assert.deepEqual(logs.find((l) => l.type === "admin_update").detail,
    { by: "admin", changes: ["displayName", "pin"], fromName: "Aoi" });
  assert.equal(logs.find((l) => l.detail?.reason === "unknown_id").loginId, "nobody");
  assert.ok(!JSON.stringify(logs).match(/2580|4826|3691|pinHash/));

  // Filter by player.
  const mine = (await call("GET", "/admin/logs?loginId=nobody", null, admin)).body.logs;
  assert.equal(mine.length, 1);
});

test("access log: wrong PINs, lock and admin create/delete", async () => {
  const { call, register, makeAdmin } = setup();
  const admin = await makeAdmin();
  await register("aoi");
  for (let i = 0; i < 5; i++) await call("POST", "/auth/login", { loginId: "aoi", pin: "9999" });
  await call("POST", "/admin/users", { loginId: "ren", pin: "482619" }, admin);
  await call("DELETE", "/admin/users/ren", null, admin);
  const { logs } = (await call("GET", "/admin/logs", null, admin)).body;
  const types = logs.map((l) => l.type);
  assert.equal(types.filter((t) => t === "login_failed").length, 4);
  assert.equal(types.filter((t) => t === "locked").length, 1);
  assert.ok(types.includes("admin_create") && types.includes("admin_delete"));
  assert.equal(logs.find((l) => l.type === "admin_delete").loginId, "ren");
});

test("errors: anyone can report; same error is grouped; admin ranks, triages, deletes", async () => {
  const { call, register, makeAdmin, advance } = setup();
  const admin = await makeAdmin();
  const aoi = (await register("aoi")).body.token;
  const boom = { page: "moku-fight.html", message: "TypeError: x is undefined", source: "https://aohaus.github.io/Moku-ai/moku-fight.html?v=1", line: 120, col: 7, stack: "at f (moku-fight.html:120:7)", version: "v0.7.1", kind: "error" };

  assert.equal((await call("POST", "/errors", { ...boom, auth: aoi })).status, 200);
  advance(1000);
  await call("POST", "/errors", { ...boom, source: "https://aohaus.github.io/Moku-ai/moku-fight.html?v=2" }); // guest, same error
  await call("POST", "/errors", { ...boom, auth: "forged.token" });
  for (let i = 0; i < 5; i++) await call("POST", "/errors", { page: "hub.html", message: "ReferenceError: y", line: 9 });
  await call("POST", "/errors", { page: "moku-kart.html", message: "Failed to load script", kind: "resource" });
  assert.equal((await call("POST", "/errors", { page: "hub.html" })).status, 400);

  assert.equal((await call("GET", "/admin/errors", null, aoi)).status, 403);
  let list = (await call("GET", "/admin/errors", null, admin)).body.errors;
  assert.equal(list.length, 3);
  // Hit by a logged-in player first, then by count.
  assert.equal(list[0].page, "moku-fight.html");
  assert.equal(list[0].count, 3);
  assert.deepEqual(list[0].users, ["aoi"]);
  assert.equal(list[0].status, "new");
  assert.equal(list[0].lastVersion, "v0.7.1");
  assert.equal(list[1].count, 5);
  assert.match(list[0].sig, /^[0-9a-f]{16}$/);

  // Triage: ignored errors sink to the bottom; "fix" rises to the top.
  await call("PATCH", `/admin/errors/${list[0].sig}`, { status: "ignore", note: "known" }, admin);
  await call("PATCH", `/admin/errors/${list[2].sig}`, { status: "fix" }, admin);
  assert.equal((await call("PATCH", `/admin/errors/${list[1].sig}`, { status: "boom" }, admin)).status, 400);
  list = (await call("GET", "/admin/errors", null, admin)).body.errors;
  assert.deepEqual(list.map((e) => e.status), ["fix", "new", "ignore"]);
  assert.equal(list[2].note, "known");
  // A new occurrence of an ignored error stays ignored.
  await call("POST", "/errors", boom);
  list = (await call("GET", "/admin/errors", null, admin)).body.errors;
  assert.equal(list[2].status, "ignore");
  assert.equal(list[2].count, 4);

  await call("DELETE", `/admin/errors/${list[0].sig}`, null, admin);
  assert.equal((await call("GET", "/admin/errors", null, admin)).body.errors.length, 2);
  assert.equal((await call("PATCH", "/admin/errors/0000000000000000", { status: "fix" }, admin)).status, 404);
});


test("admin settings: defaults, changes with limits, back to default, logged", async () => {
  const { call, register, makeAdmin } = setup();
  const admin = await makeAdmin();
  const kid = (await register("aoi")).body.token;
  assert.equal((await call("GET", "/admin/settings", null, kid)).status, 403);
  assert.equal((await call("PUT", "/admin/settings", { values: {} }, kid)).status, 403);

  const first = (await call("GET", "/admin/settings", null, admin)).body;
  const expiry = first.settings.find((s) => s.key === "rooms.inviteExpiryMinutes");
  assert.deepEqual([expiry.value, expiry.default, expiry.isDefault, expiry.unit], [60, 60, true, "分"]);
  assert.equal(first.updatedAt, null);

  for (const bad of [4, 1441, 30.5, "30"]) {
    const r = await call("PUT", "/admin/settings", { values: { "rooms.inviteExpiryMinutes": bad } }, admin);
    assert.deepEqual([r.status, r.body.error, r.body.key], [400, "invalid_setting", "rooms.inviteExpiryMinutes"], String(bad));
  }
  assert.equal((await call("PUT", "/admin/settings", { values: { nope: 1 } }, admin)).body.error, "invalid_setting");

  const changed = (await call("PUT", "/admin/settings", { values: { "rooms.inviteExpiryMinutes": 30 } }, admin)).body;
  const now30 = changed.settings.find((s) => s.key === "rooms.inviteExpiryMinutes");
  assert.deepEqual([now30.value, now30.isDefault, changed.updatedBy], [30, false, "admin"]);
  assert.equal((await call("GET", "/admin/settings", null, admin)).body.settings[0].value, 30);

  const reset = (await call("PUT", "/admin/settings", { values: { "rooms.inviteExpiryMinutes": null } }, admin)).body;
  assert.equal(reset.settings[0].isDefault, true);

  const logs = (await call("GET", "/admin/logs?days=1", null, admin)).body.logs.filter((l) => l.type === "admin_settings");
  assert.deepEqual(logs.map((l) => l.detail.changes[0]).sort((a, b) => a.from - b.from), [
    { key: "rooms.inviteExpiryMinutes", from: 30, to: 60 },
    { key: "rooms.inviteExpiryMinutes", from: 60, to: 30 },
  ]);
});

test("GET /wrap: my season (plays per game, days, time of day) and the family's", async () => {
  const { call, register, makeAdmin, advance } = setup();
  const aoi = (await register("aoi")).body.token;
  const ren = (await register("ren")).body.token;
  await makeAdmin();
  let revs = { aoi: 0, ren: 0, admin: 0 };
  const save = async (who, tok, data, card) => {
    const r = await call("PUT", "/save", { data, baseRev: revs[who], ...(card ? { card } : {}) }, tok);
    assert.equal(r.status, 200);
    revs[who] = r.body.rev;
  };
  // 2026-10-24 00:00Z = 08:00 Malaysia (morning)
  await save("aoi", aoi, { "moku:moku-chess:progress": "1", "moku:stats:total": "1" });
  advance(6 * 3600 * 1000); // 14:00 → afternoon
  await save("aoi", aoi, { "moku:moku-chess:progress": "2", "moyomoyo-best": "9" });
  await save("ren", ren, { "moku:played:mfb": "x" });
  advance(24 * 3600 * 1000);
  await save("aoi", aoi, { "moku:moku-chess:progress": "2", "moyomoyo-best": "9", "moku:moint:wallet": "5" }); // wallet only is not a game
  await save("aoi", aoi, { "moku:moku-chess:progress": "4", "moyomoyo-best": "9", "moku:moint:wallet": "6" });
  // The parent plays on the hub with their PIN (the admin page's token lasts 12 h).
  const adminHub = (await call("POST", "/auth/login", { loginId: "admin", pin: "881047" })).body.token;
  await save("admin", adminHub, { "moku:moku-bridge:progress": "1" }); // the parent is not in the family numbers

  const w = await call("GET", "/wrap", null, aoi);
  assert.equal(w.status, 200);
  assert.equal(w.body.plays, 3);
  assert.equal(w.body.tried, 2);
  assert.deepEqual(w.body.games, [{ id: "moku-chess", n: 3 }, { id: "moyomoyo", n: 1 }]);
  assert.equal(w.body.days, 2);
  assert.equal(w.body.favTime, "afternoon");
  assert.ok(Math.abs(w.body.times.morning - 1 / 3) < 1e-9);
  assert.equal(w.body.family.birds, 2);
  assert.equal(w.body.family.plays, 4);
  assert.equal(w.body.family.top[0].id, "moku-chess");
  assert.ok(!w.body.family.top.some((g) => g.id === "moku-bridge"));
  assert.equal(w.body.medals.gold, 0);
  assert.equal((await call("GET", "/wrap")).status, 401);

  // Achievements medals from the public cards (ties share a rank, admins left out)
  await save("aoi", aoi, { "moku:moku-chess:progress": "4" }, { outfit: { head: "wizard-hat" }, records: { "moku-chess": 9, "moku-drop": 300 } });
  await save("ren", ren, { "moku:played:mfb": "y" }, { records: { "moku-chess": 9, "moku-drop": 500 } });
  await save("admin", adminHub, { "moku:moku-bridge:progress": "2" }, { records: { "moku-drop": 999 } });
  const m = (await call("GET", "/wrap", null, aoi)).body;
  assert.deepEqual([m.medals.gold, m.medals.silver, m.medals.bronze], [1, 1, 0]);
  assert.deepEqual(m.medals.games, [{ id: "moku-chess", rank: 1, value: 9 }, { id: "moku-drop", rank: 2, value: 300 }]);
  assert.equal(m.outfit.head, "wizard-hat");
});

test("access log entries expire after the logs.keepDays setting", async () => {
  const { call, register, makeAdmin, store, advance } = setup();
  const ttls = [];
  const addLog = store.addLog.bind(store);
  store.addLog = (entry, ttlSec) => { ttls.push({ type: entry.type, ttlSec }); return addLog(entry, ttlSec); };
  await register("Aoi_01");
  const admin = await makeAdmin();
  assert.ok(ttls.length > 0);
  for (const t of ttls) assert.equal(t.ttlSec, 720 * 24 * 60 * 60);
  const r = await call("PUT", "/admin/settings", { values: { "logs.keepDays": 30 } }, admin);
  assert.equal(r.status, 200);
  advance(61 * 1000); // settings are cached for up to a minute
  ttls.length = 0;
  await call("POST", "/auth/login", { loginId: "aoi_01", pin: "258094" });
  const login = ttls.find((t) => t.type === "login");
  assert.ok(login);
  assert.equal(login.ttlSec, 30 * 24 * 60 * 60);
  for (const bad of [6, 1826]) {
    const res = await call("PUT", "/admin/settings", { values: { "logs.keepDays": bad } }, admin);
    assert.equal(res.status, 400);
  }
});

test("opening the access log brings entries already written to logs.keepDays", async () => {
  const { call, register, makeAdmin, store, advance } = setup();
  const DAY = 24 * 60 * 60;
  // Entries from before the setting existed: kept 90 days.
  const addLog = store.addLog.bind(store);
  store.addLog = (entry) => addLog(entry, 90 * DAY);
  advance(2 * DAY * 1000);   // the clock starts the day before the log began (LOGS_SINCE)
  await register("Aoi_01");
  advance(3 * DAY * 1000);
  await call("POST", "/auth/login", { loginId: "aoi_01", pin: "258094" });
  store.addLog = addLog;
  const admin = await makeAdmin();
  const days = (rows) => rows.map((l) => (l.ttl - Math.floor(Date.parse(l.at) / 1000)) / DAY);
  // (+ the admin's first login: passkey made, logged in)
  assert.deepEqual(days(store.logTtls()), [90, 90, 720, 720]);

  assert.equal((await call("GET", "/admin/logs", null, admin)).status, 200);
  assert.deepEqual(days(store.logTtls()), [720, 720, 720, 720]);
  assert.deepEqual([(await store.getLogTtlState()).days, (await store.getLogTtlState()).next], [720, null]);

  // Changing the setting applies to the whole log at once.
  assert.equal((await call("PUT", "/admin/settings", { values: { "logs.keepDays": 365 } }, admin)).status, 200);
  assert.deepEqual(days(store.logTtls()), [365, 365, 365, 365, 365]);
});

test("a busy log day is brought up to date across several openings of the log", async () => {
  const { call, makeAdmin, store, advance } = setup({ restampBudgetMs: 0 });
  const DAY = 24 * 60 * 60;
  advance(2 * DAY * 1000);
  for (let i = 0; i < 30; i++) {
    await store.addLog({ at: new Date(Date.parse("2026-10-26T00:00:00Z") + i * 1000).toISOString(), type: "play" }, 90 * DAY);
  }
  const admin = await makeAdmin();
  const days = () => store.logTtls().filter((l) => l.type === "play").map((l) => (l.ttl - Math.floor(Date.parse(l.at) / 1000)) / DAY);

  await call("GET", "/admin/logs", null, admin);   // 10-25 (no entries), then out of time
  assert.deepEqual(days(), Array(30).fill(90));
  assert.deepEqual([(await store.getLogTtlState()).next, (await store.getLogTtlState()).cursor], ["2026-10-26", null]);
  await call("GET", "/admin/logs", null, admin);   // out of time after the first 25 entries of 10-26
  assert.deepEqual(days(), [...Array(25).fill(720), ...Array(5).fill(90)]);
  const mid = await store.getLogTtlState();
  assert.equal(mid.next, "2026-10-26");
  assert.ok(mid.cursor);

  await call("GET", "/admin/logs", null, admin);   // the rest of that day
  assert.deepEqual(days(), Array(30).fill(720));
  for (let i = 0; i < 5 && (await store.getLogTtlState()).next; i++) await call("GET", "/admin/logs", null, admin);
  assert.equal((await store.getLogTtlState()).next, null);
});

test("an entry written right after logs.keepDays changes gets the new value", async () => {
  const { call, register, makeAdmin, store } = setup();
  const DAY = 24 * 60 * 60;
  await register("Aoi_01");
  const admin = await makeAdmin();
  await call("GET", "/admin/logs", null, admin);   // warms the settings cache
  assert.equal((await call("PUT", "/admin/settings", { values: { "logs.keepDays": 7 } }, admin)).status, 200);
  await call("POST", "/auth/login", { loginId: "aoi_01", pin: "0000" });   // no waiting for the cache
  const last = store.logTtls().at(-1);
  assert.equal(last.type, "login_failed");
  assert.equal(last.ttl - Math.floor(Date.parse(last.at) / 1000), 7 * DAY);
});

test("PINs: new ones need auth.pinMinLength digits and no easy patterns; old short PINs still log in", async () => {
  const { call, register, makeAdmin, store, advance } = setup();
  assert.equal((await register("aoi", "48261")).body.error, "invalid_pin");          // 5 digits: too short now
  assert.equal((await register("aoi", "482619735")).body.error, "invalid_pin");      // 9: too long
  for (const easy of ["121212", "123123", "112233", "123321", "150812", "081215", "20160812"]) {
    assert.equal((await register("aoi", easy)).body.error, "weak_pin", easy);
  }
  const aoi = await register("aoi", "48261973");
  assert.equal(aoi.status, 201);

  // An account from before (4-digit PIN, length not recorded) still logs in,
  // and the login teaches the admin page how long the PIN is.
  await store.createUser({ loginId: "ren", uid: "r".repeat(16), displayName: "Ren",
    pinHash: await require("../src/pin").hashPin("5827"), tv: 1, failCount: 0, lockedUntil: 0,
    lastSeenAt: 0, createdAt: "2026-10-24T00:00:00.000Z" }, 100);
  const admin = await makeAdmin();
  const lenOf = async (id) => (await call("GET", "/admin/users", null, admin)).body.users.find((u) => u.loginId === id).pinLength;
  assert.equal(await lenOf("ren"), null);
  const ren = (await call("POST", "/auth/login", { loginId: "ren", pin: "5827" })).body.token;
  assert.ok(ren);
  assert.equal(await lenOf("ren"), 4);
  assert.equal(await lenOf("aoi"), 8);
  // Changing it needs the new rule; the admin can set one for them too.
  assert.equal((await call("POST", "/auth/pin", { currentPin: "5827", newPin: "7319" }, ren)).body.error, "invalid_pin");
  assert.equal((await call("PATCH", "/admin/users/ren", { pin: "7319" }, admin)).body.error, "invalid_pin");
  assert.equal((await call("PATCH", "/admin/users/ren", { pin: "731946" }, admin)).status, 200);
  assert.equal(await lenOf("ren"), 6);

  // The parent can change the minimum (4–8).
  await call("PUT", "/admin/settings", { values: { "auth.pinMinLength": 8 } }, admin);
  advance(61 * 1000);   // the settings cache
  const r = await call("POST", "/admin/users", { loginId: "mio", pin: "731946" }, admin);
  assert.equal(r.body.error, "invalid_pin");
  assert.equal(r.body.minLength, 8);
});

test("admin page: passphrase login of its own; the hub's PIN token can't open /admin", async () => {
  const { call, makeAdmin, adminLogin, store, advance } = setup();
  const adminTok = await makeAdmin("admin", "881047");
  const listed = (await call("GET", "/admin/users", null, adminTok)).body.users[0];
  assert.equal(listed.passphraseSet, true);
  assert.equal(listed.passHash, undefined);
  assert.equal(listed.hasPass, undefined);

  // The same admin's hub login (PIN) plays games, but isn't the admin page.
  const hub = (await call("POST", "/auth/login", { loginId: "admin", pin: "881047" })).body.token;
  assert.equal((await call("GET", "/auth/me", null, hub)).status, 200);
  const denied = await call("GET", "/admin/users", null, hub);
  assert.equal(denied.status, 401);
  assert.equal(denied.body.error, "admin_login_required");
  // The PIN doesn't work as the admin page's passphrase, and a kid can't use it.
  assert.equal((await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: "881047" })).body.error, "bad_credentials");
  await call("POST", "/auth/register", { inviteCode: "owl-invite", loginId: "aoi", pin: "258094" });
  assert.equal((await call("POST", "/auth/admin-login", { loginId: "aoi", passphrase: "258094" })).body.error, "bad_credentials");

  // Wrong passphrases lock the admin page only — the hub PIN still works.
  // (The PIN tried above was the 1st wrong one.)
  for (let i = 0; i < 3; i++) {
    assert.equal((await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: "not the one at all" })).status, 401);
  }
  assert.equal((await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: "not the one at all" })).status, 429);
  assert.equal((await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: "owls sip tea at dusk" })).status, 429);
  assert.equal((await call("POST", "/auth/login", { loginId: "admin", pin: "881047" })).status, 200);
  advance(16 * 60 * 1000);
  const again = await adminLogin();
  assert.ok(again);

  // The admin page's session lasts 12 hours.
  advance(12 * 3600 * 1000 + 1000);
  assert.equal((await call("GET", "/admin/users", null, again)).status, 401);

  // A new passphrase (scripts/accounts.js admin-passphrase bumps passVer) logs admin sessions out.
  const fresh = await adminLogin();
  await store.updateUser("admin", { passVer: 2 });
  assert.equal((await call("GET", "/admin/users", null, fresh)).status, 401);

  // No passphrase set yet → told so (after the same work as a wrong try).
  await store.updateUser("admin", { passHash: undefined });
  assert.equal((await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: "owls sip tea at dusk" })).body.error, "passphrase_not_set");
});

test("PIN hashes carry a pepper from AUTH_SECRET; old hashes still log in and are rewritten", async () => {
  const pin = require("../src/pin");
  const { call, register, store, makeAdmin, adminLogin } = setup();
  await register("pepa", "258094");
  const fresh = await store.getUser("pepa");
  assert.match(fresh.pinHash, /^scrypt2\$/);
  // Without the key the table's hash is useless: the same PIN doesn't verify.
  assert.equal(await pin.verifyPin("258094", fresh.pinHash), false);
  assert.equal(await pin.verifyPin("258094", fresh.pinHash, pin.pepperKey("another-secret-another-secret-0000")), false);
  assert.equal(await pin.verifyPin("258094", fresh.pinHash, pin.pepperKey(SECRET)), true);

  // A hash from before the pepper (or from the parent's CLI) logs in once…
  await store.updateUser("pepa", { pinHash: await pin.hashPin("482619") });
  const res = await call("POST", "/auth/login", { loginId: "pepa", pin: "482619" });
  assert.equal(res.status, 200);
  // …and is rewritten with the pepper.
  const after = await store.getUser("pepa");
  assert.match(after.pinHash, /^scrypt2\$/);
  assert.equal((await call("POST", "/auth/login", { loginId: "pepa", pin: "482619" })).status, 200);
  assert.equal((await call("POST", "/auth/login", { loginId: "pepa", pin: "369147" })).status, 401);

  // The admin passphrase too (the CLI writes it without the pepper).
  await makeAdmin();
  assert.match((await store.getUser("admin")).passHash, /^scrypt2\$/);
  assert.ok(await adminLogin());
});

test("passkeys: a kid can add Face ID and log in with it (no Player ID); other sites and keys don't work", async () => {
  const { call, register, makeAdmin, store, advance } = setup();
  const kid = (await register("aoi")).body.token;
  const face = createFakePasskey();

  // Make one while logged in.
  const opts = (await call("POST", "/auth/passkey/options", { purpose: "register" }, kid)).body.options;
  assert.equal(opts.rp.id, "dechatgpt.com");
  assert.equal(opts.authenticatorSelection.userVerification, "required");
  assert.equal((await call("POST", "/auth/passkey/options", { purpose: "register" })).status, 401);
  assert.equal((await call("POST", "/auth/passkey/register", { credential: face.create(opts) }, kid)).status, 201);
  // The same options can't be used by someone else's session.
  const other = (await register("ren", "731946")).body.token;
  assert.equal((await call("POST", "/auth/passkey/register", { credential: createFakePasskey().create(opts) }, other)).status, 400);

  const loginWith = async (key, extra = {}, origin) => {
    const o = (await call("POST", "/auth/passkey/options", { purpose: "login" }, null, origin)).body.options;
    return call("POST", "/auth/passkey/login", { credential: key.get(o, extra) }, null, origin);
  };
  const ok = await loginWith(face);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.loginId, "aoi");
  assert.equal((await call("GET", "/auth/me", null, ok.body.token)).status, 200);
  // Works while the PIN is locked (the lock is about guessing PINs).
  await store.updateUser("aoi", { lockedUntil: Date.parse("2030-01-01") });
  assert.equal((await loginWith(face)).status, 200);

  // A different key with the same user handle, no Face ID check, another site,
  // a site that isn't ours, or an old challenge: all refused.
  const fake = createFakePasskey();
  fake.create({ ...opts, user: opts.user });
  assert.equal((await loginWith(fake)).status, 401);
  assert.equal((await loginWith(face, { uv: false })).status, 401);
  assert.equal((await call("POST", "/auth/passkey/options", { purpose: "login" }, null, "https://evil.example")).status, 404);
  assert.equal((await loginWith(face, { o: "https://aohaus.github.io" }, "https://aohaus.github.io")).status, 401);
  // A synced passkey keeps its counter at 0, so each challenge works only once:
  // the same signed answer sent again is refused.
  const synced = createFakePasskey();
  const regOpts = (await call("POST", "/auth/passkey/options", { purpose: "register" }, other)).body.options;
  assert.equal((await call("POST", "/auth/passkey/register", { credential: synced.create(regOpts) }, other)).status, 201);
  const once = (await call("POST", "/auth/passkey/options", { purpose: "login" })).body.options;
  const answer = synced.get(once, { synced: true });
  assert.equal((await call("POST", "/auth/passkey/login", { credential: answer })).status, 200);
  assert.equal((await call("POST", "/auth/passkey/login", { credential: answer })).status, 401);
  assert.equal((await loginWith(synced, { synced: true })).status, 200);

  const o = (await call("POST", "/auth/passkey/options", { purpose: "login" })).body.options;
  advance(6 * 60 * 1000);
  assert.equal((await call("POST", "/auth/passkey/login", { credential: face.get(o) })).status, 401);

  // The admin page sees how many, never the keys; the parent can clear them.
  const admin = await makeAdmin();
  const listed = (await call("GET", "/admin/users", null, admin)).body;
  assert.equal(listed.users.find((u) => u.loginId === "aoi").passkeys, 1);
  assert.ok(!JSON.stringify(listed).includes((await store.getUser("aoi")).passkeys[0].key));
  assert.equal((await call("PATCH", "/admin/users/aoi", { clearPasskeys: true }, admin)).body.user.passkeys, 0);
  assert.equal((await loginWith(face)).status, 401);
  assert.equal((await call("PATCH", "/admin/users/admin", { clearPasskeys: true }, admin)).body.error, "use_cli");
});

test("admin page: passphrase AND passkey; the passkey is made once, then required", async () => {
  const { call, makeAdmin, adminLogin, adminKey, store } = setup();
  await makeAdmin();   // first login made the admin passkey
  const keys = () => store.getUser("admin").then((u) => u.passkeys);
  assert.equal((await keys()).length, 1);
  assert.equal((await keys())[0].admin, true);

  // The passphrase alone gives no token: only the passkey step.
  const step = await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: ADMIN_PASS });
  assert.equal(step.body.token, undefined);
  assert.equal(step.body.passkey.mode, "verify");
  // Someone with the passphrase but not the device can't make a new one…
  const thief = createFakePasskey();
  const setupOpts = { ...step.body.passkey.options, rp: { id: "dechatgpt.com" }, user: { id: "x" } };
  assert.equal((await call("POST", "/auth/admin-login/passkey", { credential: thief.create(setupOpts) })).status, 401);
  // …or sign with their own key.
  thief.create({ ...setupOpts });
  assert.equal((await call("POST", "/auth/admin-login/passkey", { credential: thief.get(step.body.passkey.options) })).status, 401);
  assert.equal((await keys()).length, 1);
  // The real device works.
  const answer = adminKey.get(step.body.passkey.options);
  const tok = (await call("POST", "/auth/admin-login/passkey", { credential: answer })).body.token;
  assert.equal((await call("GET", "/admin/users", null, tok)).status, 200);
  // The same answer can't open a second admin session.
  assert.equal((await call("POST", "/auth/admin-login/passkey", { credential: answer })).status, 401);

  // On the other site there is no admin passkey: told where to go.
  const elsewhere = await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: ADMIN_PASS }, null, "https://aohaus.github.io");
  assert.equal(elsewhere.body.error, "passkey_other_site");
  assert.equal(elsewhere.body.site, "dechatgpt.com");

  // A new passphrase makes old passkey steps useless.
  const old = (await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: ADMIN_PASS })).body.passkey.options;
  await store.updateUser("admin", { passVer: 2 });
  assert.equal((await call("POST", "/auth/admin-login/passkey", { credential: adminKey.get(old) })).status, 401);
  assert.ok(await adminLogin());

  // scripts/accounts.js admin-passkey-reset clears it: the next login makes one again.
  await store.updateUser("admin", { passkeys: [] });
  const again = await call("POST", "/auth/admin-login", { loginId: "admin", passphrase: ADMIN_PASS });
  assert.equal(again.body.passkey.mode, "setup");
});
