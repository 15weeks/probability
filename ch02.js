/* 2장 conditional probability와 Bayes rule: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 2, conditional probability and Bayes' rule: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation = 주황 (c.miss), 지금 구하는 event = 초록 (c.ok), 오류·loss·threshold = 빨강 (c.fa), 판정·추정 = 보라 (c.vio);
   주사위 그림에서 A = 주황, 조건 B = 초록 / in the dice figures A is orange and the condition B is green */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const sum = a => a.reduce((s, v) => s + v, 0);
function fillR(ctx, color, x, y, w, h, a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.restore(); }
function strokeR(ctx, color, x, y, w, h, lw = 1, dash = null) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.strokeRect(x, y, w, h); ctx.restore(); }
// n칸을 넓이 aw × ah 안에 가장 크게 놓는 격자 / the grid that fits n cells as large as possible into aw × ah
function bestGrid(n, aw, ah, smax) {
  let best = { cols: 1, rows: n, s: 0 };
  for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), s = Math.min(aw / cols, ah / rows, smax); if (s > best.s - 1e-9) best = { cols, rows, s }; }   // 같으면 열이 많은 쪽 / ties: more columns
  return best;
}

/* ---------- §1 조건 = 새 sample space (주사위 36칸) / §1 condition = new sample space (36 dice cells) ---------- */
const DICE = Array.from({ length: 36 }, (_, i) => [Math.floor(i / 6) + 1, (i % 6) + 1]);
const EVA1 = { f6: d => d[0] === 6, dbl: d => d[0] === d[1], s2: d => d[1] <= 2 };
const EVB1 = { s9: d => d[0] + d[1] >= 9, six: d => d[0] === 6 || d[1] === 6, s7: d => d[0] + d[1] === 7, dbl: d => d[0] === d[1] };
const S1 = { a: "f6", B: new Set(), cells: [] };
function setB1(k) { S1.B = new Set(); DICE.forEach((d, i) => { if (EVB1[k](d)) S1.B.add(i); }); }
const s1n = w => Math.min((w - 40) / 6, 46);   // 좁은 화면의 칸 크기 / cell size on narrow screens
const F1 = fig("cv1", w => (w >= 640 ? H(w, 0.46, 320, 400) : Math.round(6 * s1n(w) + 86 + 236)), (ctx, w, h, c) => {
  const h0 = Math.round(6 * s1n(w) + 86), P = w >= 640 ? panels(w, h, 2, 26, 300) : [{ x: 0, y: 0, w, h: h0 }, { x: 0, y: h0, w, h: h - h0 }], inA = EVA1[S1.a];
  // 왼쪽: Ω의 36칸 / left: the 36 cells of Ω
  const p0 = P[0], s0 = Math.min((p0.w - 40) / 6, (p0.h - 84) / 6), gx = p0.x + 26 + (p0.w - 30 - 6 * s0) / 2, gy = p0.y + 42;
  txt(ctx, tr("Ω: 36칸 (조건을 듣기 전)", "Ω: 36 cells (before the condition)"), p0.x + 4, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  S1.cells = [];
  DICE.forEach((d, i) => {
    const x = gx + (i % 6) * s0, y = gy + Math.floor(i / 6) * s0, b = S1.B.has(i), a = inA(d);
    if (b) fillR(ctx, c.ok, x + 1, y + 1, s0 - 2, s0 - 2, 0.22);
    if (a && b) fillR(ctx, c.miss, x + 1, y + 1, s0 - 2, s0 - 2, 0.55);
    strokeR(ctx, c.line, x + 0.5, y + 0.5, s0 - 1, s0 - 1);
    if (b) strokeR(ctx, c.ok, x + 1.5, y + 1.5, s0 - 3, s0 - 3, 2);
    if (a) strokeR(ctx, c.miss, x + 5, y + 5, s0 - 10, s0 - 10, 2);
    txt(ctx, String(d[0] + d[1]), x + s0 / 2, y + s0 / 2 + 4, { color: a && b ? c.ink : c.muted, size: Math.min(11.5, s0 * 0.32), align: "center", mono: true });
    S1.cells.push([x, y, s0]);
  });
  for (let j = 0; j < 6; j++) txt(ctx, String(j + 1), gx + j * s0 + s0 / 2, gy - 6, { color: c.muted, size: 10.5, align: "center", mono: true });
  for (let r = 0; r < 6; r++) txt(ctx, String(r + 1), gx - 8, gy + r * s0 + s0 / 2 + 4, { color: c.muted, size: 10.5, align: "right", mono: true });
  txt(ctx, tr("행 = 첫째, 열 = 둘째, 칸의 숫자 = 합", "row = first die, column = second, number = sum"), p0.x + 4, gy + 6 * s0 + 18, { color: c.muted, size: 10.5 });
  txt(ctx, tr("칸을 누르면 B에 넣고 뺍니다", "click a cell to put it in B or take it out"), p0.x + 4, gy + 6 * s0 + 33, { color: c.muted, size: 10.5 });
  // 오른쪽: B만 꺼내 크게 / right: B alone, enlarged
  const p1 = P[1], idx = [...S1.B].sort((a, b) => a - b), nB = idx.length;
  txt(ctx, nB ? tr(`B = 새 sample space (${nB}칸, 칸마다 1/${nB})`, `B = new sample space (${nB} cells, 1/${nB} each)`) : tr("B가 비었습니다", "B is empty"), p1.x + 4, p1.y + 16, { color: c.ok, size: 12.5, w: "600" });
  if (!nB) { txt(ctx, tr("P(B) = 0이면 조건으로 쓸 수 없습니다", "P(B) = 0 cannot be a condition"), p1.x + p1.w / 2, p1.y + p1.h / 2, { color: c.muted, size: 12, align: "center" }); return; }
  const g = bestGrid(nB, p1.w - 20, p1.h - 110, 64), x0 = p1.x + (p1.w - g.cols * g.s) / 2, y0 = p1.y + 30;
  let nab = 0;
  idx.forEach((i, k) => {
    const d = DICE[i], a = inA(d), x = x0 + (k % g.cols) * g.s, y = y0 + Math.floor(k / g.cols) * g.s;
    if (a) nab++;
    fillR(ctx, a ? c.miss : c.ok, x + 2, y + 2, g.s - 4, g.s - 4, a ? 0.55 : 0.22);
    strokeR(ctx, c.ok, x + 2, y + 2, g.s - 4, g.s - 4, 2);
    txt(ctx, `(${d[0]},${d[1]})`, x + g.s / 2, y + g.s / 2 + 4, { color: c.ink, size: Math.min(12.5, g.s * 0.24), align: "center", mono: true });
  });
  const by = y0 + g.rows * g.s + 22, bw = Math.min(p1.w - 20, 380), bx = p1.x + (p1.w - bw) / 2;
  fillR(ctx, c.ok, bx, by, bw, 16, 0.22); fillR(ctx, c.miss, bx, by, bw * nab / nB, 16, 0.6); strokeR(ctx, c.ok, bx, by, bw, 16, 1.5);
  txt(ctx, tr(`주황의 몫 = P(A | B) = ${nab}/${nB} = ${fx(nab / nB, 4)}`, `orange share = P(A | B) = ${nab}/${nB} = ${fx(nab / nB, 4)}`), bx, by + 34, { color: c.ink, size: 12, w: "600" });
});
F1.cv.addEventListener("pointerdown", ev => {
  const r = F1.cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  const i = S1.cells.findIndex(([cx, cy, s]) => x >= cx && x < cx + s && y >= cy && y < cy + s);
  if (i < 0) return;
  S1.B.has(i) ? S1.B.delete(i) : S1.B.add(i);
  $("i1b").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false"));
  upd1();
});
function upd1() {
  const inA = EVA1[S1.a], nA = DICE.filter(inA).length, nB = S1.B.size;
  let nAB = 0; S1.B.forEach(i => { if (inA(DICE[i])) nAB++; });
  let s = `P(A) = ${nA}/36 = ${fx(nA / 36, 4)}`;
  if (!nB) s += tr("\nB가 비었습니다: P(B) = 0이면 조건으로 쓸 수 없습니다.", "\nB is empty: P(B) = 0 cannot be a condition.");
  else {
    s += `  →  P(A | B) = |A ∩ B| / |B| = ${nAB}/${nB} = ${fx(nAB / nB, 4)}`;
    const same = nAB * 36 === nA * nB;
    s += "\n" + (nAB === 0 ? tr("B를 알면 A는 불가능합니다.", "Knowing B rules A out.") : nAB === nB ? tr("B를 알면 A는 확실합니다.", "Knowing B makes A certain.")
      : same ? tr("B가 A에 대해 아무것도 말해 주지 않습니다 (independent, 3장).", "B tells us nothing about A (independent, chapter 3).")
      : nAB * 36 > nA * nB ? tr("B를 알면 A가 더 그럴듯해집니다.", "Knowing B makes A more likely.") : tr("B를 알면 A가 덜 그럴듯해집니다.", "Knowing B makes A less likely."));
  }
  $("r1").textContent = s; F1.repaint();
}
bindSeg("i1a", v => { S1.a = v; upd1(); });
bindSeg("i1b", v => { setB1(v); upd1(); });
setB1("s9"); upd1();

// 유도 띠 / derivation strip
function grid36(ctx, c, w, h, cellFn) {
  const s = Math.min((w - 60) / 6, (h - 40) / 6), x0 = Math.max(44, (w - 6 * s) / 2), y0 = 28;
  DICE.forEach((d, i) => { const x = x0 + (i % 6) * s, y = y0 + Math.floor(i / 6) * s; cellFn(d, x, y, s); strokeR(ctx, c.line, x + 0.5, y + 0.5, s - 1, s - 1); });
  return { x0, y0, s };
}
fig("d1a", HS, (ctx, w, h, c) => {
  grid36(ctx, c, w, h, (d, x, y, s) => { if (d[0] === 6) fillR(ctx, c.miss, x + 1, y + 1, s - 2, s - 2, 0.55); });
});
fig("d1b", HS, (ctx, w, h, c) => {
  grid36(ctx, c, w, h, (d, x, y, s) => {
    const b = d[0] + d[1] >= 9;
    if (!b) { fillR(ctx, c.line, x + 1, y + 1, s - 2, s - 2, 0.55); line(ctx, [[x + 4, y + 4], [x + s - 4, y + s - 4]], c.muted, 1); return; }
    fillR(ctx, c.ok, x + 1, y + 1, s - 2, s - 2, 0.22);
    if (d[0] === 6) fillR(ctx, c.miss, x + 1, y + 1, s - 2, s - 2, 0.55);
    strokeR(ctx, c.ok, x + 1.5, y + 1.5, s - 3, s - 3, 2);
  });
});
fig("d1c", HS, (ctx, w, h, c) => {
  const cells = DICE.filter(d => d[0] + d[1] >= 9), s = Math.min((w - 50) / 5, (h - 80) / 2, 40), x0 = Math.max(44, (w - 5 * s) / 2), y0 = 44;
  cells.forEach((d, k) => {
    const x = x0 + (k % 5) * s, y = y0 + Math.floor(k / 5) * s, a = d[0] === 6;
    fillR(ctx, a ? c.miss : c.ok, x + 2, y + 2, s - 4, s - 4, a ? 0.55 : 0.22); strokeR(ctx, c.ok, x + 2, y + 2, s - 4, s - 4, 2);
    txt(ctx, `(${d[0]},${d[1]})`, x + s / 2, y + s / 2 + 4, { color: c.ink, size: Math.min(11, s * 0.27), align: "center", mono: true });
  });
  txt(ctx, "A ∩ B: 4 / 10", w / 2, y0 + 2 * s + 24, { color: c.miss, size: 12.5, align: "center", w: "700" });
});

/* ---------- §2 multiplication rule: lot 시험 (움직임) / §2 multiplication rule: lot test (animated) ---------- */
const S2 = { N: 20, D: 3, k: 4, R: rng(2), runs: 0, acc: 0, rej: [0, 0, 0, 0, 0, 0], last: null, slot: [], t: 0 };
function slots2() { S2.slot = rng(22).shuffle(Array.from({ length: S2.N }, (_, i) => i)); }   // chip 번호 → 자리 / chip id → display slot
function probs2() {        // 단계마다 정상일 확률, 단계마다 거절될 확률, 받아들일 확률 / per-stage good probability, rejection at each stage, acceptance
  const fac = [], rej = []; let run = 1;
  for (let i = 0; i < S2.k; i++) { const g = (S2.N - S2.D - i) / (S2.N - i); rej.push(run * (1 - g)); run *= g; fac.push(g); }
  return { fac, rej, acc: run };
}
function trial2() {        // k개를 되돌려 놓지 않고 꺼낸다 (번호 < D가 불량) / draw k without replacement (ids < D are defective)
  const order = S2.R.shuffle(Array.from({ length: S2.N }, (_, i) => i)).slice(0, S2.k);
  let st = -1; for (let i = 0; i < order.length; i++) if (order[i] < S2.D) { st = i; break; }
  if (st < 0) S2.acc++; else S2.rej[st]++;
  S2.runs++; S2.last = { order: st < 0 ? order : order.slice(0, st + 1), st };
}
function reset2() { S2.R.reseed(2); S2.runs = 0; S2.acc = 0; S2.rej = [0, 0, 0, 0, 0, 0]; S2.last = null; S2.t = 0; }
const cs2 = w => Math.max(6, Math.min(18, (w - 24) / S2.N - 2));
const F2 = fig("cv2", w => Math.round(cs2(w) + 262), (ctx, w, h, c) => {
  const { N, D, k } = S2, pr = probs2();
  // 1) lot의 chip / the chips of the lot
  txt(ctx, tr(`lot: chip ${N}개, 불량 ${D}개 (빨강)`, `lot: ${N} chips, ${D} defective (red)`), 12, 16, { color: c.ink, size: 12.5, w: "600" });
  const cs = cs2(w), ly = 26, drawn = new Map();
  if (S2.last) S2.last.order.forEach((id, j) => drawn.set(id, j + 1));
  for (let id = 0; id < N; id++) {
    const x = 12 + S2.slot[id] * (cs + 2);
    fillR(ctx, id < D ? c.fa : c.bg, x, ly, cs, cs, id < D ? 0.85 : 1); strokeR(ctx, c.line, x + 0.5, ly + 0.5, cs - 1, cs - 1);
    if (drawn.has(id)) { strokeR(ctx, c.miss, x - 1, ly - 1, cs + 2, cs + 2, 2.2); txt(ctx, String(drawn.get(id)), x + cs / 2, ly + cs + 12, { color: c.miss, size: 10.5, align: "center", mono: true, w: "700" }); }
  }
  // 2) 단계마다의 tree / the stage-by-stage tree
  const ty = ly + cs + 46, tx0 = 26, tx1 = w - 104, dx = (tx1 - tx0) / k, drop = 40;
  for (let i = 0; i < k; i++) {
    const xa = tx0 + i * dx, xb = xa + dx;
    line(ctx, [[xa, ty], [xb, ty]], c.sig, 2);
    txt(ctx, `${N - D - i}/${N - i}`, (xa + xb) / 2, ty - 7, { color: c.sig, size: 11, align: "center", mono: true });
    line(ctx, [[xa, ty], [xa + dx * 0.4, ty + drop]], c.fa, 1.6);
    dot(ctx, xa + dx * 0.4, ty + drop, 4, c.fa);
    txt(ctx, `${D}/${N - i}`, xa + dx * 0.2 - 3, ty + drop * 0.5 + 10, { color: c.fa, size: 10.5, align: "right", mono: true });
    dot(ctx, xa, ty, 4.5, i === 0 ? c.ink : c.sig);
  }
  txt(ctx, tr("거절", "reject"), tx0 + dx * 0.4 + 8, ty + drop + 4, { color: c.fa, size: 11 });
  dot(ctx, tx1, ty, 6, c.ok);
  txt(ctx, tr("받아들임", "accept"), tx1 + 10, ty + 4, { color: c.ok, size: 12, w: "700" });
  txt(ctx, fx(pr.acc, 4), tx1 + 10, ty + 19, { color: c.ok, size: 11.5, mono: true });
  // 3) 길이 1의 막대: 계산과 simulation / bars of length 1: computed and simulated
  const bx = 12, bw = w - 24, bh = 18, by1 = ty + drop + 42, by2 = by1 + 48;
  txt(ctx, tr("계산 (multiplication rule): 길이 1의 막대를 단계마다 자름", "computed (multiplication rule): a bar of length 1 cut at each stage"), bx, by1 - 6, { color: c.ink, size: 11.5 });
  let x = bx;
  pr.rej.forEach((r, i) => { const ww = r * bw; fillR(ctx, c.fa, x, by1, ww, bh, i % 2 ? 0.45 : 0.75); if (ww > 20) txt(ctx, String(i + 1), x + ww / 2, by1 + 13, { color: c.bg, size: 10.5, align: "center", mono: true, w: "700" }); x += ww; });
  fillR(ctx, c.ok, x, by1, pr.acc * bw, bh, 0.75);
  if (pr.acc * bw > 120) txt(ctx, tr(`받아들임 ${fx(pr.acc, 4)}`, `accept ${fx(pr.acc, 4)}`), x + pr.acc * bw / 2, by1 + 13, { color: c.bg, size: 11, align: "center", w: "700" });
  strokeR(ctx, c.muted, bx, by1, bw, bh, 1);
  txt(ctx, S2.runs ? tr(`simulation: lot ${S2.runs.toLocaleString()}개`, `simulation: ${S2.runs.toLocaleString()} lots`) : tr("simulation: '▶ 재생'을 누르세요", "simulation: press '▶ Play'"), bx, by2 - 6, { color: c.miss, size: 11.5, w: "600" });
  if (S2.runs) {
    x = bx;
    for (let i = 0; i < k; i++) { const ww = S2.rej[i] / S2.runs * bw; fillR(ctx, c.miss, x, by2, ww, bh, i % 2 ? 0.25 : 0.4); x += ww; }
    const wa = S2.acc / S2.runs * bw; fillR(ctx, c.miss, x, by2, wa, bh, 0.85);
    if (wa > 120) txt(ctx, tr(`받아들임 ${fx(S2.acc / S2.runs, 4)}`, `accept ${fx(S2.acc / S2.runs, 4)}`), x + wa / 2, by2 + 13, { color: c.bg, size: 11, align: "center", w: "700" });
  }
  strokeR(ctx, c.muted, bx, by2, bw, bh, 1);
  const xe = bx + (1 - pr.acc) * bw; line(ctx, [[xe, by1 - 3], [xe, by2 + bh + 3]], c.ok, 1.5, [4, 3]);
  txt(ctx, tr("빨간 조각 i = i번째에서 불량 발견 · 초록 = 받아들임 · 주황 = simulation", "red piece i = defect found at draw i · green = accept · orange = simulation"), bx, by2 + bh + 18, { color: c.muted, size: 10.5 });
});
function read2() {
  const pr = probs2(), f = Array.from({ length: S2.k }, (_, i) => `${S2.N - S2.D - i}/${S2.N - i}`).join(" · ");
  let s = tr(`P(받아들임) = ${f} = ${fx(pr.acc, 4)}  (= C(${S2.N - S2.D},${S2.k}) / C(${S2.N},${S2.k}))`, `P(accept) = ${f} = ${fx(pr.acc, 4)}  (= C(${S2.N - S2.D},${S2.k}) / C(${S2.N},${S2.k}))`);
  s += S2.runs ? tr(`\nsimulation: lot ${S2.runs.toLocaleString()}개 중 ${S2.acc.toLocaleString()}개 받아들임 → ${fx(S2.acc / S2.runs, 4)}`, `\nsimulation: ${S2.acc.toLocaleString()} of ${S2.runs.toLocaleString()} lots accepted → ${fx(S2.acc / S2.runs, 4)}`)
    : tr("\n'▶ 재생'을 누르면 lot 시험을 되풀이합니다.", "\nPress '▶ Play' to repeat the lot test.");
  $("r2").textContent = s;
}
bindRange("i2n", "o2n", v => String(v), v => { S2.N = v; slots2(); reset2(); read2(); F2.w = 0; F2.repaint(); });
bindRange("i2d", "o2d", v => String(v), v => { S2.D = v; reset2(); read2(); F2.repaint(); });
bindRange("i2k", "o2k", v => String(v), v => { S2.k = v; reset2(); read2(); F2.repaint(); });
anim({ play: "b2p", once: "b2o", reset: "b2r", target: "cv2",
  step: (dt, once) => {
    if (once) for (let i = 0; i < 100; i++) trial2();
    else { S2.t += dt; if (S2.t > 0.1) { S2.t = 0; for (let i = 0; i < 8; i++) trial2(); } }
    read2(); return S2.runs < 200000;
  },
  onReset: () => { reset2(); read2(); }, draw: () => F2.repaint() });
slots2(); read2();

/* ---------- §3–4 날씨 → packet loss: tree, 넓이, 뒤집은 tree / weather → packet loss: tree, area, reversed tree ---------- */
const W3 = { pri: [0.7, 0.2, 0.1], loss: [0.02, 0.1, 0.5] };
const DEF3 = { pri: [0.7, 0.2, 0.1], loss: [0.02, 0.1, 0.5] };             // 유도 띠의 고정 값 / fixed values for the strips
const REG3 = { mild: [0.7, 0.2, 0.1], rainy: [0.4, 0.35, 0.25], dry: [0.9, 0.08, 0.02] };
const WN3 = [["맑음", "clear"], ["비", "rain"], ["폭우", "heavy rain"]];
const wn = i => tr(WN3[i][0], WN3[i][1]);
const joint3 = (d = W3) => d.pri.map((p, i) => p * d.loss[i]);
// 가지 label을 선에서 비켜 놓는다 (side: −1 위, +1 아래, 0 = 선이 내려가면 아래) / push a branch label off its line (side: −1 above, +1 below, 0 = below if the line goes down)
function branchLab(ctx, s, xa, ya, xb, yb, t, side, o) {
  const ang = Math.atan2(yb - ya, xb - xa), up = side < 0 || (side === 0 && yb <= ya + 0.5);
  const nx = up ? Math.sin(ang) : -Math.sin(ang), ny = up ? -Math.cos(ang) : Math.cos(ang);
  txt(ctx, s, xa + (xb - xa) * t + nx * 11, ya + (yb - ya) * t + ny * 11 + 4, { align: "center", ...o });
}
// 원인 → 결과 tree / cause → effect tree. b = {x, y, w, h}
function treeFwd(ctx, c, b, d, o = {}) {
  const x0 = b.x + 8, x1 = b.x + b.w * 0.38, x2 = b.x + b.w * 0.72, yr = b.y + b.h / 2, j = joint3(d), dy = b.h / 11;
  d.pri.forEach((p, i) => {
    const yi = b.y + b.h * (i + 0.5) / 3, yl = yi - dy, yn = yi + dy;
    line(ctx, [[x0, yr], [x1, yi]], c.sig, 1.2 + 5 * p);
    branchLab(ctx, fx(p, 2), x0, yr, x1, yi, 0.5, 0, { color: c.sig, size: 11, mono: true });
    alpha(ctx, o.dimL ? 0.28 : 1, () => {
      line(ctx, [[x1, yi], [x2, yl]], c.fa, 1.2 + 4 * d.loss[i]);
      branchLab(ctx, fx(d.loss[i], 2), x1, yi, x2, yl, 0.5, -1, { color: c.fa, size: 10.5, mono: true });
      dot(ctx, x2, yl, 3.5, c.fa);
      txt(ctx, `L  ${fx(j[i], 4)}`, x2 + 7, yl + 4, { color: c.fa, size: 11.5, w: "700", mono: true });
    });
    alpha(ctx, o.dimN ? 0.28 : 1, () => {
      line(ctx, [[x1, yi], [x2, yn]], c.muted, 1.2);
      branchLab(ctx, fx(1 - d.loss[i], 2), x1, yi, x2, yn, 0.5, 1, { color: c.muted, size: 10.5, mono: true });
      dot(ctx, x2, yn, 3.5, c.muted);
      txt(ctx, `Lᶜ ${fx(p - j[i], 4)}`, x2 + 7, yn + 4, { color: c.muted, size: 11.5, mono: true });
    });
    dot(ctx, x1, yi, 4.5, c.sig);
    txt(ctx, wn(i), x1 - 6, yi > yr + 1 ? yi + 18 : yi - 9, { color: c.ink, size: 11.5, align: "right", w: "600" });
  });
  dot(ctx, x0, yr, 5, c.ink);
}
// 넓이 그림: 폭 = prior, 빨간 높이 = loss 확률 / area picture: width = prior, red height = loss probability
function mosaic3(ctx, c, x, y, s, d, o = {}) {
  let xx = x; const cols = [];
  d.pri.forEach((p, i) => {
    const cw = p * s, lh = d.loss[i] * s;
    fillR(ctx, i % 2 ? c.wash : c.sigwash, xx, y, cw, s, 0.8);
    if (o.red !== false) fillR(ctx, o.hi === i ? c.ok : c.fa, xx, y + s - lh, cw, lh, o.hi === i ? 0.75 : (o.hi !== undefined ? 0.35 : 0.6));
    if (i) line(ctx, [[xx, y], [xx, y + s]], c.sig, 1.2);
    cols.push({ x: xx, w: cw, lh });
    xx += cw;
  });
  strokeR(ctx, c.muted, x, y, s, s, 1.3);
  return cols;
}
const F3 = fig("cv3", w => (w >= 680 ? H(w, 0.42, 300, 360) : H(w, 1.45, 620, 700)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 320), p0 = P[0], p1 = P[1], j = joint3(), PL = sum(j);
  txt(ctx, tr("tree: 날씨 → packet loss", "tree: weather → packet loss"), p0.x + 4, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  treeFwd(ctx, c, { x: p0.x, y: p0.y + 26, w: p0.w, h: p0.h - 56 }, W3);
  txt(ctx, tr(`L로 끝나는 leaf의 합 = P(L) = ${fx(PL, 4)}`, `sum of the leaves ending in L = P(L) = ${fx(PL, 4)}`), p0.x + 4, p0.y + p0.h - 10, { color: c.fa, size: 12, w: "700" });
  txt(ctx, tr("넓이: 폭 = P(날씨), 빨간 높이 = P(L | 날씨)", "area: width = P(weather), red height = P(L | weather)"), p1.x + 4, p1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const s = Math.min(p1.w - 24, p1.h - 80), x = p1.x + (p1.w - s) / 2, y = p1.y + 30, cols = mosaic3(ctx, c, x, y, s, W3);
  cols.forEach((cl, i) => { if (cl.w >= 40) { txt(ctx, wn(i), cl.x + cl.w / 2, y + 16, { color: c.ink, size: 11.5, align: "center", w: "600" }); txt(ctx, fx(W3.pri[i], 2), cl.x + cl.w / 2, y + 30, { color: c.sig, size: 10.5, align: "center", mono: true }); } });
  txt(ctx, tr(`빨간 넓이 = ${j.map(v => fx(v, 4)).join(" + ")} = ${fx(PL, 4)}`, `red area = ${j.map(v => fx(v, 4)).join(" + ")} = ${fx(PL, 4)}`), p1.x + 4, y + s + 22, { color: c.fa, size: 12, w: "700" });
  txt(ctx, tr("줄은 왼쪽부터 맑음 · 비 · 폭우", "columns from the left: clear · rain · heavy rain"), p1.x + 4, y + s + 40, { color: c.muted, size: 10.5 });
});
function upd3() {
  const j = joint3();
  setTex("r3", `P(L) = ${W3.pri.map((p, i) => `${fx(p, 2)} \\cdot ${fx(W3.loss[i], 2)}`).join(" + ")} = ${j.map(v => fx(v, 4)).join(" + ")} = ${fx(sum(j), 4)}`);
  F3.repaint();
}
let OBS4 = "L";
const F4 = fig("cv4", w => (w >= 680 ? H(w, 0.5, 380, 430) : H(w, 1.6, 700, 780)), (ctx, w, h, c) => {
  const barH = 78, P = panels(w, h - barH, 2, 22, 320), p0 = P[0], p1 = P[1], j = joint3(), PL = sum(j), isL = OBS4 === "L";
  const pObs = isL ? PL : 1 - PL, lv = isL ? j : W3.pri.map((p, i) => p - j[i]);
  txt(ctx, tr("앞으로: 날씨 → 결과", "forward: weather → outcome"), p0.x + 4, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  treeFwd(ctx, c, { x: p0.x, y: p0.y + 26, w: p0.w, h: p0.h - 34 }, W3, { dimL: !isL, dimN: isL });
  // 뒤집은 tree / the reversed tree
  txt(ctx, tr("뒤집은 tree: 결과 → 날씨", "reversed: outcome → weather"), p1.x + 4, p1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const b = { x: p1.x, y: p1.y + 26, w: p1.w, h: p1.h - 34 }, x0 = b.x + 8, x1 = b.x + b.w * 0.34, x2 = b.x + b.w * 0.66, yr = b.y + b.h / 2;
  [["L", PL, j, c.fa], ["Lᶜ", 1 - PL, W3.pri.map((p, i) => p - j[i]), c.muted]].forEach(([nm, pr, leaves, colr], k) => {
    const on = (k === 0) === isL, yk = b.y + b.h * (k === 0 ? 0.25 : 0.75);
    alpha(ctx, on ? 1 : 0.28, () => {
      line(ctx, [[x0, yr], [x1, yk]], colr, 1.2 + 5 * pr);
      branchLab(ctx, fx(pr, 4), x0, yr, x1, yk, 0.5, 0, { color: colr, size: 11, mono: true, w: "700" });
      leaves.forEach((v, i) => {
        const yi = yk + (i - 1) * b.h * 0.135, q = pr > 0 ? v / pr : 0;
        line(ctx, [[x1, yk], [x2, yi]], c.sig, 1.2 + 4 * q);
        branchLab(ctx, pr > 0 ? fx(q, 4) : "—", x1, yk, x2, yi, 0.6, i === 2 ? 1 : -1, { color: c.sig, size: 10.5, mono: true });
        dot(ctx, x2, yi, 3.5, c.sig);
        txt(ctx, `${wn(i)} ${fx(v, 4)}`, x2 + 7, yi + 4, { color: k === 0 ? c.fa : c.muted, size: 11.5, mono: false, w: k === 0 ? "700" : "400" });
      });
      dot(ctx, x1, yk, 4.5, colr);
      txt(ctx, nm, x1 - 4, k === 0 ? yk - 9 : yk + 19, { color: colr, size: 12, align: "right", w: "700" });
    });
  });
  dot(ctx, x0, yr, 5, c.ink);
  // posterior 막대 / the posterior bar
  const bx = 12, bw = w - 24, by = h - barH + 30;
  txt(ctx, tr(`posterior: ${isL ? "L" : "Lᶜ"}인 넓이만 모아 길이 1로 늘림`, `posterior: only the area of ${isL ? "L" : "Lᶜ"}, stretched to length 1`), bx, by - 9, { color: c.ink, size: 12, w: "600" });
  if (pObs <= 1e-12) { txt(ctx, tr("이 관측의 확률이 0이라 조건으로 쓸 수 없습니다", "this observation has probability 0 and cannot be a condition"), bx, by + 14, { color: c.muted, size: 11.5 }); return; }
  let x = bx;
  lv.forEach((v, i) => { const ww = v / pObs * bw; fillR(ctx, c.sig, x, by, ww, 20, [0.25, 0.45, 0.72][i]); if (ww > 46) txt(ctx, wn(i), x + ww / 2, by + 14, { color: i === 2 ? c.bg : c.ink, size: 11, align: "center", w: "600" }); x += ww; });
  strokeR(ctx, c.sig, bx, by, bw, 20, 1.2);
  txt(ctx, lv.map((v, i) => `${wn(i)} ${fx(v / pObs, 4)}`).join(" · "), bx, by + 38, { color: c.sig, size: 11.5, mono: false, w: "600" });
});
function upd4() {
  const j = joint3(), PL = sum(j), isL = OBS4 === "L", pObs = isL ? PL : 1 - PL, lv = isL ? j : W3.pri.map((p, i) => p - j[i]), cond = isL ? "L" : "L^c";
  if (pObs <= 1e-12) readMix("r4", [tr(`P(${isL ? "L" : "Lᶜ"}) = 0이라 조건으로 쓸 수 없습니다.`, `P(${isL ? "L" : "Lᶜ"}) = 0, so it cannot be a condition.`)]);
  else readMix("r4", lv.flatMap((v, i) => [{ tex: `P(A_${i + 1} \\mid ${cond}) = ${fx(v, 4)}/${fx(pObs, 4)} = ${fx(v / pObs, 4)}` }, i < 2 ? "   " : ""]).concat([{ br: true }, tr("A₁ = 맑음, A₂ = 비, A₃ = 폭우", "A₁ = clear, A₂ = rain, A₃ = heavy rain")]));
  F4.repaint();
}
function upd34() { upd3(); upd4(); }
bindSeg("i3r", v => { W3.pri = REG3[v].slice(); upd34(); });
bindRange("i3a", "o3a", v => fx(v, 2), v => { W3.loss[0] = v; upd34(); });
bindRange("i3b", "o3b", v => fx(v, 2), v => { W3.loss[1] = v; upd34(); });
bindRange("i3c", "o3c", v => fx(v, 2), v => { W3.loss[2] = v; upd34(); });
bindSeg("i4o", v => { OBS4 = v; upd4(); });
upd34();
// 유도 띠 (고정 값) / derivation strips (fixed values)
function colLabels(ctx, c, cols, labels, y, o) {   // 겹치면 오른쪽으로 민다 / push right when they would overlap
  let right = -1e9;
  labels.forEach((t, i) => { const tw = txtW(ctx, t, o), cx = Math.max(cols[i].x + cols[i].w / 2, right + 4 + tw / 2); txt(ctx, t, cx, y, { ...o, align: "center" }); right = cx + tw / 2; });
}
function stripMosaic(w, h) { const s = Math.min(w - 30, h - 56), x = Math.max(46, (w - s) / 2); return { s, x, y: 30 }; }
fig("d3a", HS, (ctx, w, h, c) => {
  const g = stripMosaic(w, h), cols = mosaic3(ctx, c, g.x, g.y, g.s, DEF3, { red: false });
  colLabels(ctx, c, cols, ["A₁", "A₂", "A₃"], g.y - 6, { color: c.sig, size: 11.5, w: "700" });
  colLabels(ctx, c, cols, ["0.7", "0.2", "0.1"], g.y + g.s + 14, { color: c.sig, size: 10.5, mono: true });
});
fig("d3b", HS, (ctx, w, h, c) => {
  const g = stripMosaic(w, h), cols = mosaic3(ctx, c, g.x, g.y, g.s, DEF3);
  colLabels(ctx, c, cols, ["A₁", "A₂", "A₃"], g.y - 6, { color: c.sig, size: 11.5, w: "700" });
  txt(ctx, tr("빨강 = L ∩ A_i", "red = L ∩ A_i"), g.x + g.s / 2, g.y + g.s + 15, { color: c.fa, size: 11.5, align: "center", w: "600" });
});
fig("d3c", HS, (ctx, w, h, c) => {
  const g = stripMosaic(w, h), cols = mosaic3(ctx, c, g.x, g.y, g.s, DEF3);
  colLabels(ctx, c, cols, ["0.7", "0.2", "0.1"], g.y - 6, { color: c.sig, size: 10.5, mono: true });
  txt(ctx, "0.014 + 0.02 + 0.05 = 0.084", g.x + g.s / 2, g.y + g.s + 15, { color: c.fa, size: 11.5, align: "center", w: "700", mono: true });
});
fig("d4a", HS, (ctx, w, h, c) => {
  const g = stripMosaic(w, h), cols = mosaic3(ctx, c, g.x, g.y, g.s, DEF3, { hi: 2 }), c3 = cols[2];
  line(ctx, [[c3.x + 1, g.y - 4], [c3.x + c3.w - 1, g.y - 4]], c.sig, 2.2);
  txt(ctx, "P(A₃) = 0.1", g.x + g.s, g.y - 9, { color: c.sig, size: 11, align: "right", w: "700" });
  txt(ctx, tr("초록 = A₃ ∩ L: 0.1 × 0.5 = 0.05", "green = A₃ ∩ L: 0.1 × 0.5 = 0.05"), g.x + g.s / 2, g.y + g.s + 15, { color: c.ok, size: 11, align: "center", w: "700" });
});
fig("d4b", HS, (ctx, w, h, c) => {
  const j = joint3(DEF3), PL = sum(j), bx = 20, bw = w - 40, by = Math.round(h * 0.44);
  txt(ctx, "P(L) = 0.084", bx, by - 12, { color: c.fa, size: 12, w: "700" });
  let x = bx;
  j.forEach((v, i) => { const ww = v / PL * bw; fillR(ctx, i === 2 ? c.ok : c.fa, x, by, ww, 26, i === 2 ? 0.75 : (i ? 0.45 : 0.6)); strokeR(ctx, c.bg, x, by, ww, 26, 1.5); txt(ctx, `A${"₁₂₃"[i]}`, x + ww / 2, by + 17, { color: i === 2 ? c.bg : c.ink, size: 11.5, align: "center", w: "700" }); x += ww; });
  txt(ctx, "0.05 / 0.084 = 0.5952", w - 20, by + 50, { color: c.ok, size: 12, align: "right", w: "700", mono: true });
});
fig("d4c", HS, (ctx, w, h, c) => {
  const x0 = 22, x1 = w * 0.34, x2 = w * 0.6, yr = h * 0.56, yl = h * 0.4, yn = h * 0.88, post = joint3(DEF3).map(v => v / 0.084);
  alpha(ctx, 0.3, () => { line(ctx, [[x0, yr], [x1, yn]], c.muted, 1.5); txt(ctx, "Lᶜ 0.916", x1 + 6, yn + 4, { color: c.muted, size: 11, mono: true }); });
  line(ctx, [[x0, yr], [x1, yl]], c.fa, 2); dot(ctx, x1, yl, 4.5, c.fa); txt(ctx, "L 0.084", x1 - 4, yl - 10, { color: c.fa, size: 11, align: "right", w: "700", mono: true });
  post.forEach((q, i) => {
    const yi = yl + (i - 1) * 30;
    line(ctx, [[x1, yl], [x2, yi]], i === 2 ? c.ok : c.sig, i === 2 ? 2.6 : 1.4); dot(ctx, x2, yi, 3.5, i === 2 ? c.ok : c.sig);
    txt(ctx, `A${"₁₂₃"[i]} ${fx(q, 4)}`, x2 + 6, yi + 4, { color: i === 2 ? c.ok : c.sig, size: 11.5, w: "700", mono: true });
  });
  dot(ctx, x0, yr, 5, c.ink);
});

/* ---------- §5 binary symmetric channel (움직임) / binary symmetric channel (animated) ---------- */
const S5 = { pi: 0.2, eps: 0.1, R: rng(5), n: [[0, 0], [0, 0]], tot: 0, fly: [], t: 0 };
function bit5(show) {
  const s = S5.R.u() < S5.pi ? 1 : 0, r = S5.R.u() < S5.eps ? 1 - s : s;
  S5.n[s][r]++; S5.tot++; if (show && S5.fly.length < 40) S5.fly.push({ s, r, t: 0 });
}
function reset5() { S5.R.reseed(5); S5.n = [[0, 0], [0, 0]]; S5.tot = 0; S5.fly = []; S5.t = 0; }
const F5 = fig("cv5", w => (w >= 700 ? H(w, 0.38, 310, 330) : H(w, 1.36, 600, 640)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 340), p0 = P[0], p1 = P[1], { pi, eps } = S5;
  const J = [[(1 - pi) * (1 - eps), (1 - pi) * eps], [pi * eps, pi * (1 - eps)]], pR1 = J[0][1] + J[1][1];
  // 왼쪽: channel 그림 / left: the channel diagram
  txt(ctx, tr("channel: 선 굵기 = 그 길의 확률", "channel: line width = probability of the path"), p0.x + 4, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const xL = p0.x + 70, xR = p0.x + p0.w - 70, yy = [p0.y + p0.h * 0.34, p0.y + p0.h * 0.8];
  txt(ctx, tr("보낸 bit S", "sent bit S"), xL, p0.y + 40, { color: c.muted, size: 11.5, align: "center" });
  txt(ctx, tr("받은 bit R", "received bit R"), xR, p0.y + 40, { color: c.muted, size: 11.5, align: "center" });
  for (let s = 0; s < 2; s++) for (let r = 0; r < 2; r++) alpha(ctx, 0.55, () => line(ctx, [[xL, yy[s]], [xR, yy[r]]], s !== r ? c.fa : c.sig, 1.2 + 18 * J[s][r]));
  txt(ctx, `1 − ε = ${fx(1 - eps, 2)}`, (xL + xR) / 2, yy[0] - 12, { color: c.sig, size: 11, align: "center", mono: true });
  txt(ctx, `1 − ε = ${fx(1 - eps, 2)}`, (xL + xR) / 2, yy[1] + 22, { color: c.sig, size: 11, align: "center", mono: true });
  const ex = xL + (xR - xL) * 0.24;
  txt(ctx, `ε = ${fx(eps, 2)}`, ex + 8, yy[0] + (yy[1] - yy[0]) * 0.24 - 2, { color: c.fa, size: 11, mono: true });
  txt(ctx, `ε = ${fx(eps, 2)}`, ex + 8, yy[1] - (yy[1] - yy[0]) * 0.24 + 12, { color: c.fa, size: 11, mono: true });
  S5.fly.forEach(f => dot(ctx, xL + (xR - xL) * f.t, yy[f.s] + (yy[f.r] - yy[f.s]) * f.t, 5, f.s !== f.r ? c.fa : c.miss));
  for (let k = 0; k < 2; k++) {
    dot(ctx, xL, yy[k], 13, c.bg, c.ink); txt(ctx, String(k), xL, yy[k] + 5, { color: c.ink, size: 13, align: "center", w: "700", mono: true });
    dot(ctx, xR, yy[k], 13, c.bg, c.ink); txt(ctx, String(k), xR, yy[k] + 5, { color: c.ink, size: 13, align: "center", w: "700", mono: true });
  }
  txt(ctx, `1 − π = ${fx(1 - pi, 2)}`, xL, yy[0] - 20, { color: c.sig, size: 11, align: "center", mono: true });
  txt(ctx, `π = ${fx(pi, 2)}`, xL, yy[1] + 30, { color: c.sig, size: 11, align: "center", mono: true });
  txt(ctx, `P = ${fx(1 - pR1, 4)}`, xR, yy[0] - 20, { color: c.sig, size: 11, align: "center", mono: true });
  txt(ctx, `P = ${fx(pR1, 4)}`, xR, yy[1] + 30, { color: c.sig, size: 11, align: "center", mono: true });
  // 오른쪽: 2 × 2 개수 표 / right: the 2 × 2 table of counts
  const n = S5.n, tot = S5.tot;
  txt(ctx, tr(`보낸 bit × 받은 bit: ${tot.toLocaleString()}개`, `sent × received: ${tot.toLocaleString()} bits`), p1.x + 4, p1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const cw = Math.min((p1.w - 84) / 2, 120), ch = Math.min((p1.h - 160) / 2, 70), tx = p1.x + 64, ty = p1.y + 52;
  for (let r = 0; r < 2; r++) txt(ctx, `R = ${r}`, tx + (r + 0.5) * cw, ty - 8, { color: c.ink, size: 11.5, align: "center", w: "600" });
  for (let s = 0; s < 2; s++) txt(ctx, `S = ${s}`, tx - 8, ty + (s + 0.5) * ch + 4, { color: c.ink, size: 11.5, align: "right", w: "600" });
  for (let s = 0; s < 2; s++) for (let r = 0; r < 2; r++) {
    const x = tx + r * cw, y = ty + s * ch;
    if (s === 1 && r === 1) fillR(ctx, c.ok, x, y, cw, ch, 0.18);
    strokeR(ctx, c.line, x + 0.5, y + 0.5, cw - 1, ch - 1);
    txt(ctx, n[s][r].toLocaleString(), x + cw / 2, y + ch / 2 + 1, { color: c.miss, size: 15, align: "center", w: "700", mono: true });
    txt(ctx, tr(`계산 ${fx(J[s][r], 4)}`, `theory ${fx(J[s][r], 4)}`), x + cw / 2, y + ch / 2 + 18, { color: c.sig, size: 10.5, align: "center", mono: true });
  }
  strokeR(ctx, c.ok, tx + cw, ty, cw, 2 * ch, 2.5);
  const by = ty + 2 * ch + 40, bx = p1.x + 16, bw = p1.w - 32, post = J[1][1] / pR1, r1 = n[0][1] + n[1][1];
  txt(ctx, "P(S = 1 | R = 1)", bx, by - 10, { color: c.ink, size: 12, w: "600" });
  fillR(ctx, c.sig, bx, by, post * bw, 14, 0.7); strokeR(ctx, c.line, bx, by, bw, 14);
  txt(ctx, `Bayes ${fx(post, 4)}`, bx + Math.min(post * bw + 6, bw - 90), by + 11, { color: post * bw + 96 > bw ? c.bg : c.sig, size: 11, w: "700", mono: true });
  if (r1) { const q = n[1][1] / r1; fillR(ctx, c.miss, bx, by + 20, q * bw, 14, 0.75); txt(ctx, `sim ${fx(q, 4)}`, bx + Math.min(q * bw + 6, bw - 90), by + 31, { color: q * bw + 96 > bw ? c.bg : c.miss, size: 11, w: "700", mono: true }); }
  strokeR(ctx, c.line, bx, by + 20, bw, 14);
  line(ctx, [[bx + bw / 2, by - 4], [bx + bw / 2, by + 38]], c.fa, 1.4, [4, 3]);
  txt(ctx, "0.5", bx + bw / 2 + 4, by + 50, { color: c.fa, size: 10.5, mono: true });
});
function read5() {
  const { pi, eps } = S5, a = pi * (1 - eps), b = (1 - pi) * eps, r1 = S5.n[0][1] + S5.n[1][1];
  let s = `Bayes: P(S=1 | R=1) = ${fx(pi, 2)}·${fx(1 - eps, 2)} / (${fx(pi, 2)}·${fx(1 - eps, 2)} + ${fx(1 - pi, 2)}·${fx(eps, 2)}) = ${fx(a, 4)}/${fx(a + b, 4)} = ${fx(a / (a + b), 4)}`;
  s += S5.tot ? tr(`\nsimulation: bit ${S5.tot.toLocaleString()}개 중 R = 1이 ${r1.toLocaleString()}개, 그중 S = 1이 ${S5.n[1][1].toLocaleString()}개 → ${r1 ? fx(S5.n[1][1] / r1, 4) : "—"}`,
    `\nsimulation: of ${S5.tot.toLocaleString()} bits, ${r1.toLocaleString()} gave R = 1, and ${S5.n[1][1].toLocaleString()} of those had S = 1 → ${r1 ? fx(S5.n[1][1] / r1, 4) : "—"}`)
    : tr("\n'▶ 재생'을 누르면 bit가 channel을 지납니다.", "\nPress '▶ Play' to send bits through the channel.");
  $("r5").textContent = s;
}
bindRange("i5p", "o5p", v => fx(v, 2), v => { S5.pi = v; reset5(); read5(); F5.repaint(); });
bindRange("i5e", "o5e", v => fx(v, 2), v => { S5.eps = v; reset5(); read5(); F5.repaint(); });
anim({ play: "b5p", once: "b5o", reset: "b5r", target: "cv5",
  step: (dt, once) => {
    if (once) { for (let i = 0; i < 100; i++) bit5(false); read5(); return true; }
    S5.fly.forEach(f => { f.t += dt * 1.1; }); S5.fly = S5.fly.filter(f => f.t < 1);
    S5.t += dt; while (S5.t > 0.05) { S5.t -= 0.05; bit5(true); for (let i = 0; i < 5; i++) bit5(false); }
    read5(); return S5.tot < 300000;
  },
  onReset: () => { reset5(); read5(); }, draw: () => F5.repaint() });
read5();

/* ---------- §6 MAP 판정 / MAP decisions ---------- */
const S6 = { pi: 0.1, eps: 0.2, box: null };
const post1 = (p, e) => p * (1 - e) / (p * (1 - e) + (1 - p) * e);
const post0 = (p, e) => p * e / (p * e + (1 - p) * (1 - e));
const F6 = fig("cv6", w => (w >= 700 ? H(w, 0.42, 320, 360) : H(w, 1.4, 620, 680)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 28, 330), { pi, eps } = S6, b0 = P[0], b1 = P[1];
  const A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 30, w: b0.w - 62, h: b0.h - 76 }, [0, 1], [0, 1]);
  S6.box = A;
  fillR(ctx, c.fa, A.X(0), A.b.t, A.X(eps) - A.X(0), A.b.h, 0.12); fillR(ctx, c.fa, A.X(1 - eps), A.b.t, A.X(1) - A.X(1 - eps), A.b.h, 0.12);
  txt(ctx, "posterior P(S = 1 | R)", b0.x + 4, b0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  A.axes({ xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "prior π = P(S = 1)" });
  A.hline(0.5, { color: "fa", dash: [6, 4] });
  A.curve(p => post1(p, eps), 0.0005, 0.9995, { color: "sig", lw: 2.6 });
  A.curve(p => post0(p, eps), 0.0005, 0.9995, { color: "sig", lw: 2, dash: [6, 4] });
  A.vline(pi, { color: "vio", dash: [3, 3] });
  dot(ctx, A.X(pi), A.Y(post1(pi, eps)), 5.5, c.vio); dot(ctx, A.X(pi), A.Y(post0(pi, eps)), 4.5, c.bg, c.vio);
  A.label(0.66, post1(0.66, eps), "R = 1", { color: "sig", dx: -6, dy: -8, align: "right", size: 11.5, w: "700" });
  A.label(0.66, post0(0.66, eps), "R = 0", { color: "sig", dx: 6, dy: 14, size: 11.5, w: "700" });
  if (A.X(eps) - A.X(0) > 26) txt(ctx, tr("1을 받아도 0", "R = 1 → 0"), A.X(0) + 4, A.b.t + 14, { color: c.fa, size: 10.5, w: "700" });
  if (A.X(1) - A.X(1 - eps) > 26) txt(ctx, tr("0을 받아도 1", "R = 0 → 1"), A.X(1) - 4, A.b.t + A.b.h - 6, { color: c.fa, size: 10.5, align: "right", w: "700" });
  txt(ctx, "0.5", A.X(1) - 4, A.Y(0.5) - 5, { color: c.fa, size: 10.5, align: "right", mono: true });
  // 오른쪽: 세 규칙의 오류 확률 / right: error probability of three rules
  const E = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 30, w: b1.w - 58, h: b1.h - 76 }, [0, 1], [0, 0.55]);
  txt(ctx, tr("error probability P_e", "error probability P_e"), b1.x + 4, b1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  E.axes({ xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 0.1, 0.2, 0.3, 0.4, 0.5], xlabel: "prior π" });
  E.curve(() => eps, 0, 1, { color: "muted", lw: 2, dash: [6, 4] });
  E.curve(p => p, 0, 1, { color: "vio", lw: 2, dash: [2, 4] });
  E.curve(p => Math.min(p, eps, 1 - p), 0, 1, { color: "sig", lw: 3 });
  E.vline(pi, { color: "vio", dash: [3, 3] });
  dot(ctx, E.X(pi), E.Y(Math.min(pi, eps, 1 - pi)), 5.5, c.sig);
  E.legend([["sig", "MAP"], ["muted", tr("받은 bit 그대로 (ε)", "received bit (ε)")], ["vio", tr("늘 0 (π)", "always 0 (π)")]], { w: 150 });
});
F6.cv.addEventListener("pointerdown", ev => {
  const A = S6.box; if (!A) return;
  const r = F6.cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  if (x < A.b.l || x > A.b.l + A.b.w || y < A.b.t || y > A.b.t + A.b.h) return;
  S6.pi = clamp(Math.round(A.ix(x) * 100) / 100, 0.01, 0.99); $("i6p").value = S6.pi; $("o6p").textContent = fx(S6.pi, 2); upd6();
});
function upd6() {
  const { pi, eps } = S6, q1 = post1(pi, eps), q0 = post0(pi, eps), d1 = q1 > 0.5 ? 1 : 0, d0 = q0 > 0.5 ? 1 : 0, pe = Math.min(pi, eps, 1 - pi);
  readMix("r6", [`π = ${fx(pi, 2)}, ε = ${fx(eps, 2)}:  `, { tex: `P(S{=}1 \\mid R{=}1) = ${fx(q1, 4)}` }, tr(` → 판정 ${d1};  `, ` → decide ${d1};  `), { tex: `P(S{=}1 \\mid R{=}0) = ${fx(q0, 4)}` }, tr(` → 판정 ${d0}`, ` → decide ${d0}`), { br: true },
    tr(`error probability: MAP ${fx(pe, 4)}, 받은 bit 그대로 ${fx(eps, 4)}, 늘 0 ${fx(pi, 4)}`, `Error probability: MAP ${fx(pe, 4)}, received bit ${fx(eps, 4)}, always 0 ${fx(pi, 4)}`)]);
  F6.repaint();
}
bindRange("i6p", "o6p", v => fx(v, 2), v => { S6.pi = v; upd6(); });
bindRange("i6e", "o6e", v => fx(v, 2), v => { S6.eps = v; upd6(); });
upd6();

/* ---------- §7 검사와 base rate: chip 1000개 icon array (움직임) / tests and base rates: an icon array of 1000 chips (animated) ---------- */
// 종류 / kinds: 0 = true positive, 1 = miss, 2 = false alarm, 3 = 정상이고 조용 / good and quiet
const S7 = { b: 0.02, s: 0.9, f: 0.05, R: rng(7), grid: [], filled: 0, mode: "exp", tot: [0, 0, 0, 0], n: 0, hold: 0, acc: 0 };
const exp7 = () => [1000 * S7.b * S7.s, 1000 * S7.b * (1 - S7.s), 1000 * (1 - S7.b) * S7.f, 1000 * (1 - S7.b) * (1 - S7.f)];
function layout7() {
  const nD = Math.round(1000 * S7.b), tp = Math.round(nD * S7.s), fp = Math.round((1000 - nD) * S7.f), g = [];
  for (let i = 0; i < tp; i++) g.push(0); for (let i = tp; i < nD; i++) g.push(1); for (let i = 0; i < fp; i++) g.push(2); while (g.length < 1000) g.push(3);
  S7.grid = g; S7.filled = 1000; S7.mode = "exp";
}
function chip7() { const d = S7.R.u() < S7.b, a = S7.R.u() < (d ? S7.s : S7.f), k = d ? (a ? 0 : 1) : (a ? 2 : 3); S7.grid[S7.filled++] = k; S7.tot[k]++; S7.n++; }
function batch7() { S7.grid = new Array(1000).fill(-1); S7.filled = 0; S7.mode = "sim"; S7.hold = 0; }
const geo7 = w => { const side = w >= 700, gw = side ? w - 270 : w - 16, cs = clamp(Math.floor(gw / 40), 6, 15); return { side, cs, gx: side ? 8 : Math.round((w - 40 * cs) / 2), gy: 28 }; };
function icon7(ctx, c, k, x, y, q) {
  if (k === 0) fillR(ctx, c.ok, x, y, q, q);
  else if (k === 2) fillR(ctx, c.fa, x, y, q, q);
  else if (k === 1) strokeR(ctx, c.fa, x + 0.8, y + 0.8, q - 1.6, q - 1.6, 1.6);
  else if (k === 3) fillR(ctx, c.line, x, y, q, q, 0.8);
  else strokeR(ctx, c.line, x + 0.5, y + 0.5, q - 1, q - 1, 1);
}
const F7 = fig("cv7", w => { const g = geo7(w); return 34 + 25 * g.cs + (g.side ? 26 : 200); }, (ctx, w, h, c) => {
  const { side, cs, gx, gy } = geo7(w), q = cs - 1.6, cnt = [0, 0, 0, 0];
  txt(ctx, S7.mode === "exp" ? tr("예상 개수: chip 1000개를 종류별로 모아 놓음", "expected counts: 1000 chips grouped by kind") : tr(`simulation: 이번 1000개 중 ${S7.filled}개 검사`, `simulation: ${S7.filled} of this batch of 1000 tested`), gx, 16, { color: c.ink, size: 12.5, w: "600" });
  for (let i = 0; i < 1000; i++) { const k = S7.grid[i] ?? -1; if (k >= 0) cnt[k]++; icon7(ctx, c, k, gx + (i % 40) * cs, gy + Math.floor(i / 40) * cs, q); }
  const sx = side ? gx + 40 * cs + 22 : 12, sy = side ? 30 : gy + 25 * cs + 22, rw = side ? w - sx - 8 : w - 24;
  const names = [tr("true positive (불량, alarm)", "true positive (defective, alarm)"), tr("miss (불량, 조용)", "miss (defective, quiet)"), tr("false alarm (정상, alarm)", "false alarm (good, alarm)"), tr("정상, 조용", "good, quiet")];
  names.forEach((nm, k) => { icon7(ctx, c, k, sx, sy + k * 20, 12); txt(ctx, `${nm}  ${cnt[k]}`, sx + 18, sy + k * 20 + 10, { color: c.ink, size: 11.5 }); });
  const e = exp7(), ppv = e[0] / (e[0] + e[2]), by = sy + 102, bw = Math.min(rw, 300);
  txt(ctx, tr("alarm 중 불량의 비율", "share of defects among alarms"), sx, by - 8, { color: c.ink, size: 12, w: "600" });
  fillR(ctx, c.fa, sx, by, bw, 14, 0.75); fillR(ctx, c.ok, sx, by, ppv * bw, 14, 0.9); strokeR(ctx, c.line, sx, by, bw, 14);
  txt(ctx, tr(`계산 ${fx(ppv, 4)}`, `theory ${fx(ppv, 4)}`), sx, by + 28, { color: c.sig, size: 11.5, w: "700", mono: true });
  const al = S7.tot[0] + S7.tot[2];
  if (S7.n && al) {
    const qq = S7.tot[0] / al;
    fillR(ctx, c.miss, sx, by + 38, qq * bw, 14, 0.8); strokeR(ctx, c.miss, sx, by + 38, bw, 14, 1.2);
    txt(ctx, tr(`simulation ${fx(qq, 4)} (지금까지 alarm ${al.toLocaleString()}개)`, `simulation ${fx(qq, 4)} (${al.toLocaleString()} alarms so far)`), sx, by + 66, { color: c.miss, size: 11.5, w: "700" });
  }
});
function read7() {
  const e = exp7(), ppv = e[0] / (e[0] + e[2]), f1 = v => fx(v, 1);
  let s = tr(`1000개 중 (예상): 불량 ${f1(e[0] + e[1])} → alarm ${f1(e[0])}, 정상 ${f1(e[2] + e[3])} → false alarm ${f1(e[2])}.  P(불량 | alarm) = ${f1(e[0])}/(${f1(e[0])} + ${f1(e[2])}) = ${fx(ppv, 4)}`,
    `Per 1000 (expected): ${f1(e[0] + e[1])} defective → ${f1(e[0])} alarms; ${f1(e[2] + e[3])} good → ${f1(e[2])} false alarms.  P(D | alarm) = ${f1(e[0])}/(${f1(e[0])} + ${f1(e[2])}) = ${fx(ppv, 4)}`);
  if (S7.n) { const al = S7.tot[0] + S7.tot[2]; s += tr(`\nsimulation: chip ${S7.n.toLocaleString()}개, alarm ${al.toLocaleString()}개 중 불량 ${S7.tot[0].toLocaleString()}개 → ${al ? fx(S7.tot[0] / al, 4) : "—"}`, `\nsimulation: ${S7.n.toLocaleString()} chips; ${S7.tot[0].toLocaleString()} defective among ${al.toLocaleString()} alarms → ${al ? fx(S7.tot[0] / al, 4) : "—"}`); }
  $("r7").textContent = s;
}
function reset7() { S7.R.reseed(7); S7.tot = [0, 0, 0, 0]; S7.n = 0; S7.hold = 0; S7.acc = 0; layout7(); }
bindRange("i7b", "o7b", v => fx(v, 3), v => { S7.b = v; reset7(); read7(); F7.repaint(); });
bindRange("i7s", "o7s", v => fx(v, 2), v => { S7.s = v; reset7(); read7(); F7.repaint(); });
bindRange("i7f", "o7f", v => fx(v, 3), v => { S7.f = v; reset7(); read7(); F7.repaint(); });
anim({ play: "b7p", once: "b7o", reset: "b7r", target: "cv7",
  step: (dt, once) => {
    if (once) { batch7(); while (S7.filled < 1000) chip7(); read7(); return true; }
    if (S7.mode !== "sim") batch7();
    if (S7.filled >= 1000) { S7.hold += dt; if (S7.hold > 1.2) batch7(); }
    else { S7.acc += dt * 500; const m = Math.min(1000 - S7.filled, Math.floor(S7.acc)); S7.acc -= m; for (let i = 0; i < m; i++) chip7(); }
    read7(); return S7.n < 3000000;
  },
  onReset: () => { reset7(); read7(); }, draw: () => F7.repaint() });
layout7(); read7();

/* ---------- §8 함정: 거꾸로 읽기와 Simpson / pitfalls: the inverse and Simpson ---------- */
const S8 = { view: "inv", w: 0.2 };
function iconRow(ctx, c, x, y, w, kinds, cs) {   // 반환 = 쓴 높이 / returns the height used
  const per = Math.max(1, Math.floor(w / (cs + 3)));
  kinds.forEach((k, i) => icon7(ctx, c, k, x + (i % per) * (cs + 3), y + Math.floor(i / per) * (cs + 3), cs));
  return Math.ceil(kinds.length / per) * (cs + 3);
}
const inv8H = w => { const cs = w >= 600 ? 17 : 12, per = Math.max(1, Math.floor((w - 28) / (cs + 3))); return 18 + 10 + Math.ceil(20 / per) * (cs + 3) + 14 + 32 + 10 + Math.ceil(67 / per) * (cs + 3) + 14 + 26 + 30; };
const F8 = fig("cv8", w => (S8.view === "inv" ? inv8H(w) : H(w, 0.42, 310, 350)), (ctx, w, h, c) => {
  if (S8.view === "inv") {
    const cs = w >= 600 ? 17 : 12, x = 14, iw = w - 28; let y = 18;
    txt(ctx, tr("불량 chip 20개 (조건 = 불량): 그중 alarm 18개", "20 defective chips (condition = defective): 18 of them alarmed"), x, y, { color: c.ink, size: 12.5, w: "600" });
    y += 10; y += iconRow(ctx, c, x, y, iw, [...Array(18).fill(0), 1, 1], cs) + 14;
    txt(ctx, "P(alarm | D) = 18/20 = 0.9", x, y, { color: c.sig, size: 12.5, w: "700", mono: true });
    y += 32;
    txt(ctx, tr("alarm 67개 (조건 = alarm): 그중 불량 18개", "67 alarms (condition = alarm): 18 of them defective"), x, y, { color: c.ink, size: 12.5, w: "600" });
    y += 10; y += iconRow(ctx, c, x, y, iw, [...Array(18).fill(0), ...Array(49).fill(2)], cs) + 14;
    txt(ctx, "P(D | alarm) = 18/67 = 0.2687", x, y, { color: c.sig, size: 12.5, w: "700", mono: true });
    y += 26;
    txt(ctx, tr("초록 18개는 같은 chip입니다:", "The 18 green chips are the same chips:"), x, y, { color: c.ok, size: 11.5, w: "600" });
    txt(ctx, tr("분자는 같고 분모 (조건)만 다릅니다.", "same numerator, different denominator (condition)."), x, y + 17, { color: c.ok, size: 11.5, w: "600" });
    return;
  }
  const rX = [0.95, 0.6], rY = [0.9, 0.55], wx = S8.w, wy = 0.8, ox = rX[0] * wx + rX[1] * (1 - wx), oy = rY[0] * wy + rY[1] * (1 - wy);
  const Pl = new Plot(ctx, c, { l: 52, t: 34, w: w - 70, h: h - 100 }, [0, 3], [0, 1]);
  txt(ctx, tr("decoder 성공률: channel마다와 전체", "decoder success rate: per channel and overall"), 12, 16, { color: c.ink, size: 12.5, w: "600" });
  Pl.axes({ xt: [[0.5, tr("좋은 channel", "good channel")], [1.5, tr("나쁜 channel", "bad channel")], [2.5, tr("전체", "overall")]], yt: [0, 0.25, 0.5, 0.75, 1], grid: false });
  [0.25, 0.5, 0.75, 1].forEach(v => line(ctx, [[Pl.X(0), Pl.Y(v)], [Pl.X(3), Pl.Y(v)]], c.line, 1, [2, 4]));
  const bar = (cx, v, colr, lab) => { const x0 = Pl.X(cx - 0.15), x1 = Pl.X(cx + 0.15); fillR(ctx, colr, x0, Pl.Y(v), x1 - x0, Pl.Y(0) - Pl.Y(v), 0.75); txt(ctx, lab, (x0 + x1) / 2, Pl.Y(v) - 5, { color: colr, size: 11.5, align: "center", w: "700", mono: true }); };
  bar(0.33, rX[0], c.sig, "0.95"); bar(0.67, rY[0], c.vio, "0.90"); bar(1.33, rX[1], c.sig, "0.60"); bar(1.67, rY[1], c.vio, "0.55");
  bar(2.33, ox, c.sig, fx(ox, 2)); bar(2.67, oy, c.vio, "0.83");
  // 전체 막대 아래: 시험한 channel의 비율 / under the overall bars: the mix of channels tested
  const mixBar = (cx, wg, colr) => { const x0 = Pl.X(cx - 0.15), x1 = Pl.X(cx + 0.15), yb = Pl.Y(0) + 24; fillR(ctx, colr, x0, yb, (x1 - x0) * wg, 8, 0.35); fillR(ctx, colr, x0 + (x1 - x0) * wg, yb, (x1 - x0) * (1 - wg), 8, 0.85); };
  mixBar(2.33, wx, c.sig); mixBar(2.67, wy, c.vio);
  txt(ctx, tr(`작은 띠 = 좋은 channel (옅게) · 나쁜 channel (진하게)의 비율: X ${Math.round(wx * 100)}%, Y 80%`, `thin strips = share of good (light) and bad (dark) channel tests: X ${Math.round(wx * 100)}%, Y 80%`), 12, h - 12, { color: c.muted, size: 10.5 });
  const lx = Pl.X(1.05), ly = Pl.b.t + 4;
  [[c.sig, "decoder X"], [c.vio, "decoder Y"]].forEach(([colr, s], i) => { fillR(ctx, colr, lx, ly + i * 17, 12, 10, 0.85); txt(ctx, s, lx + 17, ly + i * 17 + 9, { color: c.ink, size: 11.5 }); });
});
function upd8() {
  const el = $("i8w"); el.disabled = S8.view !== "simp";
  if (S8.view === "inv") $("r8").textContent = tr("P(alarm | D) = 18/20 = 0.9,  P(D | alarm) = 18/67 = 0.2687\n분자 (불량이면서 alarm인 18개)는 같고 분모 (조건)가 20과 67로 다릅니다.", "P(alarm | D) = 18/20 = 0.9,  P(D | alarm) = 18/67 = 0.2687\nThe numerator (the 18 defective, alarmed chips) is the same; the denominators (conditions) are 20 and 67.");
  else {
    const ox = 0.95 * S8.w + 0.6 * (1 - S8.w);
    $("r8").textContent = `X: 0.95·${fx(S8.w, 2)} + 0.6·${fx(1 - S8.w, 2)} = ${fx(ox, 4)},   Y: 0.9·0.8 + 0.55·0.2 = 0.83\n` +
      (ox > 0.83 + 1e-9 ? tr("전체로도 X가 낫습니다.", "X is better overall too.") : Math.abs(ox - 0.83) < 1e-9 ? tr("전체로는 비깁니다.", "Overall they tie.") : tr("channel마다는 X가 나은데 전체로는 Y가 나아 보입니다 (Simpson).", "X wins on each channel, yet Y looks better overall (Simpson)."));
  }
  F8.repaint();
}
bindSeg("i8v", v => { S8.view = v; F8.w = 0; upd8(); });
bindRange("i8w", "o8w", v => fx(v, 2), v => { S8.w = v; upd8(); });
upd8();
