const {
  GetCommand,
  UpdateCommand,
  PutCommand,
  TransactWriteCommand,
  DeleteCommand,
  ScanCommand,
  QueryCommand,
} = require("@aws-sdk/lib-dynamodb");
const { doc } = require("./db");

// DynamoDB storage for accountApi.js. One table, three item kinds:
//   pk "LOGIN#<loginId>", sk "PROFILE"  user profile + PIN hash + lockout state
//   pk "LOGIN#<loginId>", sk "SAVE"     cloud save (rev-numbered snapshot)
//   pk "META",            sk "USERS"    { count } — enforces MAX_USERS on sign-up
//   pk "MATCH#<id>",      sk "STATE"    an online match (matchApi.js): players, moves, version
//   pk "PLAYER#<uid>",    sk "MATCH#<id>"  that player's row in their match list
//   pk "CHAL#<id>",       sk "STATE"    a "same puzzle" challenge (challengeApi.js)
//   pk "PLAYER#<uid>",    sk "CHAL#<id>"   that player's row in their challenge list
//   pk "ROOM#<code>",     sk "STATE"    a Riddle Race room (roomApi.js)
//   pk "PLAYER#<uid>",    sk "ROOM#<code>"   a room that player is in or was invited to
//   pk "ROOM#<code>",     sk "P#<uid>"   a Moyomoyo player's board in that room (moyoParty.js)
//   pk "CONFIG",          sk "SETTINGS"  admin settings that differ from their defaults (settings.js)
//   pk "CONFIG",          sk "LOGTTL"    how far the access log's expiry follows logs.keepDays
// (plus the log and error items further down). Match items carry `ttl`.

const TABLE = process.env.ACCOUNTS_TABLE_NAME;
const userKey = (loginId) => ({ pk: `LOGIN#${loginId}`, sk: "PROFILE" });
const saveKey = (loginId) => ({ pk: `LOGIN#${loginId}`, sk: "SAVE" });
const META_KEY = { pk: "META", sk: "USERS" };

function codedError(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

async function getUser(loginId) {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: userKey(loginId) }));
  if (!res.Item) return null;
  const { pk, sk, ...user } = res.Item;
  return user;
}

// Creates the profile and bumps the user count in one transaction, so the
// cap holds even when two kids sign up at the same moment. `uncounted`
// (the admin, made by scripts/accounts.js) skips the count and the cap.
async function createUser(user, maxUsers, { uncounted = false } = {}) {
  if (uncounted) {
    try {
      await doc.send(
        new PutCommand({
          TableName: TABLE,
          Item: { ...userKey(user.loginId), ...user, uncounted: true },
          ConditionExpression: "attribute_not_exists(pk)",
        })
      );
    } catch (e) {
      if (e.name === "ConditionalCheckFailedException") throw codedError("id_taken");
      throw e;
    }
    return;
  }
  try {
    await doc.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE,
              Item: { ...userKey(user.loginId), ...user },
              ConditionExpression: "attribute_not_exists(pk)",
            },
          },
          {
            Update: {
              TableName: TABLE,
              Key: META_KEY,
              UpdateExpression: "SET #c = if_not_exists(#c, :zero) + :one",
              ConditionExpression: "attribute_not_exists(#c) OR #c < :max",
              ExpressionAttributeNames: { "#c": "count" },
              ExpressionAttributeValues: { ":zero": 0, ":one": 1, ":max": maxUsers },
            },
          },
        ],
      })
    );
  } catch (e) {
    if (e.name === "TransactionCanceledException") {
      const [userReason, metaReason] = (e.CancellationReasons || []).map((r) => r?.Code);
      if (userReason === "ConditionalCheckFailed") throw codedError("id_taken");
      if (metaReason === "ConditionalCheckFailed") throw codedError("full");
    }
    throw e;
  }
}

async function updateUser(loginId, fields) {
  const names = {};
  const values = {};
  const sets = Object.keys(fields).map((k, i) => {
    names[`#f${i}`] = k;
    values[`:v${i}`] = fields[k];
    return `#f${i} = :v${i}`;
  });
  await doc.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: userKey(loginId),
      UpdateExpression: `SET ${sets.join(", ")}`,
      ConditionExpression: "attribute_exists(pk)",
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    })
  );
}

