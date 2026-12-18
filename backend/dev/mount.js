// Dev-only mock of the accounts API for `npm run dev` (server.js).
// Runs the real handler (src/accountApi.js) on an in-memory store, so the
// login UI in shared/moku-account.js works on http://localhost:3000 without
// AWS. Data is lost when the server restarts.
//
// Invite code: "moku-dev" (override with MOKU_INVITE_CODE).
// Dev-only admin: ID "admin", hub PIN "135792", admin.html passphrase
// "dev admin passphrase" (not the real ones).

const { createAccountApi } = require("../src/accountApi");
const { createMatchApi } = require("../src/matchApi");
const { createChallengeApi } = require("../src/challengeApi");
const { createRoomApi } = require("../src/roomApi");
const { createMemoryStore } = require("../src/memoryStore");

module.exports = function mountDevAccounts(app) {
  const store = createMemoryStore();
  store.createUser(
    {
      loginId: "admin", uid: "ad000000dev00000", displayName: "Admin", role: "admin",
      pinHash: "", tv: 1, failCount: 0, lockedUntil: 0, lastSeenAt: 0, createdAt: new Date().toISOString(),
    },
    0,
    { uncounted: true }
  );
  const { hashPin } = require("../src/pin");
  hashPin("135792").then((h) => store.updateUser("admin", { pinHash: h, pinLen: 6 }));
  hashPin("dev admin passphrase").then((h) => store.updateUser("admin", { passHash: h, passVer: 1 }));
  const DEV_SECRET = "dev-only-secret-not-for-production-0000";
  const handler = createAccountApi(store, {
    authSecret: DEV_SECRET,
    inviteCode: process.env.MOKU_INVITE_CODE || "moku-dev",
    maxUsers: 100,
    passkeyOrigins: ["http://localhost:3000"],
  });
  // Online matches share the same accounts and store (as in production).
  const matchHandler = createMatchApi(store, { authSecret: DEV_SECRET });
  const challengeHandler = createChallengeApi(store, { authSecret: DEV_SECRET });
  const roomHandler = createRoomApi(store, { authSecret: DEV_SECRET });

  // shared/moku-errors.js posts JSON as text/plain (keeps the request "simple").
  app.post("/errors", require("express").text({ type: "text/plain" }));
  app.all(["/auth/:action", "/auth/passkey/:action", "/auth/admin-login/passkey", "/save", "/players", "/players/kin", "/wrap", "/admin/users", "/admin/users/:loginId", "/admin/logs", "/admin/errors", "/admin/errors/:sig", "/admin/settings", "/errors"], async (req, res) => {
    const result = await handler({
      requestContext: { http: { method: req.method } },
      rawPath: req.path,
      queryStringParameters: req.query,
      headers: req.headers,
      body: typeof req.body === "string" ? req.body : req.body && Object.keys(req.body).length ? JSON.stringify(req.body) : "",
    });
    res.status(result.statusCode).set(result.headers || {}).send(result.body);
  });
  app.all(["/matches", "/matches/:id", "/matches/:id/move", "/matches/:id/resign", "/challenges", "/challenges/:id", "/challenges/:id/result",
    "/rooms", "/rooms/:id", "/rooms/:id/:action"], async (req, res) => {
    const api = req.path.startsWith("/challenges") ? challengeHandler : req.path.startsWith("/rooms") ? roomHandler : matchHandler;
    const result = await api({
      requestContext: { http: { method: req.method } },
      rawPath: req.path,
      queryStringParameters: req.query,
      headers: req.headers,
      body: req.body && Object.keys(req.body).length ? JSON.stringify(req.body) : "",
    });
    res.status(result.statusCode).set(result.headers || {}).send(result.body);
  });
};
