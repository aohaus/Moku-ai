/*
 * Mokulingo — the grammar quiz engine: reads the question bank from Markdown
 * (data/grammar-db.md) and checks answers. The questions live only in the
 * Markdown file: adding one never needs a code change.
 *
 * UMD: the browser gets window.MokuGrammar (mokulingo.html fetches
 * data/grammar-db.md and calls MokuGrammar.parse(text)); Node gets require()
 * (backend/test/grammarDb.test.js checks every question with the same parser).
 *
 * Question types (see the comment at the top of data/grammar-db.md):
 *   choice  Multiple choice, the stem has "____", options A–D, Answer = letter
 *   gap     Sentence completion, typed, NO MORE THAN <Limit> WORDS, Answer + Also
 *   error   Spot the error, the wrong part is in [brackets], Fix = the correction
 *   best    Which sentence is correct? options A–D, Answer = letter
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MokuGrammar = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TYPES = { choice: 1, gap: 1, error: 1, best: 1 };
  var LETTERS = ['A', 'B', 'C', 'D'];
  var FIELDS = ['grammar', 'type', 'context', 'question', 'a', 'b', 'c', 'd', 'answer', 'also', 'limit', 'fix', 'why', 'rule', 'mistake', 'example'];

  // Text → { questions, problems: [{ id, msg }], duplicates: [id] }
  function parse(md, grammarIds) {
    var text = String(md || '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
    var blocks = text.split(/^##\s*ID:\s*/m).slice(1);
    var out = [], problems = [], duplicates = [], seen = {};
    var known = null;
    if (grammarIds) { known = {}; grammarIds.forEach(function (g) { known[g] = 1; }); }
    blocks.forEach(function (block) {
      var lines = block.split('\n');
      var id = lines.shift().trim();
      var f = {};
      lines.forEach(function (line) {
        if (/^#/.test(line)) return;                       // a "# Grammar" heading between questions
        var m = line.match(/^\s*([A-Za-z]+)\s*:\s*(.*)$/);
        if (!m) return;
        var k = m[1].toLowerCase();
        if (FIELDS.indexOf(k) >= 0) f[k] = m[2].trim();
      });
      var q = build(id, f);
      var bad = validate(q, known);
      if (seen[id]) { duplicates.push(id); return; }
      seen[id] = 1;
      if (bad) { problems.push({ id: id, msg: bad }); return; }
      out.push(q);
    });
    return { questions: out, problems: problems, duplicates: duplicates };
  }

  function build(id, f) {
    var q = {
      id: id, grammar: f.grammar || '', type: (f.type || '').toLowerCase(), context: f.context || '',
      question: f.question || '', why: f.why || '', rule: f.rule || '', example: f.example || '',
      mistake: null, options: null, answer: null, also: [], limit: 0, fix: f.fix || ''
    };
    if (f.mistake) {
      var mm = f.mistake.split(/\s*=>\s*/);
      q.mistake = { wrong: mm[0] || '', right: mm[1] || '' };
    }
    if (q.type === 'choice' || q.type === 'best') {
      q.options = [f.a, f.b, f.c, f.d];
      q.answer = LETTERS.indexOf((f.answer || '').trim().toUpperCase());
    } else if (q.type === 'gap') {
      q.answer = f.answer || '';
      q.also = f.also ? f.also.split('|').map(function (s) { return s.trim(); }).filter(Boolean) : [];
      q.limit = parseInt(f.limit, 10) || 0;
    }
    return q;
  }

  function validate(q, known) {
    if (!q.id || !/^[a-z0-9-]+$/.test(q.id)) return 'the id must be lower-case letters, digits and "-"';
    if (!TYPES[q.type]) return 'unknown Type "' + q.type + '"';
    if (!q.grammar) return 'no Grammar';
    if (known && !known[q.grammar]) return 'unknown Grammar "' + q.grammar + '"';
    if (!q.question) return 'no Question';
    if (!q.why || !q.rule || !q.example) return 'Why, Rule and Example are all needed';
    if (!q.mistake || !q.mistake.wrong || !q.mistake.right) return 'Mistake must be "wrong => right"';
    if (q.type === 'choice' || q.type === 'best') {
      if (q.options.some(function (o) { return !o; })) return 'options A, B, C and D are all needed';
      if (q.answer < 0) return 'Answer must be A, B, C or D';
      var lower = q.options.map(function (o) { return o.toLowerCase(); });
      if (lower.some(function (o, i) { return lower.indexOf(o) !== i; })) return 'two options are the same';
      if (q.type === 'choice' && q.question.indexOf('____') < 0) return 'a choice question needs "____"';
    }
    if (q.type === 'gap') {
      if (q.question.indexOf('____') < 0) return 'a gap question needs "____"';
      if (!q.answer) return 'no Answer';
      if (q.limit < 1 || q.limit > 3) return 'Limit must be 1, 2 or 3';
      var over = [q.answer].concat(q.also).filter(function (a) { return countWords(a) > q.limit; });
      if (over.length) return 'answer "' + over[0] + '" has more than ' + q.limit + ' word(s)';
    }
    if (q.type === 'error') {
      var n = (q.question.match(/\[[^\]]+\]/g) || []).length;
      if (n !== 1) return 'an error question needs exactly one [wrong part]';
      if (!q.fix) return 'no Fix';
    }
    return '';
  }

  // ---------- answers ----------
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[‘’ʼ`]/g, "'")
      .replace(/[.!?,;:"]+$/g, '').replace(/^["]+/, '').replace(/\s+/g, ' ').trim();
  }
  // IELTS counts a contraction (hadn't, 'll help) as one word; "'ll help" is 2.
  function countWords(s) { var t = norm(s); return t ? t.split(' ').length : 0; }
  // gap: → { ok, tooMany, words }
  function checkGap(q, input) {
    var v = norm(input), words = countWords(input);
    if (!v) return { ok: false, tooMany: false, words: 0, empty: true };
    var tooMany = q.limit > 0 && words > q.limit;
    var good = [q.answer].concat(q.also).map(norm);
    var ok = good.indexOf(v) >= 0;
    return { ok: ok && !tooMany, tooMany: tooMany, words: words, empty: false };
  }
  // error: the sentence split into tappable words. Every word of the [bracketed] part is "wrong"
  // (one word each, so the wrong part doesn't stand out as a longer piece); punctuation stays on its word.
  function tokens(q) {
    var m = q.question.match(/\[([^\]]+)\]/);
    var before = m ? q.question.slice(0, m.index) : q.question;
    var mid = m ? m[1] : '';
    var after = m ? q.question.slice(m.index + m[0].length) : '';
    function words(s, wrong) { return s.split(/\s+/).filter(Boolean).map(function (w) { return { text: w, wrong: wrong }; }); }
    var out = words(before, false), w = words(mid, true);
    var tail = after.match(/^[^\s]*/)[0];
    if (w.length && tail) { w[w.length - 1].text += tail; after = after.slice(tail.length); }
    return out.concat(w, words(after, false));
  }
  // The sentence with the right answer put in (for choice / gap)
  function filled(q) {
    if (q.type === 'choice') return q.question.replace('____', q.options[q.answer]);
    if (q.type === 'gap') return q.question.replace(/\s*\([^)]*\)/, '').replace('____', q.answer);
    return q.question;
  }

  return { parse: parse, checkGap: checkGap, countWords: countWords, tokens: tokens, filled: filled, norm: norm, LETTERS: LETTERS };
});
