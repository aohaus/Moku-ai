// Moku Wrap 2026 (moku-wrap.html, SPEC.md §15): one player's "first season
// with Moku", built from the access log the server already keeps (the admin
// page's 📜 log, accountApi.js `record()`).
//
// - `play` = one cloud save that changed some keys. Each game whose keys
//   changed counts once for that save ("a play"). It is a count of saves, not
//   minutes, so the page never shows time played.
// - Days are counted in Malaysia time (where the family lives), UTC+8.
// - Admin accounts (the parent) are left out of the family numbers.
// Storage-agnostic (pure functions); accountApi.js does the reading.

// Accounts and the access log started on 2026-10-24 (SPEC.md §10).
const WRAP_FROM = "2026-10-24";
const TZ_OFFSET_MS = 8 * 3600 * 1000; // Malaysia time

// Card keys (moku:played:<card>, moku:completed:<card>) → gameId.
// Same as admin.html CARD_GAMES / hub.html CATALOG — add new games to both.
const CARD_GAMES = {
  am: "angry-mokumoku", br: "angry-moku-battle-royal", mk: "mk-mobile", mfg: "moku-fight", mkt: "moku-kart",
  mfr: "moku-future-run", mm: "moyomoyo", md: "moku-drop", so: "shiri-of-moku", mc: "mokucity", mf: "moku-fishing",
  mrc: "moku-rhythm", mb: "moku-bento", fm: "flying-moku", mw: "moku-wolf", mw6: "moku-watch-6-lazy", mr: "moku-rane",
  mbr: "moku-bridge", mch: "moku-chess", mwr: "moku-word-riddles", mdp: "moku-dropper", mml: "moku-mall", ceo: "ceo-moku",
  wm: "wheres-moku", mmm: "moku-money-market", mff: "moku-fact-or-fib", mnj: "moku-night-jungle",
  mfl: "moku-festival-lights", mkk: "moku-kata", mbd: "moku-badminton", mfb: "moku-funny-bowl", mlg: "mokulingo",
};
const GAME_IDS = new Set(Object.values(CARD_GAMES).concat(["mokuball", "moku-mall-3d", "angry-moku-battle-royal-classic", "mokucity-classic"]));
// Old key styles (hub.html LEGACY_SAVE_PREFIXES / admin.html LEGACY_PREFIXES).
const LEGACY_PREFIXES = [
  ["amoku-", "angry-mokumoku"], ["moyomoyo-", "moyomoyo"], ["moku:save", "angry-moku-battle-royal"],
  ["moku_drop_", "moku-drop"], ["moku_bento_", "moku-bento"], ["moku_fishing_", "moku-fishing"],
  ["moku_kart_", "moku-kart"], ["moku_rhythm_", "moku-rhythm"], ["moku_wolf_", "moku-wolf"], ["moku:mr:", "moku-rane"],
];
// The Classic pages share their saves with the main game.
const SAME_GAME = { "angry-moku-battle-royal-classic": "angry-moku-battle-royal", "mokucity-classic": "mokucity" };

function gameOfKey(key) {
  if (typeof key !== "string") return null;
  let m = /^moku:(?:played|completed):(.+)$/.exec(key);
  if (m) return CARD_GAMES[m[1]] || null;
  m = /^moku:([a-z0-9-]+):/.exec(key);
  if (m && GAME_IDS.has(m[1])) return SAME_GAME[m[1]] || m[1];
  for (const [prefix, id] of LEGACY_PREFIXES) if (key.startsWith(prefix)) return id;
  return null;
}

function localDay(iso) {
  return new Date(Date.parse(iso) + TZ_OFFSET_MS).toISOString().slice(0, 10);
}
// morning 5–12 / afternoon 12–17 / evening the rest (the parent asked for no "late night" numbers).
function timeOfDay(iso) {
  const h = new Date(Date.parse(iso) + TZ_OFFSET_MS).getUTCHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  return "evening";
}

// The UTC days whose log partitions cover WRAP_FROM (Malaysia time) up to `nowMs`.
function logDays(nowMs) {
  const days = [];
  const start = Date.parse(`${WRAP_FROM}T00:00:00Z`) - 86400000;
  for (let t = start; t <= nowMs + 86400000; t += 86400000) days.push(new Date(t).toISOString().slice(0, 10));
  return days;
}

