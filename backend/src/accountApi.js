const crypto = require("crypto");
const { json } = require("./response");
const token = require("./token");
const MokuOntology = require("./vendor/moku-ontology");
const { hashPin, verifyPin, needsRehash, pepperKey, burnPinCheck, isWeakPin, pinFormatOk, PIN_MAX, PIN_LOGIN_RE, PASSPHRASE_MAX } = require("./pin");
const settings = require("./settings");
const Alley = require("./alley");
const Wrap = require("./wrap");
const WebAuthn = require("./webauthn");

// Accounts + cloud save for Moku Series (see API_SPEC.md "Accounts").
// The routing/validation here is storage-agnostic: `store` is either
// accountStore.js (DynamoDB, production) or memoryStore.js (server.js dev mock).

const LOGIN_ID_RE = /^[a-z0-9_-]{3,16}$/;
// Kids can't sign up with these (the admin account is made by scripts/accounts.js).
const RESERVED_IDS = ["admin", "administrator", "root", "moku", "mokumoku", "system"];
const MAX_DISPLAY_NAME_LEN = 12;
const MAX_SAVE_BYTES = 300 * 1024; // DynamoDB items cap at 400 KB
const MAX_SAVE_KEY_LEN = 200;
const MAX_DEVICE_LEN = 40;
// Hollow (hub.html#hollow): each player's public card — what their Moku
// wears and a few highlights. Built by the hub, sent with PUT /save.
const CARD_SLOTS = ["head", "mood", "face", "neck", "hand", "bg"];
const MAX_CARD_HIGHLIGHTS = 4;
const CARD_ID_RE = /^[a-z0-9-]{1,40}$/;
const MAX_CARD_RECORDS = 40;           // one record per game (hub Achievements page)
const MAX_CARD_RECORD = 1e9;
// lastSeenAt is written at most this often per player, and anyone seen
// within ONLINE_WINDOW_MS counts as "online" in GET /players.
const SEEN_WRITE_EVERY_MS = 60 * 1000;
const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const KIN_MAX = 3;                     // GET /players/kin: how many "Birds Like You"
// Access log (admin page): kept for the admin setting logs.keepDays (720 days
// by default; each entry gets its expiry when it is written), at most 30 days
// per request.
const DAY_SEC = 24 * 60 * 60;
// Entries written before logs.keepDays existed were kept 90 days. The log
// started on LOGS_SINCE, so no day before it needs its expiry changed.
const LEGACY_LOG_DAYS = 90;
const LOGS_SINCE = "2026-10-25";
// restampLogs stops after about this much per request (the Lambda has 5 s);
// it checks between batches of 25 entries and keeps a cursor inside the day.
const RESTAMP_BUDGET_MS = 2000;
const MAX_LOG_DAYS = 30;
const MAX_LOGGED_KEYS = 30;
// GET /wrap (Moku Wrap): the whole log is read once and kept this long per Lambda.
const WRAP_CACHE_MS = 15 * 60 * 1000;
// Error reports (shared/moku-errors.js): kept until 60 days after the last one.
const ERROR_TTL_SEC = 60 * 24 * 60 * 60;
const ERROR_STATUSES = ["new", "fix", "watch", "ignore"];
const ERROR_KINDS = ["error", "rejection", "resource"];
// Save keys that change without anyone playing (sync stamps, hub streak).
const NOT_PLAY_KEYS = [/^moku:meta:/, /^moku:stats:/];

// Passkeys (Face ID / Touch ID, see webauthn.js). A challenge is a signed
// token that lives this long; at most this many passkeys per account.
const PASSKEY_CHALLENGE_SEC = 5 * 60;
const PASSKEY_TIMEOUT_MS = 2 * 60 * 1000;
const MAX_PASSKEYS = 10;
const MAX_PASSKEY_LABEL = 40;

// Every 5th wrong PIN in a row locks the ID: 15 min, then 30, 60 … up to 24 h.
const FAILS_PER_LOCK = 5;
const BASE_LOCK_MS = 15 * 60 * 1000;
const MAX_LOCK_MS = 24 * 60 * 60 * 1000;

function err(statusCode, code, message, extra = {}) {
  return json(statusCode, { error: code, message, ...extra });
}

