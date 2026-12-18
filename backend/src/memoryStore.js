// In-memory stand-in for accountStore.js, used by the server.js dev mock
// (backend/dev/mount.js) and tests. Same interface and error codes.

function codedError(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

function createMemoryStore() {
  const users = new Map();
  const saves = new Map();
  const logs = [];
  const errors = new Map();
  const matches = new Map();
  const challenges = new Map();
  const playerChallenges = new Map(); // uid -> Map(challengeId -> row)
  const playerMatches = new Map(); // uid -> Map(matchId -> row)
  const rooms = new Map();
  const playerRooms = new Map(); // uid -> Map(roomId -> row)
  const roomStates = new Map();  // roomId -> Map(uid -> Moyomoyo player row)
  const usedOnce = new Set();     // useOnce ids (passkey challenges)
  let settings = null;           // admin settings (settings.js)
  let logTtl = null;             // restampLogs progress (accountApi.js)

  function putRoomRows(rows) {
    for (const { uid, ...row } of rows) {
      if (!playerRooms.has(uid)) playerRooms.set(uid, new Map());
      playerRooms.get(uid).set(row.roomId, { ...row });
    }
  }

  function putChalRows(rows) {
    for (const { uid, ...row } of rows) {
      if (!playerChallenges.has(uid)) playerChallenges.set(uid, new Map());
      playerChallenges.get(uid).set(row.challengeId, JSON.parse(JSON.stringify(row)));
    }
  }
  function putRows(rows) {
    for (const { uid, ...row } of rows) {
      if (!playerMatches.has(uid)) playerMatches.set(uid, new Map());
      playerMatches.get(uid).set(row.matchId, { ...row });
    }
  }

  return {
    async useOnce(id) {
      if (usedOnce.has(id)) return false;
      usedOnce.add(id);
      return true;
    },
    async getUser(loginId) {
      const u = users.get(loginId);
      return u ? { ...u } : null;
    },
    async createUser(user, maxUsers, { uncounted = false } = {}) {
      if (users.has(user.loginId)) throw codedError("id_taken");
      const counted = [...users.values()].filter((u) => !u.uncounted).length;
      if (!uncounted && counted >= maxUsers) throw codedError("full");
      users.set(user.loginId, { ...user, ...(uncounted ? { uncounted: true } : {}) });
    },
    async updateUser(loginId, fields) {
      const u = users.get(loginId);
      if (!u) throw new Error("no such user");
      users.set(loginId, { ...u, ...fields });
    },
    async listUsers() {
      return [...users.values()].map(({ pinHash, passHash, passkeys, ...u }) =>
        ({ ...u, ...(passHash ? { hasPass: true } : {}), ...(passkeys?.length ? { passkeyCount: passkeys.length } : {}) }));
    },
    async getSave(loginId) {
      const s = saves.get(loginId);
      return s ? { ...s } : null;
    },
    async putSave(loginId, record, baseRev) {
      const current = saves.get(loginId);
      if ((current ? current.rev : 0) !== baseRev) throw codedError("conflict");
      saves.set(loginId, { ...record });
    },
    async addLog(entry, ttlSec) {
      logs.push({ ...entry, ttl: Math.floor(Date.parse(entry.at) / 1000) + (ttlSec || 0) });
    },
    async listLogs(day) {
      return logs.filter((l) => l.at.startsWith(day)).reverse().map(({ ttl, ...l }) => l);
    },
    async restampLogs(day, ttlSec, { start = null, deadline = Infinity } = {}) {
      const items = logs.filter((l) => l.at.startsWith(day));
      for (let k = start ? start.index : 0; k < items.length; k += 25) {
        for (const l of items.slice(k, k + 25)) l.ttl = Math.floor(Date.parse(l.at) / 1000) + ttlSec;
        if (k + 25 < items.length && Date.now() >= deadline) return { cursor: { index: k + 25 } };
      }
      return { cursor: null };
    },
    async getLogTtlState() {
      return logTtl ? { ...logTtl } : null;
    },
    async putLogTtlState(state) {
      logTtl = { ...state };
    },
    // Tests only: the expiry (epoch seconds) of each entry.
    logTtls() {
      return logs.map((l) => ({ at: l.at, type: l.type, ttl: l.ttl }));
    },
    async listAllLogs(day) {
      return logs.filter((l) => l.at.startsWith(day)).map((l) => ({ ...l }));
    },
    async recordError(sig, report, loginId) {
      const e = errors.get(sig) || { count: 0, status: "new", firstAt: report.at, users: [] };
      const { at, device, userAgent, version, ...rest } = report;
      Object.assign(e, rest, { lastAt: at, lastDevice: device, lastUserAgent: userAgent, lastVersion: version });
      e.count += 1;
      if (loginId && !e.users.includes(loginId)) e.users.push(loginId);
      errors.set(sig, e);
    },
    async listErrors() {
      return [...errors.entries()].map(([sig, e]) => ({ sig, ...e, users: [...e.users] }));
    },
    async updateError(sig, fields) {
      if (!errors.has(sig)) throw codedError("not_found");
      Object.assign(errors.get(sig), fields);
    },
    async getSettings() {
      return settings ? JSON.parse(JSON.stringify(settings)) : null;
    },
    async putSettings(record) {
      settings = JSON.parse(JSON.stringify(record));
    },
    async deleteError(sig) {
      errors.delete(sig);
    },
    async listSaves() {
      return [...saves.entries()].map(([loginId, { rev, updatedAt, device }]) => ({ loginId, rev, updatedAt, device }));
    },
    async deleteUser(loginId) {
      if (!users.has(loginId)) throw codedError("not_found");
      users.delete(loginId);
      saves.delete(loginId);
    },
    async createMatch(match, rows) {
      if (matches.has(match.id)) throw codedError("conflict");
      matches.set(match.id, JSON.parse(JSON.stringify(match)));
      putRows(rows);
    },
    async getMatch(id) {
      const m = matches.get(id);
      return m ? JSON.parse(JSON.stringify(m)) : null;
    },
    async saveMatch(match, baseVersion, rows) {
      const current = matches.get(match.id);
      if (!current || current.version !== baseVersion) throw codedError("conflict");
      matches.set(match.id, JSON.parse(JSON.stringify(match)));
      putRows(rows);
    },
    async listPlayerMatches(uid) {
      return [...(playerMatches.get(uid) || new Map()).values()].map((row) => ({ uid, ...JSON.parse(JSON.stringify(row)) }));
    },
    async createChallenge(ch, rows) {
      if (challenges.has(ch.id)) throw codedError("conflict");
      challenges.set(ch.id, JSON.parse(JSON.stringify(ch)));
      putChalRows(rows);
    },
    async getChallenge(id) {
      const c = challenges.get(id);
      return c ? JSON.parse(JSON.stringify(c)) : null;
    },
    async saveChallenge(ch, baseVersion, rows) {
      const current = challenges.get(ch.id);
      if (!current || current.version !== baseVersion) throw codedError("conflict");
      challenges.set(ch.id, JSON.parse(JSON.stringify(ch)));
      putChalRows(rows);
    },
    async listPlayerChallenges(uid) {
      return [...(playerChallenges.get(uid) || new Map()).values()].map((row) => ({ uid, ...JSON.parse(JSON.stringify(row)) }));
    },
    async createRoom(room, rows, nowSec) {
      const current = rooms.get(room.id);
      if (current && !(current.ttl <= nowSec)) throw codedError("conflict");
      rooms.set(room.id, JSON.parse(JSON.stringify(room)));
      putRoomRows(rows);
    },
    async getRoom(id) {
      const r = rooms.get(id);
      return r ? JSON.parse(JSON.stringify(r)) : null;
    },
    async saveRoom(room, baseVersion, rows = []) {
      const current = rooms.get(room.id);
      if (!current || current.version !== baseVersion) throw codedError("conflict");
      rooms.set(room.id, JSON.parse(JSON.stringify(room)));
      putRoomRows(rows);
    },
    async putRoomState(roomId, row, ttl) {
      if (!roomStates.has(roomId)) roomStates.set(roomId, new Map());
      roomStates.get(roomId).set(row.uid, JSON.parse(JSON.stringify({ ...row, ttl })));
    },
    async listRoomStates(roomId) {
      const out = {};
      (roomStates.get(roomId) || new Map()).forEach((row, uid) => { out[uid] = JSON.parse(JSON.stringify(row)); });
      return out;
    },
    async listPlayerRooms(uid) {
      return [...(playerRooms.get(uid) || new Map()).values()].map((row) => ({ uid, ...row }));
    },
    async renameUser(oldId, newId, fields) {
      const u = users.get(oldId);
      if (!u) throw codedError("not_found");
      if (users.has(newId)) throw codedError("id_taken");
      users.delete(oldId);
      users.set(newId, { ...u, ...fields, loginId: newId });
      if (saves.has(oldId)) {
        saves.set(newId, saves.get(oldId));
        saves.delete(oldId);
      }
    },
  };
}

module.exports = { createMemoryStore };
