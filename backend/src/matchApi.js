const crypto = require("crypto");
const { json } = require("./response");
const { err, parseBody, tagOf, makeAuthenticate, findOpponent } = require("./playCommon");
const MokuChessRules = require("./vendor/moku-chess-rules");
const { createSettings } = require("./settings");
const Alley = require("./alley");

// Online matches between two logged-in players (see API_SPEC.md "Matches").
// First game: Moku Chess, played like letter chess — no clock; each player
// moves when they like, and the page polls GET /matches/{id} while it is the
// other player's turn. The server replays every move with the shared rules
// (shared/moku-chess-rules.js), so a page can't sneak in an illegal move.
//
// Storage-agnostic like accountApi.js: `store` is accountStore.js (DynamoDB)
// or memoryStore.js (tests, server.js dev mock).
//
// Players are keyed by `uid` (it never changes), not the Player ID (the admin
// can rename that, and it is half of a login, so it never leaves the server).

const MATCH_ID_RE = /^[0-9a-f]{16}$/;
const UCI_RE = /^[a-h][1-8][a-h][1-8][nbrq]?$/;
const MAX_ACTIVE_MATCHES = 20;      // per player, so nobody can flood a friend with invites
const MAX_MOVES = 600;              // far past any real game; keeps an item small
const ACTIVE_TTL_SEC = 7 * 24 * 60 * 60;    // a week with no move ends it (DynamoDB TTL deletes it)
const FINISHED_TTL_SEC = 30 * 24 * 60 * 60; // finished games stay a month for the result screen

// One entry per game that can be played online.
const GAMES = {
  "moku-chess": {
    // Plays `moves` from the start; null if any move is illegal or comes after the end.
    replay(moves) {
      const r = MokuChessRules.replay(moves);
      if (!r.ok) return null;
      const end = r.status;
      // Checkmate: the side that just moved wins. Every other ending is a draw.
      const result = !end ? null : end === "checkmate" ? (r.turn === "w" ? "black" : "white") : "draw";
      return { fen: r.fen, turn: r.turn, endReason: end, result };
    },
  },
};

function seatOf(user) {
  return { uid: user.uid, name: user.displayName, tag: tagOf(user) };
}

function colorOf(match, uid) {
  if (match.white.uid === uid) return "w";
  if (match.black.uid === uid) return "b";
  return null;
}

// What a player sees of a match: names and tags, never another player's uid.
function matchView(match, uid) {
  const you = colorOf(match, uid);
  return {
    id: match.id,
    game: match.game,
    status: match.status,
    you,
    white: { name: match.white.name, tag: match.white.tag },
    black: { name: match.black.name, tag: match.black.tag },
    moves: match.moves,
    fen: match.fen,
    turn: match.turn,
    yourTurn: match.status === "active" && match.turn === you,
    version: match.version,
    result: match.result,
    endReason: match.endReason,
    createdAt: match.createdAt,
    updatedAt: match.updatedAt,
  };
}

// Each player's row in their own match list (pk PLAYER#<uid>). Kept in step
// with the match on every write, so GET /matches is one query.
function indexItems(match) {
  return ["white", "black"].map((side) => {
    const me = match[side], other = match[side === "white" ? "black" : "white"];
    return {
      uid: me.uid,
      matchId: match.id,
      game: match.game,
      status: match.status,
      you: side === "white" ? "w" : "b",
      opponent: { name: other.name, tag: other.tag },
      turn: match.turn,
      version: match.version,
      result: match.result,
      endReason: match.endReason,
      updatedAt: match.updatedAt,
      ttl: match.ttl,
    };
  });
}

function listView(row) {
  return {
    id: row.matchId,
    game: row.game,
    status: row.status,
    you: row.you,
    opponent: row.opponent,
    turn: row.turn,
    yourTurn: row.status === "active" && row.turn === row.you,
    version: row.version,
    result: row.result,
    endReason: row.endReason,
    updatedAt: row.updatedAt,
  };
}