async function getSave(loginId) {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: saveKey(loginId) }));
  if (!res.Item) return null;
  const { pk, sk, ...save } = res.Item;
  return save;
}

// Optimistic concurrency: only writes if the stored rev is still baseRev
// (0 = no save yet), so two devices can't silently overwrite each other.
async function putSave(loginId, record, baseRev) {
  try {
    await doc.send(
      new PutCommand({
        TableName: TABLE,
        Item: { ...saveKey(loginId), ...record },
        ConditionExpression: baseRev === 0 ? "attribute_not_exists(pk)" : "rev = :base",
        ExpressionAttributeValues: baseRev === 0 ? undefined : { ":base": baseRev },
      })
    );
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") throw codedError("conflict");
    throw e;
  }
}

// --- admin helpers (backend/scripts/accounts.js) ---

async function listUsers() {
  const users = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(
      // A scan is fine at this size (≤ 100 accounts) and saves a GSI.
      new ScanCommand({
        TableName: TABLE,
        FilterExpression: "sk = :p",
        ExpressionAttributeValues: { ":p": "PROFILE" },
        ExclusiveStartKey,
      })
    );
    // No secrets in the list: just whether the admin has a passphrase.
    // Passkeys: only how many (their public keys stay on the profile).
    for (const { pk, sk, pinHash, passHash, passkeys, ...u } of res.Items || []) {
      users.push({ ...u, ...(passHash ? { hasPass: true } : {}), ...(passkeys?.length ? { passkeyCount: passkeys.length } : {}) });
    }
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return users;
}

// Save metadata for every account (no save data), for the admin page.
async function listSaves() {
  const saves = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(
      new ScanCommand({
        TableName: TABLE,
        FilterExpression: "sk = :s",
        ProjectionExpression: "pk, rev, updatedAt, device",
        ExpressionAttributeValues: { ":s": "SAVE" },
        ExclusiveStartKey,
      })
    );
    for (const { pk, ...save } of res.Items || []) saves.push({ loginId: pk.slice("LOGIN#".length), ...save });
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return saves;
}

async function deleteUser(loginId) {
  const user = await getUser(loginId);
  if (!user) throw codedError("not_found");
  const items = [
    {
      Delete: {
        TableName: TABLE,
        Key: userKey(loginId),
        ConditionExpression: "attribute_exists(pk)",
      },
    },
  ];
  if (!user.uncounted) {
    items.push({
      Update: {
        TableName: TABLE,
        Key: META_KEY,
        UpdateExpression: "SET #c = #c - :one",
        ConditionExpression: "#c > :zero",
        ExpressionAttributeNames: { "#c": "count" },
        ExpressionAttributeValues: { ":zero": 0, ":one": 1 },
      },
    });
  }
  await doc.send(new TransactWriteCommand({ TransactItems: items }));
  await doc.send(new DeleteCommand({ TableName: TABLE, Key: saveKey(loginId) }));
}

// Moves an account (profile + cloud save) to a new Player ID in one
// transaction, applying `fields` to the profile on the way. The old save is
// only removed if it is still the revision we copied (or still absent), so
// an upload that lands mid-rename is never lost: we re-read and try again.
const RENAME_TRIES = 3;
async function renameUser(oldId, newId, fields) {
  for (let attempt = 1; ; attempt++) {
    const user = await getUser(oldId);
    if (!user) throw codedError("not_found");
    const save = await getSave(oldId);
    const items = [
      {
        Put: {
          TableName: TABLE,
          Item: { ...userKey(newId), ...user, ...fields, loginId: newId },
          ConditionExpression: "attribute_not_exists(pk)",
        },
      },
      { Delete: { TableName: TABLE, Key: userKey(oldId), ConditionExpression: "attribute_exists(pk)" } },
    ];
    if (save) {
      items.push(
        {
          Put: {
            TableName: TABLE,
            Item: { ...saveKey(newId), ...save },
            ConditionExpression: "attribute_not_exists(pk)",
          },
        },
        {
          Delete: {
            TableName: TABLE,
            Key: saveKey(oldId),
            ConditionExpression: "rev = :rev",
            ExpressionAttributeValues: { ":rev": save.rev },
          },
        }
      );
    } else {
      items.push({
        ConditionCheck: { TableName: TABLE, Key: saveKey(oldId), ConditionExpression: "attribute_not_exists(pk)" },
      });
    }
    try {
      await doc.send(new TransactWriteCommand({ TransactItems: items }));
      return;
    } catch (e) {
      if (e.name !== "TransactionCanceledException") throw e;
      const failed = (e.CancellationReasons || []).map((r) => r?.Code === "ConditionalCheckFailed");
      if (failed[0]) throw codedError("id_taken");
      if (failed[1]) throw codedError("not_found");
      // The save changed under us (an upload mid-rename): read it again.
      if ((failed[2] || failed[3]) && attempt < RENAME_TRIES) continue;
      throw e;
    }
  }
}

