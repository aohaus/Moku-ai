const crypto = require("crypto");

// Passkeys (WebAuthn) without a library: the Lambda ships only backend/ and
// the AWS SDK (no `sam build`), so the few pieces needed are here, using
// Node's crypto. Supports ES256 (Face ID / Touch ID / Android) and RS256
// (Windows Hello). Attestation is not checked ("none"): we only need to
// know the key belongs to whoever was logged in when it was made.
//
// The challenge is a short signed token (token.js), so no table writes are
// needed for it: the server reads it back out of clientDataJSON.

const ALGS = { "-7": "ES256", "-257": "RS256" };

// ---------- CBOR (only what WebAuthn uses) ----------

function decodeCbor(buf, start = 0) {
  let pos = start;
  function need(n) {
    if (pos + n > buf.length) throw new Error("cbor: truncated");
  }
  function readLength(info) {
    if (info < 24) return info;
    const size = { 24: 1, 25: 2, 26: 4, 27: 8 }[info];
    if (!size) throw new Error("cbor: bad length");
    need(size);
    let n = 0;
    for (let k = 0; k < size; k++) n = n * 256 + buf[pos + k];
    pos += size;
    return n;
  }
  function item(depth) {
    if (depth > 8) throw new Error("cbor: too deep");
    need(1);
    const first = buf[pos++];
    const major = first >> 5;
    const info = first & 31;
    if (major === 7) {
      if (info === 20) return false;
      if (info === 21) return true;
      if (info === 22 || info === 23) return null;
      throw new Error("cbor: unsupported simple value");
    }
    const len = readLength(info);
    switch (major) {
      case 0: return len;
      case 1: return -1 - len;
      case 2: { need(len); const b = buf.subarray(pos, pos + len); pos += len; return Buffer.from(b); }
      case 3: { need(len); const s = buf.toString("utf8", pos, pos + len); pos += len; return s; }
      case 4: { const a = []; for (let k = 0; k < len; k++) a.push(item(depth + 1)); return a; }
      case 5: {
        const m = new Map();
        for (let k = 0; k < len; k++) { const key = item(depth + 1); m.set(key, item(depth + 1)); }
        return m;
      }
      default: throw new Error("cbor: unsupported type");
    }
  }
  const value = item(0);
  return { value, end: pos };
}

// ---------- authenticator data ----------

const FLAG_UP = 0x01; // user present
const FLAG_UV = 0x04; // user verified (Face ID / Touch ID / device passcode)
const FLAG_AT = 0x40; // attested credential data follows

function parseAuthData(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 37) throw new Error("authData too short");
  const out = {
    rpIdHash: buf.subarray(0, 32),
    flags: buf[32],
    signCount: buf.readUInt32BE(33),
  };
  if (out.flags & FLAG_AT) {
    if (buf.length < 55) throw new Error("authData too short");
    const idLen = buf.readUInt16BE(53);
    const idEnd = 55 + idLen;
    if (buf.length < idEnd) throw new Error("authData too short");
    out.credentialId = Buffer.from(buf.subarray(55, idEnd));
    const { value, end } = decodeCbor(buf, idEnd);
    out.coseKey = value;
    out.coseEnd = end;
  }
  return out;
}

// COSE key → SPKI (DER, base64) + alg name.
function coseToSpki(cose) {
  if (!(cose instanceof Map)) throw new Error("bad COSE key");
  const alg = ALGS[String(cose.get(3))];
  if (!alg) throw new Error("unsupported algorithm");
  let jwk;
  if (alg === "ES256") {
    const x = cose.get(-2), y = cose.get(-3);
    if (cose.get(1) !== 2 || cose.get(-1) !== 1 || !Buffer.isBuffer(x) || !Buffer.isBuffer(y)) throw new Error("bad EC key");
    jwk = { kty: "EC", crv: "P-256", x: x.toString("base64url"), y: y.toString("base64url") };
  } else {
    const n = cose.get(-1), e = cose.get(-2);
    if (cose.get(1) !== 3 || !Buffer.isBuffer(n) || !Buffer.isBuffer(e)) throw new Error("bad RSA key");
    jwk = { kty: "RSA", n: n.toString("base64url"), e: e.toString("base64url") };
  }
  const key = crypto.createPublicKey({ key: jwk, format: "jwk" });
  return { alg, spki: key.export({ type: "spki", format: "der" }).toString("base64") };
}

