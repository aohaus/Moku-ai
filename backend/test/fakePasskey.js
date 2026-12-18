// A pretend Face ID for tests: makes and uses a P-256 passkey the way a
// browser's navigator.credentials.create() / get() would, so webauthn.js is
// checked against real signatures.
const crypto = require("crypto");

function cbor(v) {
  const head = (major, n) => {
    if (n < 24) return Buffer.from([(major << 5) | n]);
    if (n < 256) return Buffer.from([(major << 5) | 24, n]);
    const b = Buffer.alloc(3); b[0] = (major << 5) | 25; b.writeUInt16BE(n, 1); return b;
  };
  if (typeof v === "number") return v >= 0 ? head(0, v) : head(1, -1 - v);
  if (Buffer.isBuffer(v)) return Buffer.concat([head(2, v.length), v]);
  if (typeof v === "string") { const b = Buffer.from(v); return Buffer.concat([head(3, b.length), b]); }
  if (Array.isArray(v)) return Buffer.concat([head(4, v.length), ...v.map(cbor)]);
  if (v instanceof Map) return Buffer.concat([head(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])]);
  throw new Error("cbor: " + typeof v);
}

const sha256 = (b) => crypto.createHash("sha256").update(b).digest();
const b64 = (b) => Buffer.from(b).toString("base64url");

function createFakePasskey({ origin = "https://dechatgpt.com", flags = 0x05 } = {}) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" });
  const id = crypto.randomBytes(16);
  let count = 0;
  let userHandle = null;
  const rpId = () => new URL(origin).hostname;
  const clientData = (type, challenge, o = origin) => Buffer.from(JSON.stringify({ type, challenge, origin: o, crossOrigin: false }));

  return {
    id: b64(id),
    // options = what the server sent for navigator.credentials.create()
    create(options, { o = origin } = {}) {
      userHandle = options.user.id;
      const cose = new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, "base64url")], [-3, Buffer.from(jwk.y, "base64url")]]);
      const cnt = Buffer.alloc(4);
      const idLen = Buffer.alloc(2); idLen.writeUInt16BE(id.length);
      const authData = Buffer.concat([sha256(options.rp.id), Buffer.from([flags | 0x40]), cnt, Buffer.alloc(16), idLen, id, cbor(cose)]);
      return {
        id: b64(id), rawId: b64(id), type: "public-key",
        response: { clientDataJSON: b64(clientData("webauthn.create", options.challenge, o)), attestationObject: b64(cbor(new Map([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]]))) },
      };
    },
    // options = what the server sent for navigator.credentials.get()
    // synced: like an iCloud Keychain passkey, the counter stays 0.
    get(options, { o = origin, handle = userHandle, key = privateKey, uv = true, synced = false } = {}) {
      if (!synced) count += 1;
      const cnt = Buffer.alloc(4); cnt.writeUInt32BE(synced ? 0 : count);
      const authData = Buffer.concat([sha256(options.rpId || rpId()), Buffer.from([uv ? flags : 0x01]), cnt]);
      const cd = clientData("webauthn.get", options.challenge, o);
      const signature = crypto.sign("sha256", Buffer.concat([authData, sha256(cd)]), key);
      return {
        id: b64(id), rawId: b64(id), type: "public-key",
        response: { clientDataJSON: b64(cd), authenticatorData: b64(authData), signature: b64(signature), userHandle: handle },
      };
    },
  };
}

module.exports = { createFakePasskey, cbor };
