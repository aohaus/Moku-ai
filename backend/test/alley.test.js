// Moku Alley's CPU friends (src/alley.js) in GET /players, Moku Chess matches
// and Moku Bridge challenges, on the in-memory store. No AWS needed.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Alley = require("../src/alley");
const settings = require("../src/settings");
const { createAccountApi } = require("../src/accountApi");
const { createMatchApi } = require("../src/matchApi");
const { createChallengeApi } = require("../src/challengeApi");
const { createRoomApi } = require("../src/roomApi");
const { createMemoryStore } = require("../src/memoryStore");
const token = require("../src/token");
const MokuChessRules = require("../src/vendor/moku-chess-rules");

const SECRET = "test-secret-test-secret-test-secret-00";
const CFG = settings.defaults();
const [MIN, DEVI] = Alley.BOTS;

// A time (ms) when `bot` is around for at least the next `slots` half hours.
function aroundFor(bot, from, slots) {
  for (let t = Math.ceil(from / Alley.SLOT_MS) * Alley.SLOT_MS; ; t += Alley.SLOT_MS) {
    let ok = true;
    for (let k = 0; k < slots; k++) ok = ok && Alley.presentAt(bot, t + k * Alley.SLOT_MS, CFG);
    if (ok) return t;
  }
}

async function setup(start) {
  let clock = start;
  let ids = 0;
  const store = createMemoryStore();
  const opts = { authSecret: SECRET, now: () => clock, newId: () => String(++ids).padStart(16, "0") };
  const apis = {
    account: createAccountApi(store, { ...opts, inviteCode: "x" }),
    match: createMatchApi(store, opts),
    challenge: createChallengeApi(store, { ...opts, seed: () => "SEED" + ids }),
    room: createRoomApi(store, opts),
  };
  const user = { loginId: "aoi", uid: "a0a0a0a0a0a0a0a0", displayName: "AOI", tv: 1, pinHash: "x" };
  await store.createUser(user, 100, {});
  const tok = token.sign({ lid: "aoi", uid: user.uid, name: "AOI", tv: 1 }, SECRET, clock);
  async function call(api, method, rawPath, body, query) {
    const res = await apis[api]({
      requestContext: { http: { method } },
      rawPath,
      queryStringParameters: query,
      headers: { authorization: `Bearer ${tok}` },
      body: body === undefined ? "" : JSON.stringify(body),
    });
    return { status: res.statusCode, body: JSON.parse(res.body) };
  }
  return { store, call, tick: (ms) => (clock += ms), now: () => clock, set: (t) => (clock = t) };
}

test("the server keeps an exact copy of the shared chess engine", () => {
  const shared = fs.readFileSync(path.join(__dirname, "../../shared/moku-chess-engine.js"), "utf8");
  const vendor = fs.readFileSync(path.join(__dirname, "../src/vendor/moku-chess-engine.js"), "utf8");
  assert.ok(shared === vendor, "backend/src/vendor/moku-chess-engine.js differs: cp shared/moku-chess-engine.js backend/src/vendor/");
});

test("presence: never at night (Malaysia time), often in the day, the same answer every time", () => {
  // 02:00–07:30 MYT = 18:00–23:30 UTC
  for (let t = Date.parse("2026-11-28T18:00:00Z"); t < Date.parse("2026-11-28T23:30:00Z"); t += Alley.SLOT_MS) {
    for (const bot of Alley.BOTS) assert.equal(Alley.presentAt(bot, t, CFG), false);
  }
  // Daytime over a week: around sometimes, but not always.
  let on = 0, all = 0;
  for (let t = Date.parse("2026-11-29T01:00:00Z"); t < Date.parse("2026-12-06T01:00:00Z"); t += Alley.SLOT_MS) {
    if (!Alley.presentAt(MIN, t, { ...CFG, "alley.presencePercent": 100 })) continue;
    all++;
    if (Alley.presentAt(MIN, t, CFG)) on++;
  }
  assert.ok(all > 150 && on > all * 0.5 && on < all * 0.9, `around ${on} of ${all} daytime slots`);
  const t = aroundFor(MIN, Date.parse("2026-11-29T02:00:00Z"), 1);
  assert.equal(Alley.presentAt(MIN, t + 60 * 1000, CFG), true);
  assert.equal(Alley.presentAt(MIN, t, { ...CFG, "alley.enabled": 0 }), false);
});