function createMatchApi(store, config) {
  const {
    authSecret, now = () => Date.now(), newId = () => crypto.randomBytes(8).toString("hex"),
    settings = createSettings(store, { now }),
  } = config;
  if (!authSecret || authSecret.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters");
  }

  const authenticate = makeAuthenticate(store, authSecret, now);
  // Moku Alley's CPU friends can be picked (while the admin has them on).
  const alley = async (tag) => ((await settings.get())["alley.enabled"] && Alley.byTag(tag) ? Alley.asUser(Alley.byTag(tag)) : null);

  function stamp(match) {
    const t = now();
    match.updatedAt = new Date(t).toISOString();
    match.ttl = Math.floor(t / 1000) + (match.status === "active" ? ACTIVE_TTL_SEC : FINISHED_TTL_SEC);
  }

  async function activeCount(uid) {
    return (await store.listPlayerMatches(uid)).filter((r) => r.status === "active").length;
  }

  // A Moku Alley friend's turn: once their move is due (alley.chessMoveSeconds
  // after the last move) and they have been around since then, they move.
  // Made when someone reads the game; returns the match as it is now.
  async function alleyTurn(match) {
    if (match.status !== "active") return match;
    const bot = Alley.byUid(match[match.turn === "w" ? "white" : "black"].uid);
    if (!bot) return match;
    const cfg = await settings.get();
    const due = (Date.parse(match.updatedAt) || 0) + Alley.chessDelayMs(match, cfg);
    if (Alley.firstPresentAt(bot, due, now(), cfg) === null) return match;
    const uci = Alley.chessMove(match.moves, cfg["alley.chessLevel"]);
    const next = uci && GAMES[match.game].replay(match.moves.concat(uci));
    if (!next) return match;
    const updated = {
      ...match,
      moves: match.moves.concat(uci),
      fen: next.fen,
      turn: next.turn,
      version: match.version + 1,
      status: next.result ? "finished" : "active",
      result: next.result,
      endReason: next.endReason,
    };
    stamp(updated);
    try {
      await store.saveMatch(updated, match.version, indexItems(updated));
    } catch (e) {
      if (e.code !== "conflict") throw e;
      return (await store.getMatch(match.id)) || match;   // another read made the move first
    }
    return updated;
  }

  async function createMatch(user, body) {
    const game = body.game;
    if (!GAMES[game]) return err(400, "invalid_game", "This game can't be played online yet.");
    const found = await findOpponent(store, user, body.opponentTag, { alley });
    if (found.error) return found.error;
    const opponent = found.opponent;
    const color = body.color === undefined ? "random" : body.color;
    if (!["white", "black", "random"].includes(color)) return err(400, "invalid_color", "color must be white, black or random.");
    if ((await activeCount(user.uid)) >= MAX_ACTIVE_MATCHES) {
      return err(409, "too_many_matches", "Finish a game before starting a new one.");
    }
    if (!opponent.alley && (await activeCount(opponent.uid)) >= MAX_ACTIVE_MATCHES) {
      return err(409, "opponent_busy", "Your friend has too many games going.");
    }

    const meWhite = color === "white" || (color === "random" && crypto.randomInt(2) === 0);
    const start = GAMES[game].replay([]);
    const match = {
      id: newId(),
      game,
      status: "active",
      white: seatOf(meWhite ? user : opponent),
      black: seatOf(meWhite ? opponent : user),
      moves: [],
      fen: start.fen,
      turn: start.turn,
      version: 0,
      result: null,
      endReason: null,
      createdAt: new Date(now()).toISOString(),
    };
    stamp(match);
    await store.createMatch(match, indexItems(match));
    return json(201, { match: matchView(match, user.uid) });
  }

  async function listMatches(user) {
    let raw = await store.listPlayerMatches(user.uid);
    // A Moku Alley friend may have moved since: catch those games up first.
    let moved = false;
    for (const r of raw) {
      if (r.status !== "active" || r.turn === r.you || !Alley.byTag(r.opponent && r.opponent.tag)) continue;
      const match = await store.getMatch(r.matchId);
      if (match && (await alleyTurn(match)) !== match) moved = true;
    }
    if (moved) raw = await store.listPlayerMatches(user.uid);
    const rows = raw.map(listView);
    // Your turn, but the friend moved long ago (admin setting matches.inviteHours,
    // 24 by default): the hub stops listing it under Invites. The game itself
    // stays and can still be played from Moku Chess.
    const staleMs = (await settings.get())["matches.inviteHours"] * 60 * 60 * 1000;
    const t = now();
    for (const r of rows) r.inviteExpired = r.yourTurn && t - (Date.parse(r.updatedAt) || 0) >= staleMs;
    // Your turn first, then the other active games, then finished; newest first in each.
    const rank = (r) => (r.yourTurn ? 0 : r.status === "active" ? 1 : 2);
    rows.sort((a, b) => rank(a) - rank(b) || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    return json(200, { matches: rows, yourTurn: rows.filter((r) => r.yourTurn).length });
  }

  async function loadOwnMatch(user, id) {
    const match = await store.getMatch(id);
    // Someone else's match looks the same as a missing one. So does an
    // expired one: DynamoDB's TTL delete can lag a day or two, and a move
    // would otherwise bring it back to life.
    if (!match || !colorOf(match, user.uid)) return null;
    if (match.ttl && match.ttl <= Math.floor(now() / 1000)) return null;
    return match;
  }

  async function getMatch(user, id, query) {
    const found = await loadOwnMatch(user, id);
    if (!found) return err(404, "match_not_found", "This game is gone.");
    const match = await alleyTurn(found);
    // Polling: nothing new since the version the page already has → a tiny reply.
    const since = query && query.v !== undefined ? Number(query.v) : NaN;
    if (Number.isInteger(since) && since === match.version) {
      return json(200, { changed: false, version: match.version });
    }
    return json(200, { changed: true, match: matchView(match, user.uid) });
  }

  async function makeMove(user, id, body) {
    if (typeof body.move !== "string" || !UCI_RE.test(body.move)) {
      return err(400, "invalid_move", "That move isn't written right.");
    }
    if (!Number.isInteger(body.version)) return err(400, "invalid_version", "version is required.");
    const match = await loadOwnMatch(user, id);
    if (!match) return err(404, "match_not_found", "This game is gone.");
    const you = colorOf(match, user.uid);
    // A stale page (the other move already arrived, or a double tap) gets the
    // game as it is now and can redraw.
    if (body.version !== match.version) {
      return err(409, "version_conflict", "The game has moved on.", { match: matchView(match, user.uid) });
    }
    if (match.status !== "active") return err(409, "match_over", "This game is over.", { match: matchView(match, user.uid) });
    if (match.turn !== you) return err(409, "not_your_turn", "It's your friend's turn.", { match: matchView(match, user.uid) });
    if (match.moves.length >= MAX_MOVES) return err(409, "too_many_moves", "This game is too long.");

    const moves = match.moves.concat(body.move);
    const next = GAMES[match.game].replay(moves);
    if (!next) return err(400, "illegal_move", "That move isn't allowed.", { match: matchView(match, user.uid) });

    const updated = {
      ...match,
      moves,
      fen: next.fen,
      turn: next.turn,
      version: match.version + 1,
      status: next.result ? "finished" : "active",
      result: next.result,
      endReason: next.endReason,
    };
    stamp(updated);
    try {
      await store.saveMatch(updated, match.version, indexItems(updated));
    } catch (e) {
      if (e.code !== "conflict") throw e;
      const fresh = await store.getMatch(id);
      return err(409, "version_conflict", "The game has moved on.", fresh ? { match: matchView(fresh, user.uid) } : {});
    }
    return json(200, { match: matchView(updated, user.uid) });
  }

  // Giving up: the other player wins. Any time while the game is on, either turn.
  async function resign(user, id) {
    const match = await loadOwnMatch(user, id);
    if (!match) return err(404, "match_not_found", "This game is gone.");
    if (match.status !== "active") return err(409, "match_over", "This game is over.", { match: matchView(match, user.uid) });
    const you = colorOf(match, user.uid);
    const updated = {
      ...match,
      version: match.version + 1,
      status: "finished",
      result: you === "w" ? "black" : "white",
      endReason: "resign",
    };
    stamp(updated);
    try {
      await store.saveMatch(updated, match.version, indexItems(updated));
    } catch (e) {
      if (e.code !== "conflict") throw e;
      // A move landed first: try again on top of it (it may have ended the game).
      return resign(user, id);
    }
    return json(200, { match: matchView(updated, user.uid) });
  }

  return async function handler(event) {
    const method = event.requestContext?.http?.method || "GET";
    const path = (event.rawPath || "/").replace(/\/+$/, "") || "/";
    const one = /^\/matches\/([^/]+)(\/move|\/resign)?$/.exec(path);

    try {
      const isList = path === "/matches" && (method === "GET" || method === "POST");
      const isOne = one && !one[2] && method === "GET";
      const isMove = one && one[2] === "/move" && method === "POST";
      const isResign = one && one[2] === "/resign" && method === "POST";
      if (!isList && !isOne && !isMove && !isResign) return err(404, "not_found", "not found");
      if (one && !MATCH_ID_RE.test(one[1])) return err(404, "match_not_found", "This game is gone.");

      const user = await authenticate(event);
      if (!user) return err(401, "unauthorized", "Please log in again.");

      if (isOne) return await getMatch(user, one[1], event.queryStringParameters || {});
      if (isList && method === "GET") return await listMatches(user);
      if (isResign) return await resign(user, one[1]);

      const body = parseBody(event);
      if (!body) return err(400, "invalid_json", "invalid JSON body");
      if (isMove) return await makeMove(user, one[1], body);
      return await createMatch(user, body);
    } catch (e) {
      console.error(e);
      return err(500, "internal", "internal error");
    }
  };
}

let prodMatches = null;
let prodChallenges = null;
let prodRooms = null;

// Lambda entry point (MatchFunction in template.yaml): /matches, /challenges
// (challengeApi.js) and /rooms (roomApi.js) share one function — all light and play-with-friends.
exports.handler = async (event) => {
  if (!prodMatches) {
    const store = require("./accountStore");
    const { createChallengeApi } = require("./challengeApi");
    prodMatches = createMatchApi(store, { authSecret: process.env.AUTH_SECRET });
    const { createRoomApi } = require("./roomApi");
    prodChallenges = createChallengeApi(store, { authSecret: process.env.AUTH_SECRET });
    prodRooms = createRoomApi(store, { authSecret: process.env.AUTH_SECRET });
  }
  const path = event.rawPath || "";
  if (path.startsWith("/challenges")) return prodChallenges(event);
  if (path.startsWith("/rooms")) return prodRooms(event);
  return prodMatches(event);
};

exports.createMatchApi = createMatchApi;
exports.GAMES = GAMES;
