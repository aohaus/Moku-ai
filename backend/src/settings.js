// Settings the parent can change on the admin page (admin.html「⚙️ 設定」,
// GET/PUT /admin/settings), instead of numbers written into the code.
//
// Each setting is declared once in SCHEMA with its default and limits. The
// table keeps only the values the admin changed (pk "CONFIG", sk "SETTINGS"),
// so a new setting starts at its default without any data migration, and
// "back to default" just drops the stored value.
//
// To add one: add an entry to SCHEMA, then read it where it is used with
// `(await settings.get())["<key>"]`. The admin page draws its form from
// SCHEMA, so it needs no change. Labels and help are Japanese (the admin page
// is for the parent, SPEC.md §12).

const SCHEMA = [
  {
    key: "rooms.inviteExpiryMinutes",
    group: "マルチプレイ",
    label: "招待の有効時間",
    help: "部屋(Riddle Race / Moyomoyo / Moku Wolf の Multiplayer)への招待は、招待されてからこの時間までに入らなければ、その人の一覧とハブの Invites から消えます。だれも入らなかった部屋は、作ってからこの時間で閉じます。",
    type: "int",
    unit: "分",
    default: 60,
    min: 5,
    max: 1440,
  },
  {
    key: "rooms.lobbyMaxMinutes",
    group: "マルチプレイ",
    label: "ロビーで待てる時間",
    help: "部屋を作ってからこの時間がたってもゲームが始まらなければ、人が入っていても部屋を閉じます。",
    type: "int",
    unit: "分",
    default: 120,
    min: 10,
    max: 1440,
  },
  {
    key: "challenges.expiryMinutes",
    group: "マルチプレイ",
    label: "チャレンジの有効時間",
    help: "Moku Bridge の Challenge a Friend で、最後の動き(作った・どちらかが渡った)からこの時間、もう1人が渡らなければ、チャレンジは時間切れになります(勝ち負けなし)。",
    type: "int",
    unit: "分",
    default: 60,
    min: 10,
    max: 20160,
  },
  {
    key: "matches.inviteHours",
    group: "マルチプレイ",
    label: "対局のお知らせを出す時間",
    help: "Moku Chess の Play a Friend で自分の番になった対局は、相手が指してからこの時間がたつと、ハブの Invites に出なくなります(対局はそのまま残り、Moku Chess の Your games から続けられます)。",
    type: "int",
    unit: "時間",
    default: 24,
    min: 1,
    max: 168,
  },
  // Records the server keeps
  {
    key: "logs.keepDays",
    group: "記録の保管",
    label: "アクセスログを残す日数",
    help: "管理画面の「📜 アクセスログ」の記録(ログイン・プレイ・設定変更)を、書いてからこの日数のあとに自動で消します。前に書いた記録にも効きます(変えた時と、アクセスログを開いた時に、古い記録から順にそろえます)。",
    type: "int",
    unit: "日",
    default: 720,
    min: 7,
    max: 1825,
  },
  // Logging in (accountApi.js, pin.js)
  {
    key: "auth.pinMinLength",
    group: "ログイン",
    label: "PIN の最小の桁数",
    help: "新しく作る PIN と変える PIN の桁数(最大 8 桁)。今までの短い PIN はそのままログインできます(「👥 ユーザー」で PIN を変えると、この桁数以上になります)。誕生日のような日付・1212・123123 なども使えません。",
    type: "int",
    unit: "桁",
    default: 6,
    min: 4,
    max: 8,
  },
  // Moku Alley: the two CPU friends (alley.js)
  {
    key: "alley.enabled",
    group: "Moku Alley(CPU の友達)",
    label: "CPU の友達を出す",
    help: "1 = 出す、0 = 出さない。Moku Min と Devi Moku が、Players・The Hollow・Moku Chess の Play a Friend・Moku Bridge の Challenge a Friend・Moku Word Riddles の Riddle Race に友達として出ます。0 にすると一覧から消え、続いている対局・チャレンジでも動かなくなります。",
    type: "int",
    unit: "",
    default: 1,
    min: 0,
    max: 1,
  },
  {
    key: "alley.fromHour",
    group: "Moku Alley(CPU の友達)",
    label: "来る時間(から)",
    help: "マレーシア時間で、この時から「来る時間(まで)」の間だけ、CPU の友達がときどき来ます(夜から朝はいません)。",
    type: "int",
    unit: "時",
    default: 8,
    min: 0,
    max: 23,
  },
  {
    key: "alley.toHour",
    group: "Moku Alley(CPU の友達)",
    label: "来る時間(まで)",
    help: "マレーシア時間で、この時になると帰ります。",
    type: "int",
    unit: "時",
    default: 22,
    min: 1,
    max: 24,
  },
  {
    key: "alley.presencePercent",
    group: "Moku Alley(CPU の友達)",
    label: "いる確率",
    help: "来る時間の中で、30分ごとに、CPU の友達それぞれがこの確率で Online になります(いつもいるわけではありません)。",
    type: "int",
    unit: "%",
    default: 70,
    min: 10,
    max: 100,
  },
  {
    key: "alley.chessLevel",
    group: "Moku Alley(CPU の友達)",
    label: "チェスの強さ",
    help: "Moku Chess の CPU と同じ 1〜10 のレベル。3 くらいがふつうの子どもと同じくらいです。",
    type: "int",
    unit: "",
    default: 3,
    min: 1,
    max: 10,
  },
  {
    key: "alley.chessMoveSeconds",
    group: "Moku Alley(CPU の友達)",
    label: "チェスの考える時間",
    help: "相手が指してから、CPU の友達が指すまでのだいたいの時間(この半分〜1.5倍)。いない時は、来てから指します。",
    type: "int",
    unit: "秒",
    default: 12,
    min: 2,
    max: 3600,
  },
  {
    key: "alley.bridgeMinutes",
    group: "Moku Alley(CPU の友達)",
    label: "橋を渡るまでの時間",
    help: "Moku Bridge のチャレンジを受けてから、CPU の友達が渡り終えるまでのだいたいの時間(この半分〜1.5倍)。いない時は、来てから渡ります。",
    type: "int",
    unit: "分",
    default: 3,
    min: 1,
    max: 120,
  },
  {
    key: "alley.riddleSolvePercent",
    group: "Moku Alley(CPU の友達)",
    label: "Riddle Race で解ける確率",
    help: "Moku Word Riddles の Riddle Race で、CPU の友達が1問を解ける確率(Easy の問題は +20%、Tricky は −20%)。高くすると強くなります。",
    type: "int",
    unit: "%",
    default: 50,
    min: 5,
    max: 95,
  },
  {
    key: "alley.riddleSeconds",
    group: "Moku Alley(CPU の友達)",
    label: "Riddle Race で答えるまでの時間",
    help: "問題が出てから、CPU の友達が正解を出すまでのだいたいの時間(この半分〜1.5倍。45秒の制限時間の中)。短くすると速くなります。",
    type: "int",
    unit: "秒",
    default: 24,
    min: 4,
    max: 40,
  },
];

