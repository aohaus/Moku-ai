#!/usr/bin/env node
// Admin CLI for Moku accounts (run by a parent, with AWS credentials set up).
//
//   node scripts/accounts.js list
//   node scripts/accounts.js reset-pin <loginId> <newPin>   forgot-PIN help; logs out all devices
//   node scripts/accounts.js unlock <loginId>               clear a too-many-tries lock
//   node scripts/accounts.js delete <loginId>               remove account + cloud save
//   node scripts/accounts.js create-admin <loginId> <pin>   make the admin account; the PIN is for
//                                                           playing on the hub. Run again to change it
//   node scripts/accounts.js admin-passphrase <loginId>     set the admin page's passphrase (admin.html,
//                                                           12+ characters). Asks for it, so it never
//                                                           sits in the shell history. Logs the admin
//                                                           page out everywhere
//   node scripts/accounts.js admin-passkey-reset <loginId>  forget the admin page's Face ID / Touch ID
//                                                           (lost phone): the next admin login makes a new one
//
// PINs and the passphrase are written without the API's pepper (this has no
// AUTH_SECRET); the API rewrites them with the pepper at the next login.
//
// Table name defaults to "moku-accounts" (template.yaml); override with ACCOUNTS_TABLE_NAME.

process.env.ACCOUNTS_TABLE_NAME = process.env.ACCOUNTS_TABLE_NAME || "moku-accounts";
const crypto = require("crypto");
const store = require("../src/accountStore");
const { hashPin, isWeakPin, pinFormatOk, checkPassphrase, PIN_MAX, PASSPHRASE_MIN } = require("../src/pin");
const settings = require("../src/settings");

// The same rule as the API: at least the admin setting auth.pinMinLength digits.
async function checkNewPin(pin) {
  const min = settings.resolve(await store.getSettings())["auth.pinMinLength"];
  if (!pinFormatOk(pin || "", min) || isWeakPin(pin)) {
    throw new Error(`PIN must be ${min}–${PIN_MAX} digits and not too easy (no 1212, 123123 or dates)`);
  }
}

// Ask without echoing what is typed (CloudShell is a real terminal).
function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error("run this in a terminal (it asks for the passphrase)"));
    stdout.write(question);
    let text = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (ch) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          stdout.write("\n");
          return resolve(text);
        }
        if (c === "\u0003") {
          stdin.setRawMode(false);
          stdout.write("\n");
          return reject(new Error("cancelled"));
        }
        if (c === "\u007f" || c === "\b") text = text.slice(0, -1);
        else text += c;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const [cmd, rawId, arg] = process.argv.slice(2);
  const loginId = (rawId || "").trim().toLowerCase();
  const needUser = async () => {
    const user = loginId && (await store.getUser(loginId));
    if (!user) throw new Error(`no such account: ${rawId}`);
    return user;
  };

  switch (cmd) {
    case "list": {
      const users = await store.listUsers();
      users.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      for (const u of users) {
        const lock = u.lockedUntil > Date.now() ? `  LOCKED until ${new Date(u.lockedUntil).toISOString()}` : "";
        console.log(`${u.loginId.padEnd(16)} ${u.displayName.padEnd(12)} ${u.createdAt}${lock}`);
      }
      console.log(`${users.length} account(s)`);
      break;
    }
    case "reset-pin": {
      const user = await needUser();
      await checkNewPin(arg);
      await store.updateUser(loginId, { pinHash: await hashPin(arg), pinLen: arg.length, tv: user.tv + 1, failCount: 0, lockedUntil: 0 });
      console.log(`PIN reset for ${loginId}. Other devices are logged out.`);
      break;
    }
    case "create-admin": {
      if (!/^[a-z0-9_-]{3,16}$/.test(loginId)) throw new Error("ID: 3–16 letters, numbers, - or _");
      await checkNewPin(arg);
      const existing = await store.getUser(loginId);
      if (existing && existing.role !== "admin") {
        throw new Error(`${loginId} is a player's account. Pick another ID for the admin.`);
      }
      if (existing) {
        await store.updateUser(loginId, { pinHash: await hashPin(arg), pinLen: arg.length, tv: existing.tv + 1, failCount: 0, lockedUntil: 0 });
        console.log(`Admin ${loginId}: PIN changed. Other devices are logged out.`);
        break;
      }
      // Not counted toward MaxUsers, and hidden from the Players list.
      await store.createUser(
        {
          loginId,
          uid: crypto.randomBytes(8).toString("hex"),
          displayName: "Admin",
          role: "admin",
          pinHash: await hashPin(arg),
          pinLen: arg.length,
          tv: 1,
          failCount: 0,
          lockedUntil: 0,
          lastSeenAt: 0,
          createdAt: new Date().toISOString(),
        },
        0,
        { uncounted: true }
      );
      console.log(`Admin ${loginId} created. Next: node scripts/accounts.js admin-passphrase ${loginId}`);
      break;
    }
    case "admin-passphrase": {
      const user = await needUser();
      if (user.role !== "admin") throw new Error(`${loginId} is not the admin account.`);
      console.log(`The admin page's passphrase: ${PASSPHRASE_MIN}+ characters. A few words with spaces is good`);
      console.log("(e.g. four words only you would put together). It is not the PIN.");
      const pass = await askHidden("Passphrase: ");
      const problem = checkPassphrase(pass, loginId);
      if (problem === "length") throw new Error(`Use ${PASSPHRASE_MIN}–128 characters.`);
      if (problem) throw new Error("Too easy to guess (repeats, or has the ID in it). Try another.");
      if ((await askHidden("Again: ")) !== pass) throw new Error("The two didn't match. Nothing changed.");
      await store.updateUser(loginId, {
        passHash: await hashPin(pass),
        passVer: (user.passVer || 0) + 1,
        passFail: 0,
        passLockedUntil: 0,
      });
      console.log(`Done. Log in at https://dechatgpt.com/Moku-ai/admin.html with ${loginId} and the passphrase.`);
      break;
    }
    case "admin-passkey-reset": {
      const user = await needUser();
      if (user.role !== "admin") throw new Error(`${loginId} is not the admin account.`);
      const keep = (user.passkeys || []).filter((c) => !c.admin);
      // A new passVer also logs out the admin page everywhere.
      await store.updateUser(loginId, { passkeys: keep, passVer: (user.passVer || 0) + 1 });
      console.log("Done. Log in to admin.html with the passphrase; it will ask you to set up Face ID / Touch ID again.");
      break;
    }
    case "unlock":
      await needUser();
      await store.updateUser(loginId, { failCount: 0, lockedUntil: 0, passFail: 0, passLockedUntil: 0 });
      console.log(`Unlocked ${loginId}.`);
      break;
    case "delete":
      await needUser();
      await store.deleteUser(loginId);
      console.log(`Deleted ${loginId} and its cloud save.`);
      break;
    default:
      console.log("usage: node scripts/accounts.js list | reset-pin <id> <pin> | unlock <id> | delete <id> | create-admin <id> <pin> | admin-passphrase <id> | admin-passkey-reset <id>");
      process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exitCode = 1;
});