// ---------- access log ----------
// One partition per UTC day: pk "LOG#2026-10-25", sk "<ISO time>#<random>".
// Items expire by themselves through the table's TTL attribute `ttl`.

const LOG_LIMIT_PER_DAY = 500;

// One-time use of a passkey challenge (its nonce). True the first time only;
// the row goes away with the DynamoDB ttl after the challenge has expired.
async function useOnce(id, ttlSec) {
  try {
    await doc.send(
      new PutCommand({
        TableName: TABLE,
        Item: { pk: `ONCE#${id}`, sk: "ONCE", ttl: Math.floor(Date.now() / 1000) + ttlSec },
        ConditionExpression: "attribute_not_exists(pk)",
      })
    );
    return true;
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") return false;
    throw e;
  }
}

async function addLog(entry, ttlSec) {
  const day = entry.at.slice(0, 10);
  await doc.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        pk: `LOG#${day}`,
        sk: `${entry.at}#${Math.random().toString(36).slice(2, 8)}`,
        ...entry,
        ttl: Math.floor(Date.parse(entry.at) / 1000) + ttlSec,
      },
    })
  );
}

// Newest first.
async function listLogs(day) {
  const res = await doc.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "pk = :pk",
      ExpressionAttributeValues: { ":pk": `LOG#${day}` },
      ScanIndexForward: false,
      Limit: LOG_LIMIT_PER_DAY,
    })
  );
  const nowSec = Math.floor(Date.now() / 1000);
  // An entry whose expiry has passed may linger until DynamoDB removes it.
  return (res.Items || []).filter((i) => !(i.ttl <= nowSec)).map(({ pk, sk, ttl, ...entry }) => entry);
}

// Sets the entries of that day to expire `ttlSec` after they were written,
// 25 at a time, starting after `start` (a key from an earlier call). Stops
// between batches once `deadline` (ms) has passed and returns { cursor } to
// continue from; { cursor: null } when the day is done.
async function restampLogs(day, ttlSec, { start = null, deadline = Infinity } = {}) {
  let from = start || undefined;
  do {
    const res = await doc.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: { ":pk": `LOG#${day}` },
        ProjectionExpression: "pk, sk, #at, #ttl",
        ExpressionAttributeNames: { "#at": "at", "#ttl": "ttl" },
        ExclusiveStartKey: from,
      })
    );
    const items = res.Items || [];
    for (let k = 0; k < items.length; k += 25) {
      const batch = items.slice(k, k + 25);
      await Promise.all(
        batch.map((i) => {
          const ttl = Math.floor(Date.parse(i.at) / 1000) + ttlSec;
          if (!Number.isFinite(ttl) || ttl === i.ttl) return null;
          return doc.send(
            new UpdateCommand({
              TableName: TABLE,
              Key: { pk: i.pk, sk: i.sk },
              UpdateExpression: "SET #ttl = :t",
              ConditionExpression: "attribute_exists(pk)",
              ExpressionAttributeNames: { "#ttl": "ttl" },
              ExpressionAttributeValues: { ":t": ttl },
            })
          ).catch((e) => {
            if (e.name !== "ConditionalCheckFailedException") throw e;   // already gone
          });
        })
      );
      const last = batch[batch.length - 1];
      const more = k + 25 < items.length || res.LastEvaluatedKey;
      if (more && Date.now() >= deadline) return { cursor: { pk: last.pk, sk: last.sk } };
    }
    from = res.LastEvaluatedKey;
  } while (from);
  return { cursor: null };
}

