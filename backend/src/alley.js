// Moku Alley (CLAUDE.md §2, SPEC.md §14): two CPU friends who live in the
// series, so a kid can play the friend games even when no one in the family
// is online. They are not accounts: they live only in this file, never log in,
// never count toward MaxUsers, and have no records (so they never show up in
// Achievements). Other players see them like any friend (GET /players).
//
//   Moku Min  — a white axolotl Moku (feathery gills, green band, tan feet)
//   Devi Moku — a purple koala Moku
//
// They come and go: during the day and evening (Malaysia time, admin settings
// alley.fromHour / alley.toHour) each one is around in a 30-minute slot with
// alley.presencePercent chance, never at night. Who is around is worked out
// from the clock with a fixed hash, so every server and every read agrees and
// nothing runs on a timer.
//
// What they play (phase 1): Moku Chess "Play a Friend" (a move a while after
// yours, at alley.chessLevel) and Moku Bridge "Challenge a Friend" (crosses
// the same bridge some minutes after the challenge; falls like an average
// player). Both happen lazily, when someone reads the game (matchApi.js /
// challengeApi.js): the move or result is made only if the friend was around
// at some point after it was due. If they were away the whole time, it waits
// for them, like a real friend.
//
// Phase 2 (2026-12-05): Moku Word Riddles "Riddle Race" rooms. Invited, a
// friend joins the lobby a few seconds later (or when they come back, while
// the invite is good), and in the race answers some riddles at about
// alley.riddleSeconds with alley.riddleSolvePercent chance (easier riddles
// more often). Also lazy: roomApi.js writes their wins when someone reads.

const MokuChessRules = require("./vendor/moku-chess-rules");
const MokuChessEngine = require("./vendor/moku-chess-engine");

const SLOT_MS = 30 * 60 * 1000;
const TZ_OFFSET_MS = 8 * 60 * 60 * 1000;   // Malaysia time (UTC+8, no daylight saving)
const LOOKBACK_SLOTS = 7 * 48;             // how far back "last seen" looks (a week)

// uid: never a real uid (those are 16 hex digits); the first 5 characters are
// hex so the public tag (#u + 5) looks like everyone else's.
const BOTS = [
  {
    id: "moku-min",
    uid: "a11e0-moku-min",
    displayName: "Moku Min",
    level: 9,
    highlights: [
      { icon: "🌉", title: "Favorite", value: "Moku Bridge", game: "moku-bridge" },
    ],
  },
  {
    id: "devi-moku",
    uid: "a11e1-devi-moku",
    displayName: "Devi Moku",
    level: 11,
    highlights: [
      { icon: "♟️", title: "Favorite", value: "Moku Chess", game: "moku-chess" },
    ],
  },
];

const tagOf = (bot) => `u${bot.uid.slice(0, 5)}`;
const BY_UID = new Map(BOTS.map((b) => [b.uid, b]));
const BY_TAG = new Map(BOTS.map((b) => [tagOf(b), b]));

function byUid(uid) {
  return BY_UID.get(uid) || null;
}
function byTag(tag) {
  return BY_TAG.get(tag) || null;
}
// The seat-like user object findOpponent() hands to the game APIs.
function asUser(bot) {
  return { uid: bot.uid, displayName: bot.displayName, alley: true };
}