test("GET /players: both friends, like players, with no records; hidden when the admin turns them off", async () => {
  const t = await setup(aroundFor(MIN, Date.parse("2026-11-29T02:00:00Z"), 1));
  const players = (await t.call("account", "GET", "/players")).body.players;
  const bots = players.filter((p) => p.alley);
  assert.deepEqual(bots.map((p) => p.displayName).sort(), ["Devi Moku", "Moku Min"]);
  const min = bots.find((p) => p.displayName === "Moku Min");
  assert.equal(min.tag, "ua11e0");
  assert.equal(min.online, true);
  assert.equal(min.lastSeenAt, new Date(t.now()).toISOString());
  assert.deepEqual(min.card.outfit, { look: "moku-min" });
  assert.deepEqual(min.card.records, {});

  // At night: still listed, offline, last seen in the evening.
  t.set(Date.parse("2026-11-29T20:00:00Z"));   // 04:00 MYT
  const night = (await t.call("account", "GET", "/players")).body.players.filter((p) => p.alley);
  for (const p of night) {
    assert.equal(p.online, false);
    assert.ok(p.lastSeenAt && p.lastSeenAt <= "2026-11-29T14:00:00.000Z", p.lastSeenAt);   // by 22:00 MYT
  }

  await t.store.putSettings({ values: { "alley.enabled": 0 } });
  const t2 = await setup(t.now());
  await t2.store.putSettings({ values: { "alley.enabled": 0 } });
  assert.equal((await t2.call("account", "GET", "/players")).body.players.filter((p) => p.alley).length, 0);
  const r = await t2.call("match", "POST", "/matches", { game: "moku-chess", opponentTag: "ua11e0" });
  assert.equal(r.status, 404);
});

test("Moku Chess: the friend answers a while after your move, only while around", async () => {
  const t = await setup(aroundFor(DEVI, Date.parse("2026-11-29T02:00:00Z"), 2));
  const made = await t.call("match", "POST", "/matches", { game: "moku-chess", opponentTag: "ua11e1", color: "white" });
  assert.equal(made.status, 201);
  assert.equal(made.body.match.black.name, "Devi Moku");
  const id = made.body.match.id;

  const moved = await t.call("match", "POST", `/matches/${id}/move`, { move: "e2e4", version: 0 });
  assert.equal(moved.status, 200);
  // Right away: still thinking.
  let got = await t.call("match", "GET", `/matches/${id}`, undefined, { v: "1" });
  assert.equal(got.body.changed, false);

  t.tick(CFG["alley.chessMoveSeconds"] * 1500 + 1000);
  got = await t.call("match", "GET", `/matches/${id}`, undefined, { v: "1" });
  assert.equal(got.body.changed, true);
  const m = got.body.match;
  assert.equal(m.moves.length, 2);
  assert.equal(m.yourTurn, true);
  assert.ok(MokuChessRules.replay(m.moves).ok);

  // A move at night waits for the morning.
  t.set(Date.parse("2026-11-29T18:30:00Z"));   // 02:30 MYT
  const night = await t.call("match", "POST", `/matches/${id}/move`, { move: "d2d4", version: m.version });
  assert.equal(night.status, 200);
  t.tick(60 * 60 * 1000);
  const list = await t.call("match", "GET", "/matches");
  assert.equal(list.body.matches[0].yourTurn, false);
  t.set(aroundFor(DEVI, Date.parse("2026-11-30T00:00:00Z"), 1) + 1000);
  const morning = await t.call("match", "GET", "/matches");
  assert.equal(morning.body.matches[0].yourTurn, true);   // caught up from the list too
  assert.equal(morning.body.yourTurn, 1);
});

test("Moku Bridge: the friend crosses the same bridge some minutes later; fewer falls wins", async () => {
  const t = await setup(aroundFor(MIN, Date.parse("2026-11-29T02:00:00Z"), 2));
  const made = await t.call("challenge", "POST", "/challenges", { game: "moku-bridge", opponentTag: "ua11e0", steps: 9 });
  assert.equal(made.status, 201);
  const id = made.body.challenge.id;
  assert.equal((await t.call("challenge", "POST", `/challenges/${id}/result`, { result: { falls: 0 } })).status, 200);
  let ch = (await t.call("challenge", "GET", `/challenges/${id}`)).body.challenge;
  assert.equal(ch.status, "open");
  assert.equal(ch.theyPlayed, false);

  t.tick(CFG["alley.bridgeMinutes"] * 90 * 1000 + 1000);
  const list = (await t.call("challenge", "GET", "/challenges")).body.challenges;
  assert.equal(list[0].status, "done");
  ch = (await t.call("challenge", "GET", `/challenges/${id}`)).body.challenge;
  const falls = ch.theirResult.falls;
  assert.ok(Number.isInteger(falls) && falls >= 0 && falls <= 9);
  assert.equal(ch.winner, falls > 0 ? "you" : "tie");
});

test("Moku Bridge: a friend who stays away lets the challenge run out", async () => {
  const t = await setup(Date.parse("2026-11-29T15:00:00Z"));   // 23:00 MYT
  const made = await t.call("challenge", "POST", "/challenges", { game: "moku-bridge", opponentTag: "ua11e1" });
  const id = made.body.challenge.id;
  t.tick(2 * 60 * 60 * 1000);   // 01:00 MYT, past the 60-minute expiry
  const ch = (await t.call("challenge", "GET", `/challenges/${id}`)).body.challenge;
  assert.equal(ch.status, "expired");
  assert.equal(ch.theyPlayed, false);
});

test("room games can't invite a CPU friend (yet)", async () => {
  const t = await setup(aroundFor(MIN, Date.parse("2026-11-29T02:00:00Z"), 1));
  const room = await t.call("room", "POST", "/rooms", { game: "riddles", count: 5 });
  assert.equal(room.status, 201, JSON.stringify(room.body));
  const r = await t.call("room", "POST", `/rooms/${room.body.room.id}/invite`, { tag: "ua11e0" });
  assert.equal(r.status, 404);
});