// Progress of restampLogs across days: { days, next } (accountApi.js).
const LOG_TTL_KEY = { pk: "CONFIG", sk: "LOGTTL" };

async function getLogTtlState() {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: LOG_TTL_KEY }));
  if (!res.Item) return null;
  const { pk, sk, ...state } = res.Item;
  return state;
}

async function putLogTtlState(state) {
  await doc.send(new PutCommand({ TableName: TABLE, Item: { ...LOG_TTL_KEY, ...state } }));
}

// Every entry of one day, oldest pages too (GET /wrap). At most `cap` entries.
async function listAllLogs(day, cap = 5000) {
  const out = [];
  let start;
  do {
    const res = await doc.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: { ":pk": `LOG#${day}` },
        ExclusiveStartKey: start,
      })
    );
    for (const { pk, sk, ttl, ...entry } of res.Items || []) out.push(entry);
    start = res.LastEvaluatedKey;
  } while (start && out.length < cap);
  return out;
}

// ---------- error reports ----------
// pk "ERR", sk = signature (same page + message + file + line → one item).

const errKey = (sig) => ({ pk: "ERR", sk: sig });

// Adds one occurrence: bumps `count`, keeps the latest details, remembers
// who was affected, and pushes `ttl` forward so quiet errors expire.
async function recordError(sig, report, loginId, ttlSec) {
  const names = {
    "#count": "count", "#status": "status", "#ttl": "ttl", "#page": "page", "#message": "message",
    "#source": "source", "#line": "line", "#col": "col", "#stack": "stack", "#lastAt": "lastAt",
    "#firstAt": "firstAt", "#lastDevice": "lastDevice", "#lastUserAgent": "lastUserAgent",
    "#lastVersion": "lastVersion", "#kind": "kind", "#url": "url",
  };
  const values = {
    ":one": 1, ":new": "new", ":ttl": Math.floor(Date.parse(report.at) / 1000) + ttlSec,
    ":page": report.page, ":message": report.message, ":source": report.source, ":line": report.line,
    ":col": report.col, ":stack": report.stack, ":at": report.at, ":device": report.device,
    ":ua": report.userAgent, ":version": report.version, ":kind": report.kind, ":url": report.url,
  };
  let update =
    "SET #page = :page, #message = :message, #source = :source, #line = :line, #col = :col, " +
    "#stack = :stack, #lastAt = :at, #firstAt = if_not_exists(#firstAt, :at), #lastDevice = :device, " +
    "#lastUserAgent = :ua, #lastVersion = :version, #kind = :kind, #url = :url, " +
    "#status = if_not_exists(#status, :new), #ttl = :ttl ADD #count :one";
  if (loginId) {
    names["#users"] = "users";
    values[":user"] = new Set([loginId]);
    update += ", #users :user";
  }
  await doc.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: errKey(sig),
      UpdateExpression: update,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    })
  );
}

// Every report (all pages: stacks make items big, and the admin page ranks
// the whole set, so a 1 MB page cut-off could hide an important one).
async function listErrors() {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: { ":pk": "ERR" },
        ExclusiveStartKey,
      })
    );
    items.push(...(res.Items || []));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items.map(({ pk, sk, ttl, users, ...e }) => ({ sig: sk, users: users ? [...users] : [], ...e }));
}

async function updateError(sig, fields) {
  const names = {};
  const values = {};
  const sets = Object.keys(fields).map((k, i) => {
    names[`#f${i}`] = k;
    values[`:v${i}`] = fields[k];
    return `#f${i} = :v${i}`;
  });
  try {
    await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: errKey(sig),
        UpdateExpression: `SET ${sets.join(", ")}`,
        ConditionExpression: "attribute_exists(pk)",
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
      })
    );
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") throw codedError("not_found");
    throw e;
  }
}

async function deleteError(sig) {
  await doc.send(new DeleteCommand({ TableName: TABLE, Key: errKey(sig) }));
}

// ---------- admin settings (settings.js) ----------

