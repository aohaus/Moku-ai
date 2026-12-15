const crypto = require("crypto");

// PINs are short (4–8 digits), so the hash is only one layer of defence —
// the real protection is the per-account lockout in accountApi.js.
// scrypt N=2^14 needs ~16 MB, well within the Lambda's memory.
const SCRYPT = { N: 16384, r: 8, p: 1 };
const KEY_LEN = 32;

function scrypt(pin, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(pin, salt, KEY_LEN, SCRYPT, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

async function hashPin(pin) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pin, salt);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

async function verifyPin(pin, stored) {
  const [scheme, saltB64, keyB64] = String(stored || "").split("$");
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
  const key = await scrypt(pin, Buffer.from(saltB64, "base64"));
  const expected = Buffer.from(keyB64, "base64");
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

// Burn the same CPU as a real check so "no such ID" and "wrong PIN" take
// the same time and can't be told apart.
const DUMMY_HASH = "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
async function burnPinCheck(pin) {
  await verifyPin(pin, DUMMY_HASH);
  return false;
}

// PINs: logging in still takes the old 4–5 digit PINs (until the parent
// changes them on the admin page); a new or changed PIN must be at least
// the admin setting auth.pinMinLength digits (default 6), up to PIN_MAX.
const PIN_MAX = 8;
const PIN_LOGIN_RE = /^\d{4,8}$/;

function pinFormatOk(pin, minLength) {
  const min = Math.max(4, Math.min(PIN_MAX, minLength || 6));
  return new RegExp(`^\\d{${min},${PIN_MAX}}$`).test(String(pin));
}

// Is this a real calendar day? (Feb 29 is allowed: a birthday can be one.)
function isDay(month, day) {
  const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}

// Looks like a date (a birthday is the first thing a sibling tries):
// DDMM / MMDD, DDMMYY / MMDDYY / YYMMDD, DDMMYYYY / MMDDYYYY / YYYYMMDD,
// or a year 1940–2039 on its own.
function looksLikeDate(pin) {
  const n = (a, b) => parseInt(pin.slice(a, b), 10);
  const len = pin.length;
  if (len === 4) {
    const year = n(0, 4);
    return isDay(n(0, 2), n(2, 4)) || isDay(n(2, 4), n(0, 2)) || (year >= 1940 && year <= 2039);
  }
  if (len === 6) {
    return isDay(n(2, 4), n(0, 2)) || isDay(n(0, 2), n(2, 4)) || isDay(n(2, 4), n(4, 6));
  }
  if (len === 8) {
    const yearOk = (y) => y >= 1940 && y <= 2039;
    return (yearOk(n(4, 8)) && (isDay(n(2, 4), n(0, 2)) || isDay(n(0, 2), n(2, 4)))) ||
      (yearOk(n(0, 4)) && isDay(n(4, 6), n(6, 8)));
  }
  return false;
}

// Reject PINs a sibling or friend would guess first: one repeated digit, a
// straight run, a short block repeated (1212, 123123), pairs (112233),
// a mirror (123321) or a date.
function isWeakPin(pin) {
  pin = String(pin);
  if (/^(\d)\1+$/.test(pin)) return true;
  const up = "0123456789012345";
  const down = "9876543210987654";
  if (up.includes(pin) || down.includes(pin)) return true;
  for (let size = 2; size <= pin.length / 2; size++) {
    if (pin.length % size === 0 && pin.slice(0, size).repeat(pin.length / size) === pin) return true;
  }
  if (pin.length % 2 === 0 && /^((\d)\2)+$/.test(pin)) return true;
  if (pin.length >= 6 && pin === pin.split("").reverse().join("")) return true;
  return looksLikeDate(pin);
}

// The admin page's passphrase (admin.html only; the admin still plays on the
// hub with a PIN). Long beats complicated: at least 12 characters, not one
// character over and over, and not the Player ID.
const PASSPHRASE_MIN = 12;
const PASSPHRASE_MAX = 128;
function checkPassphrase(pass, loginId) {
  pass = String(pass ?? "");
  if (pass.length < PASSPHRASE_MIN || pass.length > PASSPHRASE_MAX) return "length";
  if (new Set(pass.toLowerCase()).size < 5) return "weak";
  if (loginId && pass.toLowerCase().includes(String(loginId).toLowerCase())) return "weak";
  return null;
}

module.exports = {
  hashPin, verifyPin, burnPinCheck, isWeakPin, pinFormatOk, checkPassphrase,
  PIN_MAX, PIN_LOGIN_RE, PASSPHRASE_MIN, PASSPHRASE_MAX,
};