// 32-bit FNV-1a, then a murmur3 finish (FNV alone is lopsided on strings
// that differ only in the last digits, like the slot numbers) → 0..1
function frac(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function inHours(t, cfg) {
  const d = new Date(t + TZ_OFFSET_MS);
  const h = d.getUTCHours() + d.getUTCMinutes() / 60;
  const from = cfg["alley.fromHour"], to = cfg["alley.toHour"];
  return from <= to ? h >= from && h < to : h >= from || h < to;
}

// Is this friend around at time t?
function presentAt(bot, t, cfg) {
  if (!cfg["alley.enabled"]) return false;
  const slot = Math.floor(t / SLOT_MS);
  if (!inHours(slot * SLOT_MS, cfg)) return false;
  return frac(`${bot.id}:${slot}`) * 100 < cfg["alley.presencePercent"];
}

// When this friend was last around (ms), or 0 if not in the last week.
function lastSeenAt(bot, t, cfg) {
  if (presentAt(bot, t, cfg)) return t;
  const start = Math.floor(t / SLOT_MS) * SLOT_MS;
  for (let k = 1; k <= LOOKBACK_SLOTS; k++) {
    const s = start - k * SLOT_MS;
    if (presentAt(bot, s, cfg)) return s + SLOT_MS;
  }
  return 0;
}

// The first moment in [from, until] this friend is around, or null.
function firstPresentAt(bot, from, until, cfg) {
  if (!(from <= until)) return null;
  if (presentAt(bot, from, cfg)) return from;
  for (let s = (Math.floor(from / SLOT_MS) + 1) * SLOT_MS; s <= until; s += SLOT_MS) {
    if (presentAt(bot, s, cfg)) return s;
  }
  return null;
}

// GET /players entry: like a real friend, plus `alley: true` (the hub keeps
// them out of Achievements and the room games' invite lists with it).
function playerView(bot, t, cfg) {
  const seen = lastSeenAt(bot, t, cfg);
  return {
    displayName: bot.displayName,
    tag: tagOf(bot),
    lastSeenAt: seen ? new Date(seen).toISOString() : null,
    online: presentAt(bot, t, cfg),
    you: false,
    alley: true,
    card: {
      level: bot.level,
      outfit: { look: bot.id },
      highlights: bot.highlights,
      records: {},
      plays: {},
      updatedAt: new Date(t).toISOString(),
    },
  };
}

// ---- Moku Chess ----

// How long after the last move the friend answers (ms): around
// alley.chessMoveSeconds, from half of it to one and a half times.
function chessDelayMs(match, cfg) {
  return cfg["alley.chessMoveSeconds"] * 1000 * (0.5 + frac(`${match.id}:${match.moves.length}`));
}

let engine = null;
// The friend's move (UCI) after `moves`, or null if the game is over.
function chessMove(moves, level) {
  const r = MokuChessRules.replay(moves);
  if (!r.ok || r.status) return null;
  engine = engine || MokuChessEngine(MokuChessRules.create);
  const m = engine.think(r.fen, level, r.keys);
  if (!m) return null;
  const pos = MokuChessRules.create(r.fen);
  const legal = pos.legalMoves().find((x) => x.f === m.f && x.t === m.t && (x.pr & 7) === (m.pr & 7));
  return legal ? pos.uciOf(legal) : null;
}

// ---- Moku Bridge ----

// How long after the challenge the friend crosses (ms): around alley.bridgeMinutes.
function bridgeDelayMs(ch, cfg) {
  return cfg["alley.bridgeMinutes"] * 60 * 1000 * (0.5 + frac(`${ch.id}:bridge`));
}

// Falls like an average player: each glass step is a 50/50 guess the first
// time (a wrong one is a fall, and then Moku knows that step).
function bridgeResult(ch, bot) {
  const steps = (ch.params && ch.params.steps) || 9;
  let falls = 0;
  for (let i = 0; i < steps; i++) if (frac(`${ch.seed}:${bot.id}:${i}`) < 0.5) falls++;
  return { falls };
}

// ---- Riddle Race ----

// How long after the invite the friend walks into the lobby (ms): 3–10 s,
// only so it feels like a friend tapping "Join" (no game rule hangs on it).
function roomJoinDelayMs(key, bot) {
  return 3000 + 7000 * frac(`${key}:${bot.id}:join`);
}

// The friend's answer to riddle q of a race: how long after the riddle shows
// up they get it right (ms), or null if they don't get this one.
// level: the riddle's level (1 easy, 2 medium, 3 tricky). Easy ones are
// solved more often, tricky ones less; always before the time runs out.
const LEVEL_BONUS = { 1: 20, 2: 0, 3: -20 };
function riddleAnswerMs(key, q, bot, level, limitMs, cfg) {
  const chance = Math.max(5, Math.min(95, cfg["alley.riddleSolvePercent"] + (LEVEL_BONUS[level] || 0)));
  if (frac(`${key}:${q}:${bot.id}:solve`) * 100 >= chance) return null;
  const ms = cfg["alley.riddleSeconds"] * 1000 * (0.5 + frac(`${key}:${q}:${bot.id}:time`));
  return Math.max(2000, Math.min(limitMs - 1000, ms));
}

module.exports = {
  BOTS, SLOT_MS, tagOf, byUid, byTag, asUser, presentAt, lastSeenAt, firstPresentAt, playerView,
  chessDelayMs, chessMove, bridgeDelayMs, bridgeResult, roomJoinDelayMs, riddleAnswerMs,
};