const SETTINGS_KEY = { pk: "CONFIG", sk: "SETTINGS" };

// { values, updatedAt, updatedBy } or null when the admin never changed anything.
async function getSettings() {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: SETTINGS_KEY }));
  if (!res.Item) return null;
  const { pk, sk, ...record } = res.Item;
  return record;
}

async function putSettings(record) {
  await doc.send(new PutCommand({ TableName: TABLE, Item: { ...SETTINGS_KEY, ...record } }));
}

// ---------- online matches (matchApi.js) ----------

const matchKey = (id) => ({ pk: `MATCH#${id}`, sk: "STATE" });
const playerMatchKey = (uid, id) => ({ pk: `PLAYER#${uid}`, sk: `MATCH#${id}` });

function indexPuts(rows) {
  return rows.map(({ uid, ...row }) => ({ Put: { TableName: TABLE, Item: { ...playerMatchKey(uid, row.matchId), ...row } } }));
}

// The match and both players' list rows, all or nothing.
async function createMatch(match, rows) {
  await doc.send(
    new TransactWriteCommand({
      TransactItems: [
        { Put: { TableName: TABLE, Item: { ...matchKey(match.id), ...match }, ConditionExpression: "attribute_not_exists(pk)" } },
        ...indexPuts(rows),
      ],
    })
  );
}

async function getMatch(id) {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: matchKey(id) }));
  if (!res.Item) return null;
  const { pk, sk, ...match } = res.Item;
  return match;
}

// Writes the next state only if nobody else wrote since `baseVersion`
// (two taps, two devices): otherwise throws code "conflict".
async function saveMatch(match, baseVersion, rows) {
  try {
    await doc.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE,
              Item: { ...matchKey(match.id), ...match },
              ConditionExpression: "version = :v",
              ExpressionAttributeValues: { ":v": baseVersion },
            },
          },
          ...indexPuts(rows),
        ],
      })
    );
  } catch (e) {
    if (e.name === "TransactionCanceledException") throw codedError("conflict");
    throw e;
  }
}

async function listPlayerMatches(uid) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "pk = :pk AND begins_with(sk, :m)",
        ExpressionAttributeValues: { ":pk": `PLAYER#${uid}`, ":m": "MATCH#" },
        ExclusiveStartKey,
      })
    );
    items.push(...(res.Items || []));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  const t = Math.floor(Date.now() / 1000);
  // TTL deletes are lazy (can lag a day or two): skip rows that have already expired.
  return items.filter((i) => !i.ttl || i.ttl > t).map(({ pk, sk, ...row }) => ({ uid, ...row }));
}

// ---------- challenges (challengeApi.js): same shape as matches ----------

const chalKey = (id) => ({ pk: `CHAL#${id}`, sk: "STATE" });
const playerChalKey = (uid, id) => ({ pk: `PLAYER#${uid}`, sk: `CHAL#${id}` });

function chalRowPuts(rows) {
  return rows.map(({ uid, ...row }) => ({ Put: { TableName: TABLE, Item: { ...playerChalKey(uid, row.challengeId), ...row } } }));
}

async function createChallenge(ch, rows) {
  await doc.send(
    new TransactWriteCommand({
      TransactItems: [
        { Put: { TableName: TABLE, Item: { ...chalKey(ch.id), ...ch }, ConditionExpression: "attribute_not_exists(pk)" } },
        ...chalRowPuts(rows),
      ],
    })
  );
}

async function getChallenge(id) {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: chalKey(id) }));
  if (!res.Item) return null;
  const { pk, sk, ...ch } = res.Item;
  return ch;
}

async function saveChallenge(ch, baseVersion, rows) {
  try {
    await doc.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE,
              Item: { ...chalKey(ch.id), ...ch },
              ConditionExpression: "version = :v",
              ExpressionAttributeValues: { ":v": baseVersion },
            },
          },
          ...chalRowPuts(rows),
        ],
      })
    );
  } catch (e) {
    if (e.name === "TransactionCanceledException") throw codedError("conflict");
    throw e;
  }
}

