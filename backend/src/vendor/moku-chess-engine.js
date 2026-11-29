/*
 * Moku Chess CPU engine (shared/moku-chess-engine.js)
 *
 * The CPU's thinking only (search + evaluation, 10 levels). The rules (board,
 * legal moves, endings) are shared/moku-chess-rules.js.
 *
 *   var E = MokuChessEngine(MokuChessRules.create);
 *   E.think(fen, level, history)   // → { f, t, pr } or null (history = position keys so far)
 *
 * Used by moku-chess.html (in a Web Worker: it sends MokuChessEngine.toString()
 * and MokuChessRules.create.toString(), so neither may use outside variables)
 * and by the server for Moku Alley's CPU friends (backend/src/alley.js).
 * Lambda only gets backend/, so a copy lives in backend/src/vendor/:
 * edit this file, then `cp shared/moku-chess-engine.js backend/src/vendor/`
 * (npm test fails while the two differ).
 */
function MokuChessEngine(createPosition) {
  // ルール(盤・合法手・終局)は shared/moku-chess-rules.js。ここは CPU の思考だけ
  var R = createPosition();
  var PAWN = R.PAWN, KNIGHT = R.KNIGHT, BISHOP = R.BISHOP, ROOK = R.ROOK, QUEEN = R.QUEEN, KING = R.KING, BLACK = R.BLACK;
  var board = R.board, kings = R.kings, gen = R.gen, attacked = R.attacked;
  var load = R.load, make = R.make, unmake = R.unmake, legalMoves = R.legalMoves, inCheck = R.inCheck, posKey = R.posKey;
  var VALUE = [0, 100, 320, 330, 500, 900, 0];
  var MATE = 100000, INF = 1000000;
  // 10段階: d = 読む深さ、noise = 評価に混ぜるゆらぎ、rnd = ランダムに指す確率、time = 考える上限(ms)
  var LEVELS = [
    { d: 1, noise: 220, rnd: 0.3, q: false },
    { d: 1, noise: 120, rnd: 0.12, q: true },
    { d: 2, noise: 90, rnd: 0.06, q: true },
    { d: 2, noise: 50, rnd: 0.02, q: true },
    { d: 3, noise: 35, q: true },
    { d: 3, noise: 12, q: true },
    { d: 4, q: true, time: 1200 },
    { d: 5, q: true, time: 1800 },
    { d: 6, q: true, time: 2600 },
    { d: 8, q: true, time: 3500 }
  ];
  // piece-square tables (white's view, index = row * 8 + col, row 0 = rank 8)
  var PST = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
     0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
     -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
     -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
     -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
     0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
     -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
  ];
  var KING_END = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];

  var nodes = 0, deadline = 0, stopped = false, useQ = true;

  function evaluate() {
    var mg = 0, kingW = 0, kingB = 0, nonPawn = 0, bishops = [0, 0], sq;
    for (sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = board[sq];
      if (!p) continue;
      var type = p & 7, row = sq >> 4, col = sq & 7;
      if (p & BLACK) {
        var bi = (7 - row) * 8 + col;
        if (type === KING) { kingB = bi; continue; }
        mg -= VALUE[type] + PST[type][bi];
        if (type === BISHOP) bishops[1]++;
      } else {
        var wi = row * 8 + col;
        if (type === KING) { kingW = wi; continue; }
        mg += VALUE[type] + PST[type][wi];
        if (type === BISHOP) bishops[0]++;
      }
      if (type !== PAWN) nonPawn += VALUE[type];
    }
    if (bishops[0] >= 2) mg += 30;
    if (bishops[1] >= 2) mg -= 30;
    if (nonPawn <= 1300) {
      mg += KING_END[kingW] - KING_END[kingB];
      // 勝っている側は相手の王を端へ追い、自分の王を近づける(詰ませに行く)
      var wr = kingW >> 3, wc = kingW & 7, br = 7 - (kingB >> 3), bc = kingB & 7;
      var dist = Math.abs(wr - br) + Math.abs(wc - bc);
      if (mg > 200) mg += (14 - dist) * 6;
      else if (mg < -200) mg -= (14 - dist) * 6;
    } else {
      mg += PST[KING][kingW] - PST[KING][kingB];
    }
    return R.turn() ? -mg : mg;
  }

  function orderScore(m) {
    var s = 0;
    if (m.c) s += 10000 + 10 * VALUE[m.c & 7] - VALUE[m.p & 7];
    if (m.pr) s += 9000 + VALUE[m.pr & 7];
    return s;
  }
  function order(list) {
    for (var i = 0; i < list.length; i++) list[i].s = orderScore(list[i]);
    list.sort(function (a, b) { return b.s - a.s; });
  }
  function tick() {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) stopped = true;
    return stopped;
  }
  function quiesce(alpha, beta, qd) {
    if (tick()) return 0;
    var stand = evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (qd > 6) return alpha;
    var list = gen(true);
    order(list);
    for (var i = 0; i < list.length; i++) {
      make(list[i]);
      if (attacked(kings[R.turn() ^ 1], R.turn())) { unmake(); continue; }
      var sc = -quiesce(-beta, -alpha, qd + 1);
      unmake();
      if (stopped) return 0;
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function search(depth, alpha, beta, ply) {
    if (tick()) return 0;
    var check = inCheck();
    if (check && ply < 12) depth++;
    if (depth <= 0) return useQ ? quiesce(alpha, beta, 0) : evaluate();
    var list = gen(false), legal = 0;
    order(list);
    for (var i = 0; i < list.length; i++) {
      make(list[i]);
      if (attacked(kings[R.turn() ^ 1], R.turn())) { unmake(); continue; }
      legal++;
      var sc = -search(depth - 1, -beta, -alpha, ply + 1);
      unmake();
      if (stopped) return 0;
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    if (!legal) return check ? -MATE + ply : 0;
    if (R.half() >= 100) return 0;
    return alpha;
  }
  function pack(m) { return m ? { f: m.f, t: m.t, pr: m.pr } : null; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }

  // Picks a move for the side to move. history = position keys so far
  // (repeating a position for the 3rd time scores as a draw).
  function think(fenStr, level, history) {
    load(fenStr);
    var cfg = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, (level || 1) - 1))];
    var moves = shuffle(legalMoves());
    if (!moves.length) return null;
    if (cfg.rnd && Math.random() < cfg.rnd) return pack(moves[0]);
    useQ = cfg.q; nodes = 0; stopped = false;
    deadline = Date.now() + (cfg.time || 4000);
    var seen = {};
    (history || []).forEach(function (k) { seen[k] = (seen[k] || 0) + 1; });
    var reps = moves.map(function (m) { make(m); var n = seen[posKey()] || 0; unmake(); return n; });
    function adjust(i, sc) {
      if (reps[i] >= 2) return 0;
      if (reps[i] === 1 && sc > 0) return sc - 25;
      return sc;
    }
    var i, m, sc;
    if (cfg.noise) {
      var best = moves[0], bestS = -INF;
      for (i = 0; i < moves.length; i++) {
        m = moves[i];
        make(m);
        sc = -search(cfg.d - 1, -INF, INF, 1);
        unmake();
        sc = adjust(i, sc) + (Math.random() * 2 - 1) * cfg.noise;
        if (sc > bestS) { bestS = sc; best = m; }
      }
      return pack(best);
    }
    var idx = moves.map(function (m, k) { return k; });
    idx.sort(function (a, b) { return orderScore(moves[b]) - orderScore(moves[a]); });
    var bestIdx = idx[0];
    for (var d = 1; d <= cfg.d; d++) {
      var alpha = -INF, iterBest = -1;
      for (var n = 0; n < idx.length; n++) {
        i = idx[n]; m = moves[i];
        make(m);
        sc = -search(d - 1, -INF, -alpha, 1);
        unmake();
        if (stopped) break;
        sc = adjust(i, sc);
        if (sc > alpha) { alpha = sc; iterBest = i; }
      }
      if (iterBest >= 0) {
        bestIdx = iterBest;
        idx.splice(idx.indexOf(iterBest), 1);
        idx.unshift(iterBest);
      }
      if (stopped || alpha > MATE - 200) break;
    }
    return pack(moves[bestIdx]);
  }

  return {
    START: R.START,
    load: load, fen: R.fen, posKey: posKey,
    legalMoves: legalMoves, make: make, unmake: unmake,
    inCheck: inCheck, status: R.status, think: think,
    at: R.at, turn: R.turn, kingSq: R.kingSq, sqName: R.sqName
  };
}

if (typeof module === 'object' && module.exports) module.exports = MokuChessEngine;