const BY_KEY = new Map(SCHEMA.map((s) => [s.key, s]));

function defaults() {
  const out = {};
  for (const s of SCHEMA) out[s.key] = s.default;
  return out;
}

function valid(s, v) {
  return s.type === "int" && Number.isInteger(v) && v >= s.min && v <= s.max;
}

// Stored overrides on top of the defaults. A stored value that no longer
// fits (a setting removed, or its limits narrowed) falls back to the default.
function resolve(stored) {
  const values = defaults();
  const overrides = (stored && stored.values) || {};
  for (const [key, v] of Object.entries(overrides)) {
    const s = BY_KEY.get(key);
    if (s && valid(s, v)) values[key] = v;
  }
  return values;
}

// { values: { key: number | null } } from the admin page. null = back to the
// default. Returns { overrides, changes } or { error: { key, message } }.
function applyPatch(stored, patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return { error: { key: null, message: "values is required." } };
  const before = resolve(stored);
  const overrides = { ...((stored && stored.values) || {}) };
  for (const [key, v] of Object.entries(patch)) {
    const s = BY_KEY.get(key);
    if (!s) return { error: { key, message: `Unknown setting: ${key}` } };
    if (v === null || v === s.default) {
      delete overrides[key];
    } else if (!valid(s, v)) {
      return { error: { key, message: `${s.label}: ${s.min}〜${s.max}${s.unit || ""}の整数` } };
    } else {
      overrides[key] = v;
    }
  }
  // Drop leftovers of settings that no longer exist.
  for (const key of Object.keys(overrides)) if (!BY_KEY.has(key)) delete overrides[key];
  const after = resolve({ values: overrides });
  const changes = SCHEMA.filter((s) => before[s.key] !== after[s.key]).map((s) => ({ key: s.key, from: before[s.key], to: after[s.key] }));
  return { overrides, changes };
}

// What the admin page draws: every setting with its value and default.
function view(stored) {
  const values = resolve(stored);
  return {
    settings: SCHEMA.map((s) => ({ ...s, value: values[s.key], isDefault: values[s.key] === s.default })),
    updatedAt: (stored && stored.updatedAt) || null,
    updatedBy: (stored && stored.updatedBy) || null,
  };
}

// The values for the game APIs. Read through a short cache, so a busy room
// doesn't read the table on every poll; an admin change shows up within
// `cacheMs`. If the read fails, the defaults (or the last good values) are used.
function createSettings(store, { now = () => Date.now(), cacheMs = 60 * 1000 } = {}) {
  let cached = null;
  let at = 0;
  return {
    async get() {
      if (cached && now() - at < cacheMs) return cached;
      try {
        cached = resolve(await store.getSettings());
      } catch (e) {
        console.error(e);
        cached = cached || defaults();
      }
      at = now();
      return cached;
    },
  };
}

module.exports = { SCHEMA, defaults, resolve, applyPatch, view, createSettings };