function b64urlBuf(s) {
  if (typeof s !== "string" || !/^[A-Za-z0-9_-]*$/.test(s) || s.length > 4096) throw new Error("bad base64url");
  return Buffer.from(s, "base64url");
}

const sha256 = (b) => crypto.createHash("sha256").update(b).digest();

// origin must be one of `origins` (exact). The RP ID is that origin's host.
function checkClientData(clientDataB64, type, origins) {
  const raw = b64urlBuf(clientDataB64);
  let cd;
  try {
    cd = JSON.parse(raw.toString("utf8"));
  } catch {
    throw new Error("bad clientDataJSON");
  }
  if (!cd || cd.type !== type) throw new Error("wrong type");
  if (!origins.includes(cd.origin)) throw new Error("origin not allowed");
  if (cd.crossOrigin === true) throw new Error("cross-origin");
  if (typeof cd.challenge !== "string") throw new Error("no challenge");
  return { raw, challenge: b64urlBuf(cd.challenge).toString("utf8"), origin: cd.origin, rpId: new URL(cd.origin).hostname };
}

function checkFlags(auth, rpId) {
  if (!crypto.timingSafeEqual(auth.rpIdHash, sha256(rpId))) throw new Error("wrong RP");
  if (!(auth.flags & FLAG_UP) || !(auth.flags & FLAG_UV)) throw new Error("user not verified");
}

// navigator.credentials.create() result → a credential to keep.
// Returns { challenge (string), rpId, origin, credential: { id, key, alg, count } }.
function verifyRegistration(response, origins) {
  const r = response && response.response;
  if (!r || typeof r.clientDataJSON !== "string" || typeof r.attestationObject !== "string") throw new Error("bad response");
  const cd = checkClientData(r.clientDataJSON, "webauthn.create", origins);
  const att = decodeCbor(b64urlBuf(r.attestationObject)).value;
  if (!(att instanceof Map) || !Buffer.isBuffer(att.get("authData"))) throw new Error("bad attestationObject");
  const auth = parseAuthData(att.get("authData"));
  checkFlags(auth, cd.rpId);
  if (!auth.credentialId || !auth.coseKey) throw new Error("no credential");
  if (auth.credentialId.length > 1023) throw new Error("credential id too long");
  const { alg, spki } = coseToSpki(auth.coseKey);
  return {
    challenge: cd.challenge,
    rpId: cd.rpId,
    origin: cd.origin,
    credential: { id: auth.credentialId.toString("base64url"), key: spki, alg, count: auth.signCount },
  };
}

// The parts of a navigator.credentials.get() result needed before we know
// whose key it is: the challenge, which credential, and the user handle.
function readAssertion(response, origins) {
  const r = response && response.response;
  if (!r || typeof r.clientDataJSON !== "string" || typeof r.authenticatorData !== "string" || typeof r.signature !== "string") {
    throw new Error("bad response");
  }
  const cd = checkClientData(r.clientDataJSON, "webauthn.get", origins);
  const id = b64urlBuf(String(response.rawId || response.id || "")).toString("base64url");
  if (!id) throw new Error("no credential id");
  const userHandle = typeof r.userHandle === "string" && r.userHandle ? b64urlBuf(r.userHandle).toString("utf8") : null;
  return { cd, id, userHandle, authData: b64urlBuf(r.authenticatorData), signature: b64urlBuf(r.signature) };
}

// Checks the signature with a stored credential. Returns the new sign count.
function verifyAssertion(assertion, credential) {
  const auth = parseAuthData(assertion.authData);
  checkFlags(auth, assertion.cd.rpId);
  const key = crypto.createPublicKey({ key: Buffer.from(credential.key, "base64"), format: "der", type: "spki" });
  const data = Buffer.concat([assertion.authData, sha256(assertion.cd.raw)]);
  const ok = credential.alg === "ES256"
    ? crypto.verify("sha256", data, { key, dsaEncoding: "der" }, assertion.signature)
    : crypto.verify("sha256", data, key, assertion.signature);
  if (!ok) throw new Error("bad signature");
  // A counter that doesn't go up means a copied key. Synced passkeys
  // (iCloud Keychain) always send 0, which is fine.
  if ((auth.signCount || credential.count) && auth.signCount <= credential.count) throw new Error("sign count went back");
  return auth.signCount;
}

module.exports = { decodeCbor, parseAuthData, coseToSpki, verifyRegistration, readAssertion, verifyAssertion, ALGS };