async function listPlayerChallenges(uid) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "pk = :pk AND begins_with(sk, :c)",
        ExpressionAttributeValues: { ":pk": `PLAYER#${uid}`, ":c": "CHAL#" },
        ExclusiveStartKey,
      })
    );
    items.push(...(res.Items || []));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  const t = Math.floor(Date.now() / 1000);
  return items.filter((i) => !i.ttl || i.ttl > t).map(({ pk, sk, ...row }) => ({ uid, ...row }));
}

// ---------- Riddle Race rooms (roomApi.js) ----------
// A room code is reused once its room has expired, so a create may replace an
// expired room that DynamoDB's lazy TTL hasn't deleted yet.

const roomKey = (id) => ({ pk: `ROOM#${id}`, sk: "STATE" });
const playerRoomKey = (uid, id) => ({ pk: `PLAYER#${uid}`, sk: `ROOM#${id}` });

function roomRowPuts(rows) {
  return rows.map(({ uid, ...row }) => ({ Put: { TableName: TABLE, Item: { ...playerRoomKey(uid, row.roomId), ...row } } }));
}

async function createRoom(room, rows, nowSec) {
  try {
    await doc.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE,
              Item: { ...roomKey(room.id), ...room },
              ConditionExpression: "attribute_not_exists(pk) OR #ttl <= :now",
              ExpressionAttributeNames: { "#ttl": "ttl" },
              ExpressionAttributeValues: { ":now": nowSec },
            },
          },
          ...roomRowPuts(rows),
        ],
      })
    );
  } catch (e) {
    if (e.name === "TransactionCanceledException") throw codedError("conflict");
    throw e;
  }
}

async function getRoom(id) {
  const res = await doc.send(new GetCommand({ TableName: TABLE, Key: roomKey(id) }));
  if (!res.Item) return null;
  const { pk, sk, ...room } = res.Item;
  return room;
}

async function saveRoom(room, baseVersion, rows = []) {
  try {
    await doc.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE,
              Item: { ...roomKey(room.id), ...room },
              ConditionExpression: "version = :v",
              ExpressionAttributeValues: { ":v": baseVersion },
            },
          },
          ...roomRowPuts(rows),
        ],
      })
    );
  } catch (e) {
    if (e.name === "TransactionCanceledException") throw codedError("conflict");
    throw e;
  }
}

async function listPlayerRooms(uid) {
  const res = await doc.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "pk = :pk AND begins_with(sk, :r)",
      ExpressionAttributeValues: { ":pk": `PLAYER#${uid}`, ":r": "ROOM#" },
    })
  );
  const t = Math.floor(Date.now() / 1000);
  return (res.Items || []).filter((i) => !i.ttl || i.ttl > t).map(({ pk, sk, ...row }) => ({ uid, ...row }));
}

// Moyomoyo Multiplayer: each player writes only their own row, so nothing to
// condition on. A code reused after a room expired can still have old rows
// until TTL deletes them, so each row carries the room's key (roomApi.js
// keeps only the rows with the current room's key).
async function putRoomState(roomId, row, ttl) {
  await doc.send(new PutCommand({ TableName: TABLE, Item: { pk: `ROOM#${roomId}`, sk: `P#${row.uid}`, ...row, ttl } }));
}

async function listRoomStates(roomId) {
  const res = await doc.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "pk = :pk AND begins_with(sk, :p)",
      ExpressionAttributeValues: { ":pk": `ROOM#${roomId}`, ":p": "P#" },
    })
  );
  const t = Math.floor(Date.now() / 1000);
  const out = {};
  (res.Items || []).filter((i) => !i.ttl || i.ttl > t).forEach(({ pk, sk, ...row }) => { out[row.uid] = row; });
  return out;
}

module.exports = {
  getUser, createUser, updateUser, getSave, putSave, listUsers, listSaves, deleteUser, renameUser,
  useOnce, addLog, listLogs, listAllLogs, restampLogs, getLogTtlState, putLogTtlState, recordError, listErrors, updateError, deleteError,
  getSettings, putSettings,
  createMatch, getMatch, saveMatch, listPlayerMatches,
  createChallenge, getChallenge, saveChallenge, listPlayerChallenges,
  createRoom, getRoom, saveRoom, listPlayerRooms, putRoomState, listRoomStates,
};