function topList(counts, max) {
  return Object.keys(counts)
    .map((id) => ({ id, n: counts[id] }))
    .sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1))
    .slice(0, max);
}

// logs: every log entry ({ at, type, loginId, detail }). skip: loginIds left out (admins).
// → { players: Map loginId → stats, family }
function aggregate(logs, skip) {
  const players = new Map();
  const family = { games: {}, days: new Set(), plays: 0 };
  const from = Date.parse(`${WRAP_FROM}T00:00:00Z`) - TZ_OFFSET_MS;
  for (const l of logs) {
    if (!l || !l.loginId || !l.at || Date.parse(l.at) < from) continue;
    let p = players.get(l.loginId);
    if (!p) {
      p = { days: new Set(), plays: 0, games: {}, times: { morning: 0, afternoon: 0, evening: 0 }, firstAt: l.at };
      players.set(l.loginId, p);
    }
    if (l.at < p.firstAt) p.firstAt = l.at;
    const day = localDay(l.at);
    if (l.type === "login" || l.type === "register") p.days.add(day);
    if (l.type !== "play") continue;
    const games = new Set((l.detail?.keys || []).map(gameOfKey).filter(Boolean));
    p.days.add(day);
    if (!games.size) continue;
    p.plays++;
    p.times[timeOfDay(l.at)]++;
    for (const g of games) p.games[g] = (p.games[g] || 0) + 1;
    if (skip && skip.has(l.loginId)) continue;
    family.plays++;
    family.days.add(day);
    for (const g of games) family.games[g] = (family.games[g] || 0) + 1;
  }
  let birds = 0;
  for (const [id, p] of players) if (p.plays && !(skip && skip.has(id))) birds++;
  return {
    players,
    family: { birds, plays: family.plays, days: family.days.size, top: topList(family.games, 3) },
  };
}

// What GET /wrap returns for one player.
function view(agg, user, nowMs) {
  const p = agg.players.get(user.loginId) || { days: new Set(), plays: 0, games: {}, times: { morning: 0, afternoon: 0, evening: 0 } };
  const joined = [user.createdAt, p.firstAt].filter(Boolean).sort()[0] || null;
  const times = p.times;
  const favTime = p.plays ? ["morning", "afternoon", "evening"].sort((a, b) => times[b] - times[a])[0] : null;
  return {
    from: WRAP_FROM,
    joinedAt: joined,
    days: p.days.size,
    plays: p.plays,
    tried: Object.keys(p.games).length,
    games: topList(p.games, 40),
    // shares only (0–1), no counts by hour
    times: p.plays
      ? { morning: times.morning / p.plays, afternoon: times.afternoon / p.plays, evening: times.evening / p.plays }
      : null,
    favTime,
    family: agg.family,
    at: new Date(nowMs).toISOString(),
  };
}

// Achievements medals (hub.html #awards): per game, everyone with a record is
// ranked (bigger is better, ties share a rank) and ranks 1–3 get 🥇🥈🥉.
// `users` = the players to rank (no admins, no Moku Alley). Returns my medals.
function medals(users, me) {
  const byGame = {};
  for (const u of users) {
    const rec = (u.card && u.card.records) || {};
    for (const id of Object.keys(rec)) {
      if (!GAME_IDS.has(id) || !(rec[id] > 0)) continue;
      (byGame[id] = byGame[id] || []).push({ uid: u.uid, v: rec[id] });
    }
  }
  const out = { gold: 0, silver: 0, bronze: 0, games: [] };
  const KEYS = ["gold", "silver", "bronze"];
  for (const id of Object.keys(byGame)) {
    const list = byGame[id].sort((a, b) => b.v - a.v);
    let rank = 0;
    list.forEach((p, i) => {
      rank = i && list[i - 1].v === p.v ? rank : i + 1;
      if (p.uid === me.uid && rank <= 3) {
        out[KEYS[rank - 1]]++;
        out.games.push({ id, rank, value: p.v });
      }
    });
  }
  out.games.sort((a, b) => a.rank - b.rank || b.value - a.value || a.id.localeCompare(b.id));
  return out;
}

module.exports = { WRAP_FROM, gameOfKey, localDay, timeOfDay, logDays, aggregate, view, medals };
