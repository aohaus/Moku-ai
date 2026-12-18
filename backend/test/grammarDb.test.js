// Mokulingo: every question in data/grammar-db.md must parse (shared/moku-grammar.js),
// and the page, the hub and the bank must agree on the grammar ids and the number of questions.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const MokuGrammar = require("../../shared/moku-grammar.js");

const root = path.join(__dirname, "../..");
const md = fs.readFileSync(path.join(root, "data/grammar-db.md"), "utf8");
const page = fs.readFileSync(path.join(root, "mokulingo.html"), "utf8");
const hub = fs.readFileSync(path.join(root, "hub.html"), "utf8");
const grammarIds = [...page.match(/var GRAMMARS = \[([\s\S]*?)\n  \];/)[1].matchAll(/\{ id: '([a-z]+)'/g)].map((m) => m[1]);
const parsed = MokuGrammar.parse(md, grammarIds);

test("every Mokulingo question parses (fix the ids listed here in data/grammar-db.md)", () => {
  assert.deepEqual(parsed.problems, []);
  assert.deepEqual(parsed.duplicates, []);
  assert.ok(parsed.questions.length >= 100);
});

test("every grammar point has questions, and the hub knows the counts", () => {
  assert.equal(grammarIds.length, 16);
  for (const g of grammarIds) assert.ok(parsed.questions.some((q) => q.grammar === g), `no questions for ${g}`);
  assert.match(hub, new RegExp(`MLG_TOTAL = ${parsed.questions.length}, MLG_GRAMMARS = ${grammarIds.length}\\b`));
});

test("gap answers are judged the IELTS way (contractions are one word, word limit)", () => {
  const q = parsed.questions.find((x) => x.id === "cond-03");
  assert.equal(MokuGrammar.checkGap(q, "hadn’t acted").ok, true);
  assert.equal(MokuGrammar.checkGap(q, "Had not acted.").ok, true);
  assert.equal(MokuGrammar.checkGap(q, "had not acted sooner").tooMany, true);
  for (const x of parsed.questions.filter((q) => q.type === "gap")) {
    assert.equal(MokuGrammar.checkGap(x, x.answer).ok, true, x.id);
    for (const a of x.also) assert.equal(MokuGrammar.checkGap(x, a).ok, true, `${x.id}: ${a}`);
  }
});

test("spot-the-error questions mark only the bracketed words as wrong", () => {
  for (const q of parsed.questions.filter((x) => x.type === "error")) {
    const toks = MokuGrammar.tokens(q);
    const wrong = toks.filter((t) => t.wrong).map((t) => t.text.replace(/[.,?!]+$/, "")).join(" ");
    assert.equal(wrong, q.question.match(/\[([^\]]+)\]/)[1], q.id);
    assert.equal(toks.map((t) => t.text).join(" "), q.question.replace(/[[\]]/g, ""), q.id);
  }
});