function parseBody(event) {
  if (!event.body) return {};
  const raw = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
  try {
    const body = JSON.parse(raw);
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

function normalizeLoginId(id) {
  return typeof id === "string" ? id.trim().toLowerCase() : "";
}

// Display names end up on public leaderboards (Dreamlo), whose name field
// can't carry "#" (our name#tag separator), "*", "|", "/" or "\".
function cleanDisplayName(name) {
  if (typeof name !== "string") return "";
  return name.replace(/[\u0000-\u001f\u007f#*|/\\]/g, "").trim().slice(0, MAX_DISPLAY_NAME_LEN);
}

function sameSecret(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function lockMs(failCount) {
  const step = Math.floor(failCount / FAILS_PER_LOCK) - 1;
  return Math.min(BASE_LOCK_MS * 2 ** Math.max(0, step), MAX_LOCK_MS);
}

// What other players may see.
function publicUserView(user) {
  return {
    displayName: user.displayName,
    // Public leaderboard tag. Starts with "u", which never appears in the
    // hex device-id suffix guests get, so the two can't be confused.
    tag: `u${user.uid.slice(0, 5)}`,
  };
}

function cleanCardText(s, max) {
  return typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";
}

// Keeps only short, plain values: item ids for the outfit, short strings
// for highlights. Nothing from the save itself is ever shown to others.
function cleanCard(card, t) {
  if (!card || typeof card !== "object" || Array.isArray(card)) return null;
  const outfit = {};
  const src = card.outfit && typeof card.outfit === "object" ? card.outfit : {};
  for (const slot of CARD_SLOTS) {
    if (typeof src[slot] === "string" && CARD_ID_RE.test(src[slot])) outfit[slot] = src[slot];
  }
  const highlights = (Array.isArray(card.highlights) ? card.highlights : [])
    .slice(0, MAX_CARD_HIGHLIGHTS)
    .map((h) => (h && typeof h === "object" ? {
      icon: cleanCardText(h.icon, 8),
      title: cleanCardText(h.title, 32),
      value: cleanCardText(h.value, 40),
      game: typeof h.game === "string" && CARD_ID_RE.test(h.game) ? h.game : "",
    } : null))
    .filter((h) => h && h.title);
  // records: { gameId: number } for the Achievements Top 3 (whole numbers, 0..1e9)
  const records = {};
  const rsrc = card.records && typeof card.records === "object" && !Array.isArray(card.records) ? card.records : {};
  for (const id of Object.keys(rsrc).slice(0, MAX_CARD_RECORDS)) {
    const v = rsrc[id];
    if (CARD_ID_RE.test(id) && typeof v === "number" && Number.isFinite(v) && v > 0) records[id] = Math.min(MAX_CARD_RECORD, Math.round(v));
  }
  // plays: { gameId: number } = how many times this player started each game from the hub
  // (Achievements sorts games by everyone's total). Whole numbers, 0..1e9.
  const plays = {};
  const psrc = card.plays && typeof card.plays === "object" && !Array.isArray(card.plays) ? card.plays : {};
  for (const id of Object.keys(psrc).slice(0, MAX_CARD_RECORDS)) {
    const v = psrc[id];
    if (CARD_ID_RE.test(id) && typeof v === "number" && Number.isFinite(v) && v > 0) plays[id] = Math.min(MAX_CARD_RECORD, Math.round(v));
  }
  const out = { outfit, highlights, records, plays, updatedAt: new Date(t).toISOString() };
  if (Number.isInteger(card.level) && card.level > 0 && card.level < 10000) out.level = card.level;
  return out;
}

// What the player sees about themselves.
function publicUser(user) {
  return { loginId: user.loginId, ...publicUserView(user), ...(isAdmin(user) ? { admin: true } : {}) };
}

function isAdmin(user) {
  return user?.role === "admin";
}

// What the admin page sees about each account (never the PIN hash).
function adminView(user, save, t) {
  return {
    loginId: user.loginId,
    ...publicUserView(user),
    admin: isAdmin(user),
    createdAt: user.createdAt || null,
    lastSeenAt: user.lastSeenAt ? new Date(user.lastSeenAt).toISOString() : null,
    online: !!user.lastSeenAt && t - user.lastSeenAt < ONLINE_WINDOW_MS,
    failCount: user.failCount || 0,
    lockedUntil: user.lockedUntil > t ? new Date(user.lockedUntil).toISOString() : null,
    // Digits in their PIN (set when the PIN is set, or at their next login;
    // null = not known yet). Lets the parent see who still has an old short PIN.
    pinLength: user.pinLen || null,
    // Face ID / Touch ID keys (just how many; listUsers leaves the keys out).
    passkeys: user.passkeyCount ?? (user.passkeys || []).length,
    ...(isAdmin(user) ? { passphraseSet: !!(user.passHash || user.hasPass) } : {}),
    save: save ? { rev: save.rev, updatedAt: save.updatedAt, device: save.device || "" } : null,
  };
}

// Same rough labels as shared/moku-account.js deviceLabel().
function deviceFromUA(ua) {
  ua = String(ua || "");
  if (/iPad/.test(ua)) return "iPad";
  if (/iPhone|iPod/.test(ua)) return "iPhone";
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Android phone" : "Android tablet";
  if (/CrOS/.test(ua)) return "Chromebook";
  if (/Macintosh/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  return ua ? "Browser" : "";
}

// Save keys whose values differ between two saves (added, changed or removed).
function changedKeys(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys]
    .filter((k) => before[k] !== after[k] && !NOT_PLAY_KEYS.some((re) => re.test(k)))
    .sort();
}

// Validates and trims an error report from the browser. null = drop it.
function cleanErrorReport(body, device, userAgent, at) {
  const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
  const int = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
  const message = str(body.message, 500).trim();
  if (!message) return null;
  return {
    at,
    page: str(body.page, 100).replace(/[^\w.\-/]/g, "") || "unknown",
    message,
    source: str(body.source, 300),
    line: int(body.line),
    col: int(body.col),
    stack: str(body.stack, 4000),
    version: str(body.version, 60),
    kind: ERROR_KINDS.includes(body.kind) ? body.kind : "error",
    url: str(body.url, 300),
    device,
    userAgent: str(userAgent, 300),
  };
}

// Same page + message + file + line = the same error.
function errorSignature(r) {
  const file = r.source.split(/[?#]/)[0];
  return crypto
    .createHash("sha256")
    .update([r.page, r.message.slice(0, 200), file, r.line].join("|"))
    .digest("hex")
    .slice(0, 16);
}

// Most important first: "fix" / "new" before "watch" / "ignore", then how
// many players hit it, how often, and how recently.
const ERROR_STATUS_ORDER = { fix: 0, new: 1, watch: 2, ignore: 3 };
function errorRank(a, b) {
  const order = (e) => ERROR_STATUS_ORDER[e.status] ?? 1;
  return order(a) - order(b) || b.users.length - a.users.length || b.count - a.count ||
    (b.lastAt || "").localeCompare(a.lastAt || "");
}

// Shared by sign-up and the admin page. Returns an error response or null.
function checkLoginId(loginId) {
  if (!LOGIN_ID_RE.test(loginId)) return err(400, "invalid_login_id", "Player ID: 3–16 letters, numbers, - or _.");
  if (RESERVED_IDS.includes(loginId)) return err(409, "id_taken", "That Player ID is already taken.");
  return null;
}
// A new or changed PIN: minLength = the admin setting auth.pinMinLength.
function checkPin(pin, minLength) {
  if (!pinFormatOk(pin, minLength)) {
    return err(400, "invalid_pin", `PIN: ${minLength}–${PIN_MAX} numbers.`, { minLength, maxLength: PIN_MAX });
  }
  if (isWeakPin(pin)) return err(400, "weak_pin", "That PIN is too easy to guess (like 1212, 123123 or a birthday).");
  return null;
}

// The admin page's session: its own token, marked `adm` and short-lived,
// only from POST /auth/admin-login (passphrase). A hub token made with the
// admin's PIN can play games but can't open /admin/*. `av` (passphrase
// version) logs admin sessions out when the passphrase changes.
const ADMIN_TOKEN_TTL_SEC = 12 * 60 * 60;

function issueToken(user, secret, now) {
  return token.sign(
    { lid: user.loginId, uid: user.uid, name: user.displayName, tv: user.tv },
    secret,
    now
  );
}
function issueAdminToken(user, secret, now) {
  return token.sign(
    { lid: user.loginId, uid: user.uid, name: user.displayName, tv: user.tv, adm: 1, av: user.passVer || 0 },
    secret,
    now,
    ADMIN_TOKEN_TTL_SEC
  );
}

function createAccountApi(store, config) {
  const { authSecret, inviteCode, maxUsers = 100, now = () => Date.now(), restampBudgetMs = RESTAMP_BUDGET_MS } = config;
  // Sites a passkey may be made / used on (exact origins; the RP ID is the
  // host). From the API's CORS origins in production; empty = passkeys off.
  const passkeyOrigins = (config.passkeyOrigins || []).filter((o) => /^(https:\/\/[a-z0-9.-]+|http:\/\/localhost(:\d+)?)$/.test(o));
  if (!authSecret || authSecret.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters");
  }
  const gameSettings = settings.createSettings(store, { now });
  const pepper = pepperKey(authSecret);
  const pinMinLength = async () => (await gameSettings.get())["auth.pinMinLength"];

  // Resolves the bearer token to the current user record, or null.
  // The `tv` (token version) check makes a PIN change log out other devices.
  async function authenticate(event) {
    const header = event.headers?.authorization || event.headers?.Authorization || "";
    const match = /^Bearer\s+(\S+)$/i.exec(header);
    const payload = match && token.verify(match[1], authSecret, now());
    if (!payload) return null;
    const user = await store.getUser(payload.lid);
    if (!user || user.uid !== payload.uid || user.tv !== payload.tv) return null;
    user.adminSession = isAdmin(user) && payload.adm === 1 && payload.av === (user.passVer || 0) && !!user.passHash;
    await markSeen(user);
    // The admin may rename someone; GET /auth/me hands out a fresh token then.
    user.tokenIsStale = payload.name !== user.displayName;
    return user;
  }

  // Access log for the admin page. Best effort: never fails the request.
  // Never pass PINs in `detail`.
  async function record(type, who, detail, device) {
    try {
      // Read fresh, not through the one-minute cache: an entry written just
      // after the admin changes the setting must get the new value.
      let keepDays = settings.defaults()["logs.keepDays"];
      try {
        keepDays = settings.resolve(await store.getSettings())["logs.keepDays"];
      } catch (e) {
        console.error(e);   // settings unreadable: keep the log for the default time
      }
      await store.addLog(
        {
          at: new Date(now()).toISOString(),
          type,
          loginId: who?.loginId || null,
          displayName: who?.displayName || null,
          device: device || "",
          ...(detail ? { detail } : {}),
        },
        keepDays * DAY_SEC
      );
    } catch (e) {
      console.error(e);
    }
  }

  // Feeds the "online" list. Best effort: a failed write never fails the request.
  async function markSeen(user) {
    const t = now();
    if (user.lastSeenAt && t - user.lastSeenAt < SEEN_WRITE_EVERY_MS) return;
    user.lastSeenAt = t;
    try {
      await store.updateUser(user.loginId, { lastSeenAt: t });
    } catch (e) {
      console.error(e);
    }
  }

  // Everyone with an account, newest activity first. Only display names and
  // public tags — never the Player ID, which is half of someone's login.
  async function listPlayers(me) {
    const t = now();
    const players = (await store.listUsers()).filter((u) => !isAdmin(u)).map((u) => ({
      ...publicUserView(u),
      lastSeenAt: u.lastSeenAt ? new Date(u.lastSeenAt).toISOString() : null,
      online: !!u.lastSeenAt && t - u.lastSeenAt < ONLINE_WINDOW_MS,
      you: u.uid === me.uid,
      card: u.card || null,
    }));
    // Moku Alley's CPU friends (alley.js), while the admin has them on.
    const cfg = await gameSettings.get();
    if (cfg["alley.enabled"]) for (const bot of Alley.BOTS) players.push(Alley.playerView(bot, t, cfg));
    players.sort((a, b) => (b.lastSeenAt || "").localeCompare(a.lastSeenAt || ""));
    return json(200, { players, onlineWindowSec: ONLINE_WINDOW_MS / 1000 });
  }

  // The Hollow's "Birds Like You" (hollow.html): the same meaning network as
  // the page (shared/moku-ontology.js), run over every public card. Only the
  // cards go in, so nothing new about anyone is revealed — the server just
  // saves each device from downloading and comparing everyone.
  //   kin      up to KIN_MAX players most like you
  //   surprise one player with no game in common but something in common anyway
  async function listKin(me) {
    const t = now();
    const users = (await store.listUsers()).filter((u) => !isAdmin(u));
    const self = users.find((u) => u.uid === me.uid) || me;
    const mine = MokuOntology.profile(self.card, { name: "You" });
    const view = (u, c) => ({
      ...publicUserView(u),
      online: !!u.lastSeenAt && t - u.lastSeenAt < ONLINE_WINDOW_MS,
      score: c.score,
      sharedGames: c.sharedGames,
      link: { type: c.best.type, emoji: c.best.emoji, text: c.best.text },
    });
    const found = [];
    if (!mine.empty) {
      for (const u of users) {
        if (u.uid === me.uid || !u.card) continue;
        const c = MokuOntology.compare(mine, MokuOntology.profile(u.card, { name: u.displayName }));
        if (c.best) found.push({ u, c });
      }
    }
    const byTag = (a, b) => (publicUserView(a.u).tag < publicUserView(b.u).tag ? -1 : 1);
    const surprise = found
      .filter((f) => !f.c.sharedGames.length && f.c.best.surprise >= 0.5)
      .sort((a, b) => b.c.best.rank - a.c.best.rank || byTag(a, b))[0] || null;
    const kin = found
      .filter((f) => f !== surprise)
      .sort((a, b) => b.c.score - a.c.score || byTag(a, b))
      .slice(0, KIN_MAX);
    return json(200, {
      me: { spirit: mine.spirit, text: MokuOntology.describe(mine) },
      kin: kin.map((f) => view(f.u, f.c)),
      surprise: surprise ? view(surprise.u, surprise.c) : null,
    });
  }

  async function register(body, device) {
    if (!inviteCode) return err(403, "registration_closed", "New accounts are closed.");
    if (!sameSecret(String(body.inviteCode || "").trim(), inviteCode)) {
      return err(403, "bad_invite", "That invite code doesn't work.");
    }
    return createAccount(body, null, device);
  }

  // Sign-up (admin = null: log the new player in) or the admin page adding someone.
  async function createAccount(body, admin, device) {
    const signIn = !admin;
    const loginId = normalizeLoginId(body.loginId);
    const pin = String(body.pin ?? "");
    const invalid = checkLoginId(loginId) || checkPin(pin, await pinMinLength());
    if (invalid) return invalid;
    const displayName = cleanDisplayName(body.displayName) || loginId.slice(0, MAX_DISPLAY_NAME_LEN);

    const user = {
      loginId,
      uid: crypto.randomBytes(8).toString("hex"),
      displayName,
      pinHash: await hashPin(pin, pepper),
      pinLen: pin.length,
      tv: 1,
      failCount: 0,
      lockedUntil: 0,
      lastSeenAt: signIn ? now() : 0,
      createdAt: new Date(now()).toISOString(),
    };
    try {
      await store.createUser(user, maxUsers);
    } catch (e) {
      if (e.code === "id_taken") return err(409, "id_taken", "That Player ID is already taken.");
      if (e.code === "full") return err(403, "full", "Moku Series is full right now.");
      throw e;
    }
    if (!signIn) {
      await record("admin_create", user, { by: admin.loginId }, device);
      return json(201, { user: adminView(user, null, now()) });
    }
    await record("register", user, null, device);
    return json(201, { token: issueToken(user, authSecret, now()), user: publicUser(user) });
  }

  // ---------- admin (role "admin", see scripts/accounts.js create-admin) ----------

  async function adminListUsers() {
    const [users, saves] = await Promise.all([store.listUsers(), store.listSaves()]);
    const saveOf = new Map(saves.map((sv) => [sv.loginId, sv]));
    const t = now();
    const list = users
      .map((u) => adminView(u, saveOf.get(u.loginId), t))
      .sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
    return json(200, { users: list, count: users.filter((u) => !u.uncounted).length, maxUsers });
  }

  // Change any of: displayName, pin (logs their devices out), unlock,
  // loginId (moves the account + save; also logs their devices out).
  async function adminUpdateUser(admin, loginId, body, device) {
    const target = await store.getUser(loginId);
    if (!target) return err(404, "not_found", "No such player.");
    const fields = {};
    if (body.displayName !== undefined) {
      const name = cleanDisplayName(body.displayName);
      if (!name) return err(400, "invalid_name", "Name can't be empty.");
      fields.displayName = name;
    }
    if (body.pin) {
      const invalid = checkPin(String(body.pin), await pinMinLength());
      if (invalid) return invalid;
      fields.pinHash = await hashPin(String(body.pin), pepper);
      fields.pinLen = String(body.pin).length;
      fields.tv = target.tv + 1;
    }
    if (body.clearPasskeys) {
      // The admin's own passkey is cleared with scripts/accounts.js (so a
      // stolen admin page session can't swap it).
      if (isAdmin(target)) return err(400, "use_cli", "Clear the admin passkey with scripts/accounts.js.");
      fields.passkeys = [];
    }
    if (body.pin || body.unlock) {
      fields.failCount = 0;
      fields.lockedUntil = 0;
    }
    const newId = body.loginId === undefined ? loginId : normalizeLoginId(body.loginId);
    if (newId !== loginId) {
      // Reserved IDs are fine for the admin account itself.
      const invalid = isAdmin(target) && LOGIN_ID_RE.test(newId) ? null : checkLoginId(newId);
      if (invalid) return invalid;
      fields.tv = (fields.tv || target.tv) + 1;
      try {
        await store.renameUser(loginId, newId, fields);
      } catch (e) {
        if (e.code === "id_taken") return err(409, "id_taken", "That Player ID is already taken.");
        throw e;
      }
    } else if (Object.keys(fields).length) {
      await store.updateUser(loginId, fields);
    }
    const changes = [];
    if (newId !== loginId) changes.push("loginId");
    if (fields.displayName) changes.push("displayName");
    if (body.pin) changes.push("pin");
    else if (body.unlock) changes.push("unlock");
    if (body.clearPasskeys) changes.push("passkeys");
    const saves = await store.listSaves();
    const updated = await store.getUser(newId);
    if (changes.length) {
      await record("admin_update", updated, {
        by: admin.loginId, changes,
        ...(newId !== loginId ? { from: loginId } : {}),
        ...(fields.displayName && fields.displayName !== target.displayName ? { fromName: target.displayName } : {}),
      }, device);
    }
    return json(200, { user: adminView(updated, saves.find((sv) => sv.loginId === newId), now()) });
  }

  async function adminDeleteUser(me, loginId, device) {
    if (loginId === me.loginId) return err(400, "cannot_delete_self", "You can't delete your own admin account.");
    const target = await store.getUser(loginId);
    try {
      await store.deleteUser(loginId);
    } catch (e) {
      if (e.code === "not_found") return err(404, "not_found", "No such player.");
      throw e;
    }
    await record("admin_delete", target, { by: me.loginId }, device);
    return json(200, { deleted: loginId });
  }

  // Brings the expiry of entries already written in line with logs.keepDays
  // (written time + that many days), so the setting covers the whole log, not
  // only what is written after a change. Oldest day first (closest to being
  // deleted), as many days as fit in RESTAMP_BUDGET_MS; the rest continues on
  // the next call. Runs when the admin opens the log or changes settings.
  // Best effort: never fails the request.
  async function restampLogs() {
    try {
      const keepDays = settings.resolve(await store.getSettings())["logs.keepDays"];
      let state = await store.getLogTtlState();
      if (!state) state = { days: LEGACY_LOG_DAYS, next: null };
      if (state.days !== keepDays) state = { days: keepDays, next: LOGS_SINCE };
      if (!state.next) return;
      const today = new Date(now()).toISOString().slice(0, 10);
      const deadline = Date.now() + restampBudgetMs;
      let day = state.next;
      let cursor = state.cursor || null;
      while (day) {
        ({ cursor } = await store.restampLogs(day, keepDays * DAY_SEC, { start: cursor, deadline }));
        if (cursor) break;   // out of time in the middle of this day
        day = day < today ? new Date(Date.parse(day) + DAY_SEC * 1000).toISOString().slice(0, 10) : null;
        if (Date.now() >= deadline) break;
      }
      await store.putLogTtlState({ days: keepDays, next: day, cursor, updatedAt: new Date(now()).toISOString() });
    } catch (e) {
      console.error(e);
    }
  }

  // GET /admin/logs?days=7&loginId=aoi — newest first.
  async function adminListLogs(query) {
    await restampLogs();
    const days = Math.min(Math.max(parseInt(query.days, 10) || 7, 1), MAX_LOG_DAYS);
    const only = query.loginId ? normalizeLoginId(query.loginId) : null;
    const today = now();
    const lists = await Promise.all(
      Array.from({ length: days }, (_, i) => store.listLogs(new Date(today - i * 86400000).toISOString().slice(0, 10)))
    );
    let logs = lists.flat();
    if (only) logs = logs.filter((l) => l.loginId === only || l.detail?.from === only);
    logs.sort((a, b) => b.at.localeCompare(a.at));
    return json(200, { logs, days });
  }

  // GET /wrap — Moku Wrap 2026 (wrap.js). Reads every day of the log since
  // the accounts started, once per WRAP_CACHE_MS, and answers for this player.
  let wrapCache = null;
  async function getWrap(user) {
    const t = now();
    const users = await store.listUsers();
    if (!wrapCache || t - wrapCache.at > WRAP_CACHE_MS) {
      const lists = await Promise.all(Wrap.logDays(t).map((d) => store.listAllLogs(d)));
      const admins = new Set(users.filter(isAdmin).map((u) => u.loginId));
      wrapCache = { at: t, agg: Wrap.aggregate(lists.flat(), admins) };
    }
    // medals and my outfit come from the public cards (fresh each time)
    const self = users.find((u) => u.uid === user.uid) || user;
    return json(200, {
      ...Wrap.view(wrapCache.agg, user, t),
      medals: Wrap.medals(users.filter((u) => !isAdmin(u)), user),
      outfit: (self.card && self.card.outfit) || null,
    });
  }

  // POST /errors — no login needed (guests' errors count too). A logged-in
  // player's token comes in the body so the request stays a simple CORS
  // request (no preflight); it only adds who was affected.
  async function reportError(body, device, userAgent) {
    const report = cleanErrorReport(body, device, userAgent, new Date(now()).toISOString());
    if (!report) return err(400, "invalid_report", "message is required");
    const who = typeof body.auth === "string" ? token.verify(body.auth, authSecret, now()) : null;
    await store.recordError(errorSignature(report), report, who?.lid || null, ERROR_TTL_SEC);
    return json(200, { ok: true });
  }

  // Settings (settings.js): GET shows each one with its default, PUT changes them.
  async function adminGetSettings() {
    return json(200, settings.view(await store.getSettings()));
  }

  // { values: { "<key>": number | null } } — null puts a setting back to its default.
  async function adminPutSettings(admin, body, device) {
    const stored = await store.getSettings();
    const res = settings.applyPatch(stored, body.values);
    if (res.error) return err(400, "invalid_setting", res.error.message, { key: res.error.key });
    if (!res.changes.length) return json(200, settings.view(stored));
    const saved = { values: res.overrides, updatedAt: new Date(now()).toISOString(), updatedBy: admin.loginId };
    await store.putSettings(saved);
    await record("admin_settings", admin, { by: admin.loginId, changes: res.changes }, device);
    if (res.changes.some((c) => c.key === "logs.keepDays")) await restampLogs();
    return json(200, settings.view(saved));
  }

  async function adminListErrors() {
    const errors = (await store.listErrors()).sort(errorRank);
    return json(200, { errors });
  }

  async function adminUpdateError(sig, body) {
    const fields = {};
    if (body.status !== undefined) {
      if (!ERROR_STATUSES.includes(body.status)) return err(400, "invalid_status", "status: new, fix, watch or ignore");
      fields.status = body.status;
    }
    if (body.note !== undefined) fields.note = String(body.note).slice(0, 500);
    if (!Object.keys(fields).length) return err(400, "invalid_request", "nothing to change");
    try {
      await store.updateError(sig, fields);
    } catch (e) {
      if (e.code === "not_found") return err(404, "not_found", "No such error.");
      throw e;
    }
    return json(200, { updated: sig });
  }

  async function login(body, device) {
    const loginId = normalizeLoginId(body.loginId);
    const pin = String(body.pin ?? "");
    const badCredentials = () => err(401, "bad_credentials", "Player ID or PIN is wrong.");
    if (!LOGIN_ID_RE.test(loginId) || !PIN_LOGIN_RE.test(pin)) return badCredentials();

    const user = await store.getUser(loginId);
    if (!user) {
      await burnPinCheck(pin);
      await record("login_failed", { loginId }, { reason: "unknown_id" }, device);
      return badCredentials();
    }
    const t = now();
    if (user.lockedUntil > t) {
      await record("login_failed", user, { reason: "locked" }, device);
      return err(429, "locked", "Too many tries. Please wait and try again.", {
        retryAfterSec: Math.ceil((user.lockedUntil - t) / 1000),
      });
    }
    if (!(await verifyPin(pin, user.pinHash, pepper))) {
      const failCount = (user.failCount || 0) + 1;
      const locking = failCount % FAILS_PER_LOCK === 0;
      const lockedUntil = locking ? t + lockMs(failCount) : user.lockedUntil || 0;
      await store.updateUser(loginId, { failCount, lockedUntil });
      await record(locking ? "locked" : "login_failed", user, { reason: "wrong_pin", failCount }, device);
      if (locking) {
        return err(429, "locked", "Too many tries. Please wait and try again.", {
          retryAfterSec: Math.ceil((lockedUntil - t) / 1000),
        });
      }
      return badCredentials();
    }
    // pinLen: learn the length of PINs set before it was recorded.
    const rehash = needsRehash(user.pinHash, pepper) ? { pinHash: await hashPin(pin, pepper) } : {};
    await store.updateUser(loginId, { failCount: 0, lockedUntil: 0, lastSeenAt: t, pinLen: pin.length, ...rehash });
    await record("login", user, null, device);
    return json(200, { token: issueToken(user, authSecret, t), user: publicUser(user) });
  }

  // admin.html: ID + passphrase (set with scripts/accounts.js admin-passphrase).
  // Its own wrong-try counter and lock, so guessing at the admin page can't
  // lock the admin out of the hub, and the other way round. Same answer and
  // the same scrypt work for "no such ID", "not the admin" and "wrong".
  async function adminLogin(body, device, origin) {
    const loginId = normalizeLoginId(body.loginId);
    const pass = String(body.passphrase ?? "");
    const bad = () => err(401, "bad_credentials", "ID or passphrase is wrong.");
    if (!LOGIN_ID_RE.test(loginId) || !pass || pass.length > PASSPHRASE_MAX) return bad();
    const user = await store.getUser(loginId);
    if (!user || !isAdmin(user)) {
      await burnPinCheck(pass);
      await record("login_failed", { loginId }, { reason: "admin_unknown", admin: true }, device);
      return bad();
    }
    const t = now();
    if (user.passLockedUntil > t) {
      await record("login_failed", user, { reason: "locked", admin: true }, device);
      return err(429, "locked", "Too many tries. Please wait and try again.", {
        retryAfterSec: Math.ceil((user.passLockedUntil - t) / 1000),
      });
    }
    if (!user.passHash) {
      await burnPinCheck(pass);
      return err(403, "passphrase_not_set", "Set the admin passphrase first.");
    }
    if (!(await verifyPin(pass, user.passHash, pepper))) {
      const passFail = (user.passFail || 0) + 1;
      const locking = passFail % FAILS_PER_LOCK === 0;
      const passLockedUntil = locking ? t + lockMs(passFail) : user.passLockedUntil || 0;
      await store.updateUser(loginId, { passFail, passLockedUntil });
      await record(locking ? "locked" : "login_failed", user, { reason: "wrong_passphrase", failCount: passFail, admin: true }, device);
      if (locking) {
        return err(429, "locked", "Too many tries. Please wait and try again.", {
          retryAfterSec: Math.ceil((passLockedUntil - t) / 1000),
        });
      }
      return bad();
    }
    const rehash = needsRehash(user.passHash, pepper) ? { passHash: await hashPin(pass, pepper) } : {};
    await store.updateUser(loginId, { passFail: 0, passLockedUntil: 0, ...rehash });
    // Second step: Face ID / Touch ID. The first time (no admin passkey yet)
    // the passphrase lets the admin make one; after that it is required.
    return adminPasskeyStep(user, origin);
  }

  // ---------- passkeys (Face ID / Touch ID) ----------

  const b64url = (s) => Buffer.from(s, "utf8").toString("base64url");
  // A challenge works once: synced passkeys often keep the signature counter
  // at 0, so the counter can't stop a replayed assertion.
  const spend = (step) => typeof step.n === "string" && store.useOnce(`pk:${step.n}`, PASSKEY_CHALLENGE_SEC + 60);
  const challengeFor = (payload) => b64url(token.sign({ ...payload, n: crypto.randomBytes(9).toString("base64url") }, authSecret, now(), PASSKEY_CHALLENGE_SEC));
  const rpOf = (origin) => (passkeyOrigins.includes(origin) ? new URL(origin).hostname : null);
  const passkeysOff = () => err(404, "passkeys_off", "Face ID login isn't available here.");
  const descriptor = (c) => ({ type: "public-key", id: c.id });

  function creationOptions(user, rpId, challenge, exclude) {
    return {
      challenge,
      rp: { id: rpId, name: "Moku Series" },
      // uid, not the Player ID: the ID is half of the login and can be renamed.
      user: { id: b64url(user.uid), name: user.displayName, displayName: user.displayName },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "required", requireResidentKey: true, userVerification: "required" },
      excludeCredentials: exclude.map(descriptor),
      attestation: "none",
      timeout: PASSKEY_TIMEOUT_MS,
    };
  }

  function keptCredential(made, rpId, extra) {
    return { ...made.credential, rp: rpId, at: new Date(now()).toISOString(), used: null, ...extra };
  }

  async function adminPasskeyStep(user, origin) {
    const rpId = rpOf(origin);
    if (!rpId) return err(400, "origin_not_allowed", "Open the admin page from the Moku Series site.");
    const mine = (user.passkeys || []).filter((c) => c.admin);
    const here = mine.filter((c) => c.rp === rpId);
    if (mine.length && !here.length) {
      return err(403, "passkey_other_site", "Your admin passkey was made on another site.", { site: mine[0].rp });
    }
    const mode = mine.length ? "verify" : "setup";
    const challenge = challengeFor({ p: "pka", lid: user.loginId, av: user.passVer || 0, mode, rp: rpId });
    const options = mode === "setup"
      ? creationOptions(user, rpId, challenge, [])
      : { challenge, rpId, allowCredentials: here.map(descriptor), userVerification: "required", timeout: PASSKEY_TIMEOUT_MS };
    return json(200, { passkey: { mode, options } });
  }

  async function adminPasskeyFinish(body, device) {
    const bad = () => err(401, "passkey_failed", "Face ID / Touch ID didn't work. Please try again.");
    const cred = body.credential;
    const setup = typeof cred?.response?.attestationObject === "string";
    let step, made, assertion;
    try {
      if (setup) {
        made = WebAuthn.verifyRegistration(cred, passkeyOrigins);
        step = token.verify(made.challenge, authSecret, now());
      } else {
        assertion = WebAuthn.readAssertion(cred, passkeyOrigins);
        step = token.verify(assertion.cd.challenge, authSecret, now());
      }
    } catch {
      return bad();
    }
    if (!step || step.p !== "pka" || step.mode !== (setup ? "setup" : "verify")) return bad();
    const user = await store.getUser(step.lid);
    if (!user || !isAdmin(user) || (user.passVer || 0) !== step.av || !user.passHash) return bad();
    const mine = (user.passkeys || []).filter((c) => c.admin);
    const t = now();
    if (setup) {
      if (mine.length || made.rpId !== step.rp) return bad();   // set up once; the CLI clears it
      if (!(await spend(step))) return bad();
      const passkeys = [...(user.passkeys || []), keptCredential(made, made.rpId, { admin: true, label: cleanLabel(body.label) || device, used: new Date(t).toISOString() })];
      await store.updateUser(user.loginId, { passkeys, lastSeenAt: t });
      await record("passkey_add", user, { admin: true }, device);
    } else {
      const c = mine.find((k) => k.id === assertion.id && k.rp === assertion.cd.rpId);
      if (!c) return bad();
      try {
        c.count = WebAuthn.verifyAssertion(assertion, c);
      } catch {
        await record("login_failed", user, { reason: "passkey", admin: true }, device);
        return bad();
      }
      if (!(await spend(step))) return bad();
      c.used = new Date(t).toISOString();
      await store.updateUser(user.loginId, { passkeys: user.passkeys, lastSeenAt: t });
    }
    await record("login", user, { admin: true, passkey: true }, device);
    return json(200, { token: issueAdminToken(user, authSecret, t), user: publicUser(user) });
  }

  function cleanLabel(s) {
    return typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, MAX_PASSKEY_LABEL) : "";
  }

  // POST /auth/passkey/options {purpose: "login"} — anyone; {purpose: "register"} — logged in.
  async function passkeyOptions(event, body) {
    const rpId = rpOf(event.headers?.origin || event.headers?.Origin);
    if (!rpId) return passkeysOff();
    if (body.purpose === "login") {
      return json(200, { options: { challenge: challengeFor({ p: "pkl", rp: rpId }), rpId, userVerification: "required", timeout: PASSKEY_TIMEOUT_MS } });
    }
    if (body.purpose !== "register") return err(400, "invalid_purpose", "purpose must be login or register");
    const user = await authenticate(event);
    if (!user) return err(401, "unauthorized", "Please log in again.");
    const mine = user.passkeys || [];
    if (mine.length >= MAX_PASSKEYS) return err(403, "too_many_passkeys", "This account has too many Face ID logins. Ask a parent to clear them.");
    const challenge = challengeFor({ p: "pkr", lid: user.loginId, uid: user.uid, tv: user.tv, rp: rpId });
    return json(200, { options: creationOptions(user, rpId, challenge, mine.filter((c) => c.rp === rpId)) });
  }

  // POST /auth/passkey/register (logged in): keep the new passkey.
  async function passkeyRegister(user, body, device) {
    let made, step;
    try {
      made = WebAuthn.verifyRegistration(body.credential, passkeyOrigins);
      step = token.verify(made.challenge, authSecret, now());
    } catch {
      step = null;
    }
    if (!step || step.p !== "pkr" || step.lid !== user.loginId || step.uid !== user.uid || step.tv !== user.tv || step.rp !== made.rpId) {
      return err(400, "passkey_failed", "Face ID / Touch ID didn't work. Please try again.");
    }
    const mine = user.passkeys || [];
    if (mine.length >= MAX_PASSKEYS) return err(403, "too_many_passkeys", "This account has too many Face ID logins. Ask a parent to clear them.");
    if (mine.some((c) => c.id === made.credential.id)) return json(200, { passkeys: mine.length });
    const passkeys = [...mine, keptCredential(made, made.rpId, { label: cleanLabel(body.label) || device })];
    await store.updateUser(user.loginId, { passkeys });
    await record("passkey_add", user, null, device);
    return json(201, { passkeys: passkeys.length });
  }

  // POST /auth/passkey/login: no Player ID needed — the passkey says whose it is.
  async function passkeyLogin(body, device) {
    const bad = () => err(401, "passkey_failed", "That Face ID login isn't set up for Moku here. Use your PIN.");
    let a, step;
    try {
      a = WebAuthn.readAssertion(body.credential, passkeyOrigins);
      step = token.verify(a.cd.challenge, authSecret, now());
    } catch {
      return bad();
    }
    if (!step || step.p !== "pkl" || step.rp !== a.cd.rpId || !a.userHandle) return bad();
    const row = (await store.listUsers()).find((u) => u.uid === a.userHandle);
    const user = row && (await store.getUser(row.loginId));
    const c = user && (user.passkeys || []).find((k) => k.id === a.id && k.rp === a.cd.rpId);
    if (!c) {
      await record("login_failed", user || { loginId: "?" }, { reason: "passkey_unknown" }, device);
      return bad();
    }
    try {
      c.count = WebAuthn.verifyAssertion(a, c);
    } catch {
      await record("login_failed", user, { reason: "passkey" }, device);
      return bad();
    }
    if (!(await spend(step))) return bad();
    const t = now();
    c.used = new Date(t).toISOString();
    await store.updateUser(user.loginId, { passkeys: user.passkeys, lastSeenAt: t });
    await record("login", user, { passkey: true }, device);
    return json(200, { token: issueToken(user, authSecret, t), user: publicUser(user) });
  }

  async function changePin(user, body, device) {
    if (!(await verifyPin(String(body.currentPin ?? ""), user.pinHash, pepper))) {
      return err(401, "bad_credentials", "Current PIN is wrong.");
    }
    const pin = String(body.newPin ?? "");
    const invalid = checkPin(pin, await pinMinLength());
    if (invalid) return invalid;
    const updated = { ...user, pinHash: await hashPin(pin, pepper), pinLen: pin.length, tv: user.tv + 1 };
    await store.updateUser(user.loginId, { pinHash: updated.pinHash, pinLen: pin.length, tv: updated.tv });
    await record("pin_change", user, null, device);
    return json(200, { token: issueToken(updated, authSecret, now()), user: publicUser(updated) });
  }

  async function getSave(user) {
    const save = await store.getSave(user.loginId);
    if (!save) return json(200, { save: null });
    return json(200, {
      save: { rev: save.rev, updatedAt: save.updatedAt, device: save.device, data: JSON.parse(save.data) },
    });
  }

  async function putSave(user, body, device) {
    const { data, baseRev } = body;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return err(400, "invalid_save", "data must be an object of strings.");
    }
    for (const [k, v] of Object.entries(data)) {
      if (k.length > MAX_SAVE_KEY_LEN || typeof v !== "string") {
        return err(400, "invalid_save", "data must be an object of strings.");
      }
    }
    if (!Number.isInteger(baseRev) || baseRev < 0) {
      return err(400, "invalid_save", "baseRev must be a non-negative integer.");
    }
    const serialized = JSON.stringify(data);
    if (Buffer.byteLength(serialized, "utf8") > MAX_SAVE_BYTES) {
      return err(413, "too_large", "Save data is too big.");
    }
    const saved = {
      data: serialized,
      rev: baseRev + 1,
      updatedAt: new Date(now()).toISOString(),
      device: typeof body.device === "string" ? body.device.slice(0, MAX_DEVICE_LEN) : "",
    };
    const before = await store.getSave(user.loginId);
    try {
      await store.putSave(user.loginId, saved, baseRev);
    } catch (e) {
      if (e.code !== "conflict") throw e;
      const current = await store.getSave(user.loginId);
      return err(409, "conflict", "Cloud save changed on another device.", { rev: current?.rev ?? 0 });
    }
    // Hollow card: only the hub sends one; game pages leave the last one as is.
    if (body.card !== undefined) {
      const card = cleanCard(body.card, now());
      if (card) await store.updateUser(user.loginId, { card });
    }
    // "Play" = which save keys this upload changed (the admin page maps them to games).
    const keys = changedKeys(before ? JSON.parse(before.data) : {}, data);
    if (keys.length) {
      await record("play", user, { keys: keys.slice(0, MAX_LOGGED_KEYS), rev: saved.rev }, saved.device || device);
    }
    return json(200, { rev: saved.rev, updatedAt: saved.updatedAt });
  }

  return async function handler(event) {
    const method = event.requestContext?.http?.method || "GET";
    const path = (event.rawPath || "/").replace(/\/+$/, "") || "/";
    const route = `${method} ${path}`;
    const device = deviceFromUA(event.headers?.["user-agent"] || event.headers?.["User-Agent"]);

    try {
      if (route === "POST /errors") {
        const body = parseBody(event);
        if (!body) return err(400, "invalid_json", "invalid JSON body");
        return await reportError(body, device, event.headers?.["user-agent"] || event.headers?.["User-Agent"]);
      }

      if (route === "POST /auth/register" || route === "POST /auth/login" || route === "POST /auth/admin-login") {
        const body = parseBody(event);
        if (!body) return err(400, "invalid_json", "invalid JSON body");
        if (route === "POST /auth/admin-login") return await adminLogin(body, device, event.headers?.origin || event.headers?.Origin);
        return route === "POST /auth/login" ? await login(body, device) : await register(body, device);
      }

      if (route === "POST /auth/passkey/options" || route === "POST /auth/passkey/login" || route === "POST /auth/admin-login/passkey") {
        if (!passkeyOrigins.length) return passkeysOff();
        const body = parseBody(event);
        if (!body) return err(400, "invalid_json", "invalid JSON body");
        if (route === "POST /auth/passkey/options") return await passkeyOptions(event, body);
        if (route === "POST /auth/passkey/login") return await passkeyLogin(body, device);
        return await adminPasskeyFinish(body, device);
      }

      const authed = ["GET /auth/me", "POST /auth/passkey/register", "POST /auth/pin", "GET /save", "PUT /save", "GET /players", "GET /players/kin", "GET /wrap"];
      const adminUser = /^\/admin\/users\/([^/]+)$/.exec(path);
      const adminError = /^\/admin\/errors\/([0-9a-f]{16})$/.exec(path);
      const adminRoute =
        route === "GET /admin/users" || route === "POST /admin/users" || route === "GET /admin/logs" ||
        route === "GET /admin/errors" || route === "GET /admin/settings" || route === "PUT /admin/settings" ||
        ((adminUser || adminError) && (method === "PATCH" || method === "DELETE"));
      if (!authed.includes(route) && !adminRoute) return err(404, "not_found", "not found");

      const user = await authenticate(event);
      if (!user) return err(401, "unauthorized", "Please log in again.");

      if (adminRoute) {
        if (!isAdmin(user)) return err(403, "forbidden", "Admins only.");
        // The admin's hub (PIN) token plays games; the admin page needs the
        // passphrase login's token.
        if (!user.adminSession) return err(401, "admin_login_required", "Please log in to the admin page again.");
        if (route === "GET /admin/users") return await adminListUsers();
        if (route === "GET /admin/logs") return await adminListLogs(event.queryStringParameters || {});
        if (route === "GET /admin/errors") return await adminListErrors();
        if (route === "GET /admin/settings") return await adminGetSettings();
        if (adminError && method === "DELETE") {
          await store.deleteError(adminError[1]);
          return json(200, { deleted: adminError[1] });
        }
        if (method === "DELETE") return await adminDeleteUser(user, decodeURIComponent(adminUser[1]), device);
        const adminBody = parseBody(event);
        if (!adminBody) return err(400, "invalid_json", "invalid JSON body");
        if (route === "POST /admin/users") return await createAccount(adminBody, user, device);
        if (route === "PUT /admin/settings") return await adminPutSettings(user, adminBody, device);
        if (adminError) return await adminUpdateError(adminError[1], adminBody);
        return await adminUpdateUser(user, decodeURIComponent(adminUser[1]), adminBody, device);
      }

      if (route === "GET /auth/me") {
        return json(200, {
          user: publicUser(user),
          ...(user.tokenIsStale ? { token: issueToken(user, authSecret, now()) } : {}),
        });
      }
      if (route === "GET /save") return await getSave(user);
      if (route === "GET /players") return await listPlayers(user);
      if (route === "GET /players/kin") return await listKin(user);
      if (route === "GET /wrap") return await getWrap(user);

      const body = parseBody(event);
      if (!body) return err(400, "invalid_json", "invalid JSON body");
      if (route === "POST /auth/passkey/register") return passkeyOrigins.length ? await passkeyRegister(user, body, device) : passkeysOff();
      return route === "POST /auth/pin" ? await changePin(user, body, device) : await putSave(user, body, device);
    } catch (e) {
      console.error(e);
      return err(500, "internal", "internal error");
    }
  };
}

let prodHandler = null;

// Lambda entry point. The DynamoDB store is required lazily so the dev mock
// (backend/dev/mount.js) can load this file without the AWS SDK installed.
exports.handler = async (event) => {
  if (!prodHandler) {
    prodHandler = createAccountApi(require("./accountStore"), {
      authSecret: process.env.AUTH_SECRET,
      inviteCode: process.env.INVITE_CODE,
      maxUsers: parseInt(process.env.MAX_USERS, 10) || 100,
      passkeyOrigins: String(process.env.PASSKEY_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
    });
  }
  return prodHandler(event);
};

exports.createAccountApi = createAccountApi;
