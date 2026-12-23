/* 1장 sample space, event, counting: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 1, sample spaces, events and counting: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation = 주황 (c.miss), 지금 구하는 event = 초록 (c.ok), 오류·충돌 = 빨강 (c.fa);
   Venn의 A = 주황, B = 초록, 식으로 고른 영역 = 파랑 / Venn: A orange, B green, the region chosen by the expression blue */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const frac = (a, b) => `${a}/${b} = ${fx(a / b, 4)}`;

/* ---------- §1 sample space의 점 (Pebble World) / §1 points of a sample space ---------- */
const EXP1 = {
  bits: {
    omega: ["000", "001", "010", "011", "100", "101", "110", "111"], cols: 4,
    events: [
      ["e0", "오류 없음", "no errors", w => !w.includes("1")],
      ["e1", "오류 정확히 1개", "exactly 1 error", w => w.split("1").length - 1 === 1],
      ["e2", "오류 정확히 2개", "exactly 2 errors", w => w.split("1").length - 1 === 2],
      ["e2p", "오류 2개 이상", "2 or more errors", w => w.split("1").length - 1 >= 2],
      ["f1", "첫 bit 오류", "first bit wrong", w => w[0] === "1"]
    ], note: ["1 = 그 자리 bit가 틀림 (오류 pattern)", "1 = that bit is wrong (error pattern)"]
  },
  dice: {
    omega: Array.from({ length: 36 }, (_, i) => [Math.floor(i / 6) + 1, (i % 6) + 1]), cols: 6,
    events: [
      ["s7", "합 = 7", "sum = 7", w => w[0] + w[1] === 7],
      ["dbl", "같은 눈", "doubles", w => w[0] === w[1]],
      ["six", "적어도 하나 6", "at least one 6", w => w.includes(6)],
      ["gt", "첫째 > 둘째", "first > second", w => w[0] > w[1]]
    ], note: ["칸 = (첫째, 둘째) ordered pair", "cell = ordered pair (first, second)"]
  },
  coins: {
    omega: Array.from({ length: 16 }, (_, i) => [3, 2, 1, 0].map(b => ((i >> b) & 1) ? "T" : "H").join("")), cols: 4,
    events: [
      ["h2", "앞면 정확히 2번", "exactly 2 heads", w => w.split("H").length - 1 === 2],
      ["h1", "앞면 적어도 1번", "at least 1 head", w => w.includes("H")],
      ["same", "첫 두 번이 같음", "first two equal", w => w[0] === w[1]]
    ], note: ["H = 앞면, T = 뒷면", "H = heads, T = tails"]
  }
};
const S1 = { exp: "bits", sel: new Set(), ev: null, cells: [] };
const lab1 = w => Array.isArray(w) ? `(${w[0]},${w[1]})` : w;
function setEvent1(key) {
  const E = EXP1[S1.exp], ev = E.events.find(e => e[0] === key);
  S1.ev = key; S1.sel = new Set(E.omega.map((w, i) => ev && ev[3](w) ? i : -1).filter(i => i >= 0));
}
function buildEvents1() {
  const g = $("i1v"), E = EXP1[S1.exp];
  g.querySelectorAll("button").forEach(b => b.remove());
  E.events.forEach((e, i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.v = e[0]; b.textContent = tr(e[1], e[2]); b.setAttribute("aria-pressed", i === 0 ? "true" : "false"); g.appendChild(b); });
  setEvent1(E.events[0][0]);
}
const F1 = fig("cv1", w => S1.exp === "dice" ? H(w, 0.62, 300, 460) : H(w, 0.3, 220, 300), (ctx, w, h, c) => {
  const E = EXP1[S1.exp], n = E.omega.length, cols = E.cols, rows = Math.ceil(n / cols);
  const top = 30, left = S1.exp === "dice" ? 70 : 20, availW = w - left - 20, availH = h - top - 40;
  const cell = Math.min(availW / cols, availH / rows), gx = left + (availW - cell * cols) / 2, gy = top + (availH - cell * rows) / 2;
  txt(ctx, tr("Ω: 점 하나 = outcome 하나 (누르면 넣고 뺌)", "Ω: one point = one outcome (click to add or remove)"), 20, 18, { color: c.ink, size: 12.5, w: "600" });
  S1.cells = [];
  E.omega.forEach((wd, i) => {
    const r = Math.floor(i / cols), q = i % cols, cx = gx + q * cell + cell / 2, cy = gy + r * cell + cell / 2, rad = Math.min(cell * 0.4, 26);
    const on = S1.sel.has(i);
    dot(ctx, cx, cy, rad, on ? c.okwash : c.bg, on ? c.ok : c.line);
    if (on) { ctx.save(); ctx.strokeStyle = c.ok; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
    if (S1.exp === "bits") {
      const s = wd, cw = Math.min(11, rad * 0.55);
      [...s].forEach((ch, j) => txt(ctx, ch, cx + (j - 1) * cw, cy + 4.5, { color: ch === "1" ? c.fa : c.ink, size: Math.min(15, rad * 0.62), align: "center", mono: true, w: "700" }));
    } else txt(ctx, lab1(wd), cx, cy + 4, { color: c.ink, size: Math.min(S1.exp === "dice" ? 11.5 : 12.5, rad * 0.5), align: "center", mono: true });
    S1.cells.push([cx, cy, rad]);
  });
  if (S1.exp === "dice") {
    for (let q = 0; q < 6; q++) txt(ctx, String(q + 1), gx + q * cell + cell / 2, gy - 6, { color: c.muted, size: 11, align: "center", mono: true });
    for (let r = 0; r < 6; r++) txt(ctx, String(r + 1), gx - 10, gy + r * cell + cell / 2 + 4, { color: c.muted, size: 11, align: "right", mono: true });
    txt(ctx, tr("첫째 ↓  둘째 →", "first ↓  second →"), gx - 10, gy - 6, { color: c.muted, size: 10.5, align: "right" });
  }
  txt(ctx, tr(E.note[0], E.note[1]), 20, h - 12, { color: c.muted, size: 11.5 });
});
F1.cv.addEventListener("pointerdown", ev => {
  const r = F1.cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  const i = S1.cells.findIndex(([cx, cy, rad]) => Math.hypot(x - cx, y - cy) <= rad);
  if (i < 0) return;
  S1.sel.has(i) ? S1.sel.delete(i) : S1.sel.add(i); S1.ev = null;
  $("i1v").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false"));
  upd1();
});
function upd1() {
  const E = EXP1[S1.exp], k = S1.sel.size, n = E.omega.length;
  const items = [...S1.sel].sort((a, b) => a - b).map(i => lab1(E.omega[i]));
  $("r1").textContent = `|A| = ${k}, |Ω| = ${n}, ${tr("같은 가능성이면", "if equally likely")} P(A) = ${frac(k, n)}` + (k && k <= 12 ? `\nA = {${items.join(", ")}}` : "");
  F1.repaint();
}
bindSeg("i1e", v => { S1.exp = v; buildEvents1(); F1.w = 0; upd1(); });
bindSeg("i1v", v => { setEvent1(v); upd1(); });
buildEvents1(); upd1();

/* ---------- Venn diagram 도구 / Venn helpers ---------- */
function vennGeom(b) {   // b = {x, y, w, h}: Ω 사각형 안의 두 원 / two circles inside the Ω rectangle
  const R = Math.min(b.w * 0.27, b.h * 0.36), cy = b.y + b.h * 0.52;
  return { O: b, R, A: [b.x + b.w * 0.39, cy], B: [b.x + b.w * 0.61, cy] };
}
const circ = (ctx, p, R) => { ctx.beginPath(); ctx.arc(p[0], p[1], R, 0, 2 * Math.PI); };
// atoms: "AB" (둘 다), "Ab" (A만), "aB" (B만), "ab" (둘 다 아님) 중 칠할 것 / which atoms to fill
function vennFill(ctx, g, atoms, color, a = 0.42) {
  const cv = document.createElement("canvas"), dpr = window.devicePixelRatio || 1, W = ctx.canvas.width, Hh = ctx.canvas.height;
  cv.width = W; cv.height = Hh; const o = cv.getContext("2d"); o.setTransform(dpr, 0, 0, dpr, 0, 0); o.fillStyle = color;
  const big = () => { o.beginPath(); o.rect(g.O.x, g.O.y, g.O.w, g.O.h); };
  // "ab"를 먼저: 원 안을 지우므로 다른 조각보다 앞에 / "ab" first: it erases inside the circles, so it must come before the other atoms
  if (atoms.includes("ab")) { o.save(); big(); o.fill(); o.globalCompositeOperation = "destination-out"; circ(o, g.A, g.R); o.fill(); circ(o, g.B, g.R); o.fill(); o.restore(); }
  if (atoms.includes("AB")) { o.save(); circ(o, g.A, g.R); o.clip(); circ(o, g.B, g.R); o.fill(); o.restore(); }
  if (atoms.includes("Ab")) { o.save(); circ(o, g.A, g.R); o.clip(); big(); o.moveTo(g.B[0] + g.R, g.B[1]); o.arc(g.B[0], g.B[1], g.R, 0, 2 * Math.PI); o.fill("evenodd"); o.restore(); }
  if (atoms.includes("aB")) { o.save(); circ(o, g.B, g.R); o.clip(); big(); o.moveTo(g.A[0] + g.R, g.A[1]); o.arc(g.A[0], g.A[1], g.R, 0, 2 * Math.PI); o.fill("evenodd"); o.restore(); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(cv, 0, 0); ctx.restore();
}
function vennOutline(ctx, g, c, o = {}) {
  ctx.save(); ctx.strokeStyle = c.muted; ctx.lineWidth = 1.2; ctx.strokeRect(g.O.x, g.O.y, g.O.w, g.O.h); ctx.restore();
  ctx.save(); ctx.lineWidth = 2.2; ctx.strokeStyle = c.miss; circ(ctx, g.A, g.R); ctx.stroke(); ctx.strokeStyle = c.ok; circ(ctx, g.B, g.R); ctx.stroke(); ctx.restore();
  if (o.labels !== false) {
    txt(ctx, "A", g.A[0] - g.R * 0.75, g.A[1] - g.R * 0.78, { color: c.miss, size: 14, w: "700", align: "center" });
    txt(ctx, "B", g.B[0] + g.R * 0.75, g.B[1] - g.R * 0.78, { color: c.ok, size: 14, w: "700", align: "center" });
    txt(ctx, "Ω", g.O.x + g.O.w - 8, g.O.y + 16, { color: c.muted, size: 12.5, w: "700", align: "right" });
  }
}

/* ---------- §2 event 연산: Venn + 주사위 36칸 / §2 event operations: Venn + 36 dice cells ---------- */
const EXPR2 = {
  or: { atoms: ["AB", "Ab", "aB"], tex: "A \\cup B", f: (a, b) => a || b },
  and: { atoms: ["AB"], tex: "A \\cap B", f: (a, b) => a && b },
  nA: { atoms: ["aB", "ab"], tex: "A^c", f: (a) => !a },
  AnB: { atoms: ["Ab"], tex: "A \\cap B^c", f: (a, b) => a && !b },
  nor: { atoms: ["ab"], tex: "(A \\cup B)^c", f: (a, b) => !(a || b) },
  nAnB: { atoms: ["ab"], tex: "A^c \\cap B^c", f: (a, b) => !a && !b }
};
const inA2 = d => d[0] % 2 === 0, inB2 = d => d[0] + d[1] >= 9;
let E2 = "or";
const F2 = fig("cv2", w => (w >= 640 ? H(w, 0.42, 280, 360) : H(w, 1.25, 520, 700)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 18, 300), X = EXPR2[E2];
  // Venn
  const p0 = P[0], g = vennGeom({ x: p0.x + 10, y: p0.y + 28, w: p0.w - 20, h: p0.h - 40 });
  txt(ctx, "Venn diagram", p0.x + 10, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  vennFill(ctx, g, X.atoms, c.sig, 0.4); vennOutline(ctx, g, c);
  // 36칸 / 36 cells
  const p1 = P[1], n = 6, cell = Math.min((p1.w - 60) / n, (p1.h - 56) / n), gx = p1.x + 40 + (p1.w - 60 - cell * n) / 2, gy = p1.y + 34;
  txt(ctx, tr("주사위 두 개 (36칸)", "two dice (36 cells)"), p1.x + 10, p1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const d = [i + 1, j + 1], x = gx + j * cell, y = gy + i * cell, a = inA2(d), b = inB2(d);
    if (X.f(a, b)) alpha(ctx, 0.42, () => { ctx.fillStyle = c.sig; ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2); });
    ctx.save(); ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1); ctx.restore();
    if (a) { ctx.save(); ctx.strokeStyle = c.miss; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6); ctx.restore(); }
    if (b) { ctx.save(); ctx.strokeStyle = c.ok; ctx.lineWidth = 2; ctx.strokeRect(x + 6.5, y + 6.5, cell - 13, cell - 13); ctx.restore(); }
    txt(ctx, String(d[0] + d[1]), x + cell / 2, y + cell / 2 + 4, { color: c.muted, size: Math.min(11, cell * 0.32), align: "center", mono: true });
  }
  for (let j = 0; j < 6; j++) txt(ctx, String(j + 1), gx + j * cell + cell / 2, gy - 5, { color: c.muted, size: 10.5, align: "center", mono: true });
  for (let i = 0; i < 6; i++) txt(ctx, String(i + 1), gx - 8, gy + i * cell + cell / 2 + 4, { color: c.muted, size: 10.5, align: "right", mono: true });
  txt(ctx, tr("칸의 숫자 = 합 · 주황 테두리 = A (첫째 짝수) · 초록 = B (합 ≥ 9)", "number in a cell = sum · orange frame = A (first even) · green = B (sum ≥ 9)"), p1.x + 10, gy + 6 * cell + 18, { color: c.muted, size: 10.5 });
});
function upd2() {
  const X = EXPR2[E2]; let k = 0;
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (X.f(inA2([i, j]), inB2([i, j]))) k++;
  setTex("r2", `${X.tex}:\\quad ${k}/36 = ${fx(k / 36, 4)}`);
  F2.repaint();
}
bindSeg("i2s", v => { E2 = v; upd2(); });
upd2();
function vennStrip(id, atoms, extra) {
  fig(id, HS, (ctx, w, h, c) => {
    const g = vennGeom({ x: 8, y: 8, w: w - 16, h: h - 16 });
    if (extra) extra(ctx, g, c);
    vennFill(ctx, g, atoms, c.sig, 0.42); vennOutline(ctx, g, c);
  });
}
vennStrip("d2a", ["AB", "Ab", "aB"]);
vennStrip("d2b", ["ab"]);
vennStrip("d2c", ["ab"], (ctx, g, c) => { vennFill(ctx, g, ["aB", "ab"], c.miss, 0.3); vennFill(ctx, g, ["Ab", "ab"], c.ok, 0.3); });

/* ---------- §3 주사위 합의 상대 빈도 (움직임) / §3 relative frequency of dice sums (animated) ---------- */
const S3 = { R: rng(3), cnt: new Array(13).fill(0), n: 0 };
const exact3 = s => (6 - Math.abs(s - 7)) / 36;
function throw3(m) { for (let i = 0; i < m; i++) { const s = S3.R.int(1, 6) + S3.R.int(1, 6); S3.cnt[s]++; S3.n++; } }
const F3 = fig("cv3", w => H(w, 0.5, 260, 380), (ctx, w, h, c) => {
  const P = new Plot(ctx, c, plotBox(w, h, { l: 52, b: 40 }), [1.4, 12.6], [0, 0.22]);
  P.axes({ xt: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], yt: [0, 0.05, 0.1, 0.15, 0.2], xlabel: tr("두 주사위의 합", "sum of two dice"), ylabel: tr("확률 / relative frequency", "probability / relative frequency") });
  const xs = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  if (S3.n) P.bars(xs, xs.map(s => S3.cnt[s] / S3.n), { color: "miss", w: 0.62, alpha: 0.7 });
  P.hline(1 / 11, { color: "muted", dash: [6, 4] }); P.label(12.5, 1 / 11, "1/11", { color: "muted", dy: -6, align: "right", size: 11 });
  xs.forEach(s => dot(ctx, P.X(s), P.Y(exact3(s)), 5, c.sig));
  P.legend([["sig", tr("정확한 값 (세기)", "exact (counting)")], ["miss", tr(`simulation (${S3.n.toLocaleString()}번)`, `simulation (${S3.n.toLocaleString()} throws)`)]], { w: 190 });
});
function read3() {
  if (!S3.n) { $("r3").textContent = tr("아직 던지지 않았습니다. '▶ 재생'을 누르세요.", "No throws yet. Press '▶ Play'."); return; }
  let dev = 0; for (let s = 2; s <= 12; s++) dev = Math.max(dev, Math.abs(S3.cnt[s] / S3.n - exact3(s)));
  $("r3").textContent = tr(`${S3.n.toLocaleString()}번: 합 7의 relative frequency ${fx(S3.cnt[7] / S3.n, 4)} (정확한 값 1/6 = 0.1667), 합 2는 ${fx(S3.cnt[2] / S3.n, 4)} (1/36 = 0.0278). 정확한 값과 가장 큰 차이 ${fx(dev, 4)}`,
    `${S3.n.toLocaleString()} throws: relative frequency of 7 is ${fx(S3.cnt[7] / S3.n, 4)} (exact 1/6 = 0.1667), of 2 is ${fx(S3.cnt[2] / S3.n, 4)} (1/36 = 0.0278). Largest gap from exact: ${fx(dev, 4)}`);
}
anim({ play: "b3p", once: "b3o", reset: "b3r", target: "cv3",
  step: (dt, once) => { throw3(once ? 100 : 40); read3(); return S3.n < 200000; },
  onReset: () => { S3.R.reseed(3); S3.cnt.fill(0); S3.n = 0; read3(); }, draw: () => F3.repaint() });
read3();

/* ---------- §4 inclusion–exclusion 유도 띠 / derivation strip ---------- */
vennStrip("d4a", [], (ctx, g, c) => { vennFill(ctx, g, ["Ab"], c.miss, 0.42); vennFill(ctx, g, ["AB"], c.sig, 0.5); vennFill(ctx, g, ["aB"], c.ok, 0.42); });
fig("d4b", HS, (ctx, w, h, c) => {
  const half = (w - 16) / 2;
  const gA = vennGeom({ x: 4, y: 8, w: half + 30, h: h - 16 }), gB = vennGeom({ x: half - 18, y: 8, w: half + 30, h: h - 16 });
  // A 쪽: A만(주황) + 둘 다(파랑) / A side: A only (orange) + both (blue)
  vennFill(ctx, gA, ["Ab"], c.miss, 0.42); vennFill(ctx, gA, ["AB"], c.sig, 0.5);
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = c.miss; circ(ctx, gA.A, gA.R); ctx.stroke(); ctx.setLineDash([4, 3]); ctx.strokeStyle = c.muted; circ(ctx, gA.B, gA.R); ctx.stroke(); ctx.restore();
  vennFill(ctx, gB, ["aB"], c.ok, 0.42); vennFill(ctx, gB, ["AB"], c.sig, 0.5);
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = c.ok; circ(ctx, gB.B, gB.R); ctx.stroke(); ctx.setLineDash([4, 3]); ctx.strokeStyle = c.muted; circ(ctx, gB.A, gB.R); ctx.stroke(); ctx.restore();
  txt(ctx, "P(A)", gA.A[0], h - 6, { color: c.miss, size: 12, align: "center", w: "700" }); txt(ctx, "+ P(B)", gB.B[0], h - 6, { color: c.ok, size: 12, align: "center", w: "700" });
});
vennStrip("d4c", [], (ctx, g, c) => {
  vennFill(ctx, g, ["Ab", "aB"], c.wash || c.line, 0.0);
  vennFill(ctx, g, ["Ab"], c.miss, 0.42); vennFill(ctx, g, ["aB"], c.ok, 0.42); vennFill(ctx, g, ["AB"], c.sig, 0.5);
  txt(ctx, "− 1 ×", (g.A[0] + g.B[0]) / 2, g.A[1] + 4, { color: c.fa, size: 13, align: "center", w: "700" });
});

/* ---------- §4 넓이 model / area model ---------- */
const S4 = { a: 0.5, b: 0.4, c: 0.15 };
function fix4(changed) {
  const lo = Math.max(0, S4.a + S4.b - 1), hi = Math.min(S4.a, S4.b);
  S4.c = clamp(S4.c, lo, hi);
  const el = $("i4c"); el.value = S4.c; $("o4c").textContent = fx(S4.c, 2);
}
const F4 = fig("cv4", w => H(w, 0.45, 260, 340), (ctx, w, h, c) => {
  const side = Math.min(h - 50, w * 0.48), x0 = 20, y0 = 30, s = side;
  txt(ctx, tr("Ω = 넓이 1", "Ω = area 1"), x0, 18, { color: c.ink, size: 12.5, w: "600" });
  const a = S4.a, b = S4.b, cc = S4.c, bx0 = a - cc;
  alpha(ctx, 0.4, () => { ctx.fillStyle = c.miss; ctx.fillRect(x0, y0, s * (a - cc), s); });
  alpha(ctx, 0.5, () => { ctx.fillStyle = c.sig; ctx.fillRect(x0 + s * bx0, y0, s * cc, s); });
  alpha(ctx, 0.4, () => { ctx.fillStyle = c.ok; ctx.fillRect(x0 + s * a, y0, s * (b - cc), s); });
  ctx.save(); ctx.strokeStyle = c.muted; ctx.lineWidth = 1.3; ctx.strokeRect(x0, y0, s, s); ctx.restore();
  ctx.save(); ctx.lineWidth = 2.2; ctx.strokeStyle = c.miss; ctx.strokeRect(x0 + 1, y0 + 1, s * a - 2, s - 2); ctx.strokeStyle = c.ok; ctx.strokeRect(x0 + s * bx0 + 3, y0 + 3, s * b - 6, s - 6); ctx.restore();
  if (a > 0.06) txt(ctx, "A", x0 + 8, y0 + 18, { color: c.miss, size: 14, w: "700" });
  if (b > 0.06) txt(ctx, "B", x0 + s * (bx0 + b) - 8, y0 + s - 10, { color: c.ok, size: 14, w: "700", align: "right" });
  // 막대 / bars
  const bx = x0 + s + 40, bw = w - bx - 20, rowH = (s - 10) / 4, X = v => bx + 80 + v * (bw - 90);
  const rows = [[tr("P(A)", "P(A)"), [[a - cc, c.miss], [cc, c.sig]]], ["P(B)", [[cc, c.sig], [b - cc, c.ok]]],
    ["P(A) + P(B)", [[a - cc, c.miss], [cc, c.sig], [cc, c.fa], [b - cc, c.ok]]], ["P(A ∪ B)", [[a - cc, c.miss], [cc, c.sig], [b - cc, c.ok]]]];
  rows.forEach(([lab, segs], i) => {
    const y = y0 + i * rowH + 6; let v = 0;
    txt(ctx, lab, bx, y + rowH * 0.45, { color: c.ink, size: 12 });
    segs.forEach(([len, col2]) => { if (len > 0) alpha(ctx, 0.75, () => { ctx.fillStyle = col2; ctx.fillRect(X(v), y, X(v + len) - X(v), rowH * 0.55); }); v += len; });
    txt(ctx, fx(v, 2), X(v) + 6, y + rowH * 0.45, { color: c.ink, size: 11.5, mono: true });
  });
  line(ctx, [[X(1), y0], [X(1), y0 + s]], c.muted, 1.2, [4, 4]); txt(ctx, "1", X(1), y0 + s + 14, { color: c.muted, size: 11, align: "center", mono: true });
  txt(ctx, tr("빨강 = 두 번 센 겹침", "red = the overlap counted twice"), bx, y0 + s + 14, { color: c.fa, size: 11 });
});
function upd4() {
  const u = S4.a + S4.b - S4.c;
  readMix("r4", [{ tex: `P(A \\cup B) = ${fx(S4.a, 2)} + ${fx(S4.b, 2)} - ${fx(S4.c, 2)} = ${fx(u, 2)}` }, "   ", tr(`(P(A ∩ B)가 될 수 있는 범위: ${fx(Math.max(0, S4.a + S4.b - 1), 2)} – ${fx(Math.min(S4.a, S4.b), 2)})`, `(P(A ∩ B) can range over ${fx(Math.max(0, S4.a + S4.b - 1), 2)} – ${fx(Math.min(S4.a, S4.b), 2)})`)]);
  F4.repaint();
}
bindRange("i4a", "o4a", v => fx(v, 2), v => { S4.a = v; fix4(); upd4(); });
bindRange("i4b", "o4b", v => fx(v, 2), v => { S4.b = v; fix4(); upd4(); });
bindRange("i4c", "o4c", v => fx(v, 2), v => { S4.c = v; fix4(); upd4(); });
fix4(); upd4();

/* ---------- §5 곱의 법칙: 자라는 tree / multiplication rule: a growing tree ---------- */
const SYM = ["a", "b", "c", "d"];
const S5 = { n: 3, k: 3, rep: true, shown: 3, t: 0 };
function tree5() {   // 단계마다 노드 목록 [{path, parent}] / nodes per level
  const L = [[{ path: "", parent: -1 }]];
  for (let d = 1; d <= S5.k; d++) {
    const prev = L[d - 1], cur = [];
    prev.forEach((nd, pi) => SYM.slice(0, S5.n).forEach(s => { if (!S5.rep && nd.path.includes(s)) return; cur.push({ path: nd.path + s, parent: pi }); }));
    L.push(cur);
  }
  return L;
}
const F5 = fig("cv5", w => H(w, 0.6, 280, 520), (ctx, w, h, c) => {
  const L = tree5(), leaves = L[S5.k].length, top = 24, bottom = h - 22, colW = (w - 110) / Math.max(1, S5.k);
  const yOf = (d, i) => { const m = L[d].length; return top + (bottom - top) * (i + 0.5) / m; };
  for (let d = 1; d <= Math.min(S5.k, S5.shown); d++) {
    L[d].forEach((nd, i) => {
      const x0 = 24 + (d - 1) * colW, x1 = 24 + d * colW, y0 = yOf(d - 1, nd.parent), y1 = yOf(d, i);
      line(ctx, [[x0, y0], [x1, y1]], c.line, 1.2);
      const r = leaves > 30 ? 2.5 : 4.5;
      dot(ctx, x1, y1, r, d === S5.k ? c.ok : c.sig);
      if (L[d].length <= 30) txt(ctx, nd.path.slice(-1), x1 - 10, y1 - 4, { color: c.ink, size: 11, align: "right", mono: true });
      if (d === S5.k && leaves <= 30) txt(ctx, nd.path, x1 + 8, y1 + 4, { color: c.ok, size: 11.5, mono: true });
    });
  }
  dot(ctx, 24, yOf(0, 0), 5, c.ink);
  for (let d = 1; d <= S5.k; d++) txt(ctx, tr(`${d}단계`, `stage ${d}`), 24 + d * colW, 14, { color: c.muted, size: 11, align: "center" });
});
function counts5() { const out = []; for (let d = 0; d < S5.k; d++) out.push(S5.rep ? S5.n : S5.n - d); return out; }
function upd5() {
  if (!S5.rep && S5.k > S5.n) { S5.k = S5.n; $("i5k").value = S5.k; $("o5k").textContent = S5.k; }
  const cs = counts5(), prod = cs.reduce((a, b) => a * b, 1);
  $("r5").textContent = tr(`단계마다 branch 수: ${cs.join(" × ")} = ${prod}개의 leaf (outcome). ${S5.rep ? `= n^k = ${S5.n}^${S5.k}` : `= n!/(n−k)! = ${S5.n}!/${S5.n - S5.k}!`}`,
    `Branches per stage: ${cs.join(" × ")} = ${prod} leaves (outcomes). ${S5.rep ? `= n^k = ${S5.n}^${S5.k}` : `= n!/(n−k)! = ${S5.n}!/${S5.n - S5.k}!`}`);
  F5.repaint();
}
bindRange("i5n", "o5n", v => String(v), v => { S5.n = v; S5.shown = S5.k; upd5(); });
bindRange("i5k", "o5k", v => String(v), v => { S5.k = v; S5.shown = S5.k; upd5(); });
bindSeg("i5r", v => { S5.rep = v === "yes"; S5.shown = S5.k; upd5(); });
anim({ play: "b5p", target: "cv5",
  step: dt => { S5.t += dt; if (S5.t > 0.8) { S5.t = 0; if (S5.shown < S5.k) S5.shown++; else return false; } return true; },
  draw: () => F5.repaint() });
// 다 자란 tree에서 재생을 누르면 처음부터 다시 자란다 / pressing play on a full tree regrows it from the root
$("b5p").addEventListener("click", () => { if (S5.shown >= S5.k) { S5.shown = 0; S5.t = 0; } });
upd5();

/* ---------- §6 combination 유도 띠 / derivation strip ---------- */
function cellRow(ctx, x, y, n, errs, cw, c, o = {}) {
  for (let i = 0; i < n; i++) {
    const on = errs.includes(i + 1);
    ctx.save(); ctx.fillStyle = on ? c.fa : c.bg; ctx.globalAlpha = on ? 0.8 : 1; ctx.fillRect(x + i * cw, y, cw - 2, cw - 2); ctx.restore();
    ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(x + i * cw + 0.5, y + 0.5, cw - 3, cw - 3); ctx.restore();
    if (o.nums) txt(ctx, String(i + 1), x + i * cw + cw / 2 - 1, y + cw / 2 + 3, { color: on ? "#fff" : c.muted, size: Math.min(11, cw * 0.5), align: "center", mono: true });
  }
}
fig("d6a", HS, (ctx, w, h, c) => {
  const cw = Math.min(28, (w - 60) / 5), x0 = (w - 5 * cw) / 2; cellRow(ctx, x0, 44, 5, [1, 3, 4], cw, c, { nums: true });
  const picks = [[1, "1st"], [3, "2nd"], [4, "3rd"]];
  picks.forEach(([p, s], i) => { const x = x0 + (p - 1) * cw + cw / 2 - 1; arrow(ctx, x, 44 + cw + 30 + i * 12, x, 44 + cw + 4, c.miss, 1.6, 7); txt(ctx, tr(["첫째", "둘째", "셋째"][i], s), x, 44 + cw + 44 + i * 12, { color: c.miss, size: 10.5, align: "center" }); });
  txt(ctx, "5 · 4 · 3 = 60", w / 2, h - 10, { color: c.miss, size: 12.5, align: "center", w: "700", mono: true });
});
fig("d6b", HS, (ctx, w, h, c) => {
  const orders = [[1, 3, 4], [1, 4, 3], [3, 1, 4], [3, 4, 1], [4, 1, 3], [4, 3, 1]];
  orders.forEach((o, i) => txt(ctx, `(${o.join(", ")})`, w / 2, 22 + i * ((h - 40) / 6), { color: c.ink, size: 12, align: "center", mono: true }));
  txt(ctx, "→ {1, 3, 4} × 3! = 6", w / 2, h - 8, { color: c.ok, size: 12, align: "center", w: "700" });
});
fig("d6c", HS, (ctx, w, h, c) => {
  const pats = []; for (let a = 1; a <= 5; a++) for (let b = a + 1; b <= 5; b++) for (let d = b + 1; d <= 5; d++) pats.push([a, b, d]);
  const cw = Math.min(14, (w - 40) / 11), x0 = (w - (cw * 10 + 18)) / 2, colX = [x0, x0 + cw * 5 + 18];
  pats.forEach((p, i) => cellRow(ctx, colX[Math.floor(i / 5)], 42 + (i % 5) * (cw + 6), 5, p, cw, c));
  txt(ctx, "10", w - 10, h - 10, { color: c.ink, size: 14, align: "right", w: "700", mono: true });
});

/* ---------- §6 n bit의 오류 pattern (움직임) / n-bit error patterns (animated) ---------- */
const S6 = { n: 8, k: 2, idx: 0, list: [], t: 0 };
function combos(n, k) { const out = [], cur = []; (function rec(s) { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = s; i <= n; i++) { cur.push(i); rec(i + 1); cur.pop(); } })(1); return out; }
function list6() { S6.list = Num.choose(S6.n, S6.k) <= 5000 ? combos(S6.n, S6.k) : []; S6.idx = 0; }
const F6 = fig("cv6", w => H(w, 0.55, 300, 400), (ctx, w, h, c) => {
  const n = S6.n, k = S6.k, cw = Math.min(36, (w - 40) / n), x0 = (w - cw * n) / 2;
  const pat = S6.list.length ? S6.list[S6.idx % S6.list.length] : [];
  txt(ctx, tr(`오류 pattern ${S6.list.length ? (S6.idx % S6.list.length) + 1 : 0} / ${Num.choose(n, k)} (빨강 = 틀린 bit)`, `error pattern ${S6.list.length ? (S6.idx % S6.list.length) + 1 : 0} / ${Num.choose(n, k)} (red = wrong bit)`), 20, 18, { color: c.ink, size: 12.5, w: "600" });
  cellRow(ctx, x0, 30, n, pat, cw, c, { nums: true });
  const P = new Plot(ctx, c, { l: 52, t: 30 + cw + 36, w: w - 72, h: h - (30 + cw + 36) - 34 }, [-0.6, n + 0.6], [0, Num.choose(n, Math.floor(n / 2)) * 1.12]);
  const xs = Array.from({ length: n + 1 }, (_, i) => i), ys = xs.map(i => Num.choose(n, i));
  P.axes({ xt: xs.length <= 13 ? xs : niceTicks(0, n, 6), yt: niceTicks(0, ys[Math.floor(n / 2)], 4), xlabel: tr("오류 개수 k", "number of errors k") });
  P.bars(xs, ys, { color: (x) => x === k ? c.ok : c.sig, w: 0.7, alpha: 0.8 });
  P.label(k, ys[k], String(ys[k]), { color: "ok", dy: -6, align: "center", size: 12, w: "700" });
});
function upd6() {
  const n = S6.n, k = S6.k;
  setTex("r6", `\\binom{${n}}{${k}} = \\frac{${n}!}{${k}!\\,${n - k}!} = ${Num.choose(n, k)}, \\qquad \\sum_{j=0}^{${n}} \\binom{${n}}{j} = 2^{${n}} = ${Math.pow(2, n)}`);
  F6.repaint();
}
bindRange("i6n", "o6n", v => String(v), v => { S6.n = v; const el = $("i6k"); el.max = v; if (S6.k > v) { S6.k = v; el.value = v; $("o6k").textContent = v; } list6(); upd6(); });
bindRange("i6k", "o6k", v => String(v), v => { S6.k = Math.min(v, S6.n); list6(); upd6(); });
anim({ play: "b6p", target: "cv6", step: dt => { S6.t += dt; if (S6.t > 0.35) { S6.t = 0; S6.idx++; } return true; }, draw: () => F6.repaint() });
$("i6k").max = S6.n; list6(); upd6();

/* ---------- §7 네 가지 뽑기 / four ways of sampling ---------- */
let M7 = "OR";
const T7 = [];   // 요약 칸의 위치 (누르기용) / summary cell rectangles (for clicks)
const MODES7 = {
  OR: { keep: (i, j) => true, tex: "n^k = 4^2 = 16" },
  ON: { keep: (i, j) => i !== j, tex: "\\frac{n!}{(n-k)!} = \\frac{4!}{2!} = 12" },
  UN: { keep: (i, j) => i < j, tex: "\\binom{n}{k} = \\binom{4}{2} = 6" },
  UR: { keep: (i, j) => i <= j, tex: "\\binom{n+k-1}{k} = \\binom{5}{2} = 10" }
};
const cell7 = w => Math.min(54, (Math.min(w, 520) - 80) / 4);
const F7 = fig("cv7", w => Math.round(40 + 4 * cell7(w) + (M7 === "UR" ? 96 : 18)), (ctx, w, h, c) => {
  const M = MODES7[M7], cell = cell7(w), gx = 60, gy = 40;
  txt(ctx, M7[0] === "O" ? tr("칸 = (첫째, 둘째) ordered pair", "cell = (first, second) ordered pair") : tr("칸 = 순서 없는 묶음 {·, ·}", "cell = unordered pair {·, ·}"), 20, 18, { color: c.ink, size: 12.5, w: "600" });
  for (let i = 0; i < 4; i++) {
    txt(ctx, SYM[i], gx - 12, gy + i * cell + cell / 2 + 4, { color: c.muted, size: 12, align: "right", mono: true });
    txt(ctx, SYM[i], gx + i * cell + cell / 2, gy - 8, { color: c.muted, size: 12, align: "center", mono: true });
    for (let j = 0; j < 4; j++) {
      const x = gx + j * cell, y = gy + i * cell, on = M.keep(i, j);
      ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(x + 0.5, y + 0.5, cell - 2, cell - 2); ctx.restore();
      if (on) {
        alpha(ctx, 0.35, () => { ctx.fillStyle = c.sig; ctx.fillRect(x + 2, y + 2, cell - 5, cell - 5); });
        const s = M7[0] === "O" ? `(${SYM[i]},${SYM[j]})` : `{${SYM[i]},${SYM[j]}}`;
        txt(ctx, s, x + cell / 2 - 1, y + cell / 2 + 4, { color: c.ink, size: Math.min(12, cell * 0.24), align: "center", mono: true });
      }
    }
  }
  // 오른쪽 2×2 요약 (넓을 때만, 칸을 누르면 그 경우로) / 2×2 summary on the right (wide screens only; click a cell to switch)
  T7.length = 0;
  const tx = gx + 4 * cell + 70, tw = Math.min(430, w - tx - 16);
  if (tw >= 300) {
    const lw = 78, cw = (tw - lw) / 2, ch = Math.min(64, cell * 1.15), ty = gy + 14;
    txt(ctx, tr("네 가지 경우 (4개에서 2번)", "The four cases (2 draws from 4)"), tx, 18, { color: c.ink, size: 12.5, w: "600" });
    [tr("순서 O", "ordered"), tr("순서 X", "unordered")].forEach((s, j) => txt(ctx, s, tx + lw + j * cw + cw / 2, ty - 6, { color: c.muted, size: 12, align: "center" }));
    [tr("중복 O", "repeats"), tr("중복 X", "no repeats")].forEach((s, i) => txt(ctx, s, tx + lw - 10, ty + i * ch + ch / 2 + 4, { color: c.muted, size: 12, align: "right" }));
    const CELLS = [["OR", 0, 0, "n^k"], ["UR", 0, 1, "C(n+k−1, k)"], ["ON", 1, 0, "n!/(n−k)!"], ["UN", 1, 1, "C(n, k)"]];
    const CNT = { OR: 16, UR: 10, ON: 12, UN: 6 };
    for (const [m, i, j, f] of CELLS) {
      const x = tx + lw + j * cw, y = ty + i * ch, cur = m === M7;
      ctx.save(); ctx.lineWidth = cur ? 2.4 : 1; ctx.strokeStyle = cur ? c.sig : c.line;
      if (cur) alpha(ctx, 0.12, () => { ctx.fillStyle = c.sig; ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6); });
      ctx.strokeRect(x + 3, y + 3, cw - 6, ch - 6); ctx.restore();
      txt(ctx, f, x + cw / 2, y + ch / 2 - 6, { color: cur ? c.sig : c.muted, size: 12, align: "center", mono: true });
      txt(ctx, String(CNT[m]), x + cw / 2, y + ch / 2 + 16, { color: c.ink, size: 17, align: "center", w: "700" });
      T7.push([m, x + 3, y + 3, cw - 6, ch - 6]);
    }
    txt(ctx, tr("칸을 누르면 그 경우로 바뀝니다", "click a cell to switch to that case"), tx, ty + 2 * ch + 22, { color: c.muted, size: 11.5 });
  }
  if (M7 === "UR") {   // 별과 칸막이 / stars and bars
    const y0 = gy + 4 * cell + 26; txt(ctx, tr("별과 칸막이: 별 2개 + 칸막이 3개, a | b | c | d", "stars and bars: 2 stars + 3 bars, a | b | c | d"), 20, y0, { color: c.ink, size: 12, w: "600" });
    let k = 0;
    for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) {
      const bins = [0, 0, 0, 0]; bins[i]++; bins[j]++;
      const s = bins.map(b => "★".repeat(b)).join("|"), col2 = k % 5, row = Math.floor(k / 5);
      txt(ctx, s, 20 + col2 * Math.min(110, (w - 40) / 5), y0 + 22 + row * 20, { color: c.vio, size: 12, mono: true }); k++;
    }
  }
});
bindSeg("i7m", v => { M7 = v; F7.w = 0; setTex("r7", MODES7[M7].tex); F7.repaint(); });
F7.cv.addEventListener("pointerdown", ev => {
  const r = F7.cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  const hit = T7.find(([m, x0, y0, w0, h0]) => x >= x0 && x <= x0 + w0 && y >= y0 && y <= y0 + h0);
  if (hit) $("i7m").querySelector(`button[data-v="${hit[0]}"]`).click();
});
setTex("r7", MODES7[M7].tex);

/* ---------- §8 birthday: 충돌 확률 곡선 + 첫 충돌까지의 histogram (움직임) / collision curve + histogram of draws until the first collision ---------- */
const S8 = { N: 365, k: 23, R: rng(8), hist: new Map(), trials: 0, sum: 0, last: 0 };
const KMAX8 = { 365: 100, 256: 60, 65536: 1000 };
const pAll = (k, N) => { let p = 1; for (let i = 0; i < k; i++) p *= (N - i) / N; return p; };
const pK = (k, N) => pAll(k - 1, N) * (k - 1) / N;          // P(K = k)
function trial8() {
  const seen = new Set(); let k = 0;
  for (;;) { k++; const v = S8.R.int(0, S8.N - 1); if (seen.has(v)) break; seen.add(v); }
  S8.hist.set(k, (S8.hist.get(k) || 0) + 1); S8.trials++; S8.sum += k; S8.last = k;
}
const F8 = fig("cv8", w => (w >= 700 ? H(w, 0.42, 300, 380) : H(w, 1.05, 520, 680)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 24, 330), N = S8.N, km = KMAX8[N];
  // 곡선 / curve
  const b0 = Pn[0], P = new Plot(ctx, c, { l: b0.x + 48, t: b0.y + 26, w: b0.w - 60, h: b0.h - 64 }, [0, km], [0, 1]);
  P.axes({ xt: niceTicks(0, km, 5), yt: [0, 0.25, 0.5, 0.75, 1], xlabel: tr("뽑은 개수 k", "number drawn k"), ylabel: tr("충돌 확률", "P(collision)") });
  P.curve(k => 1 - pAll(Math.round(k), N), 0, km, { color: "sig", n: 300 });
  P.hline(0.5, { color: "muted" });
  const pk = 1 - pAll(S8.k, N); P.vline(S8.k, { color: "fa", dash: [4, 3] }); dot(ctx, P.X(S8.k), P.Y(pk), 6, c.fa);
  P.label(S8.k, pk, ` ${fx(pk, 4)}`, { color: "fa", dx: 6, dy: 14, size: 12, w: "700" });
  // histogram
  const b1 = Pn[1], step = N === 65536 ? 25 : N === 365 ? 3 : 2, xmax = N === 65536 ? 1000 : N === 365 ? 90 : 60;
  const nb = Math.ceil(xmax / step), edges = Array.from({ length: nb + 1 }, (_, i) => 1 + i * step), hs = new Array(nb).fill(0);
  S8.hist.forEach((cnt, k) => { const i = Math.floor((k - 1) / step); if (i < nb) hs[i] += cnt; });
  const dens = hs.map(v => S8.trials ? v / S8.trials : 0);
  const ex = Array.from({ length: nb }, (_, i) => { let s = 0; for (let k = edges[i]; k < edges[i + 1]; k++) s += pK(k, N); return s; });
  const ymax = Math.max(...ex) * 1.3;
  const Q = new Plot(ctx, c, { l: b1.x + 52, t: b1.y + 26, w: b1.w - 64, h: b1.h - 64 }, [1, xmax], [0, ymax]);
  Q.axes({ xt: niceTicks(0, xmax, 5).filter(v => v >= 1), yt: niceTicks(0, ymax, 4), xlabel: tr("첫 충돌까지 뽑은 수 K", "draws until the first collision, K"), ylabel: tr("비율", "fraction") });
  Q.hist(edges, dens, { color: "miss", alpha: 0.6 });
  ex.forEach((v, i) => dot(ctx, Q.X((edges[i] + edges[i + 1] - 1) / 2), Q.Y(v), 3.5, c.sig));
  Q.legend([["sig", tr("계산", "computed")], ["miss", tr(`simulation ${S8.trials}번`, `simulation, ${S8.trials} runs`)]], { w: 170 });
});
function read8() {
  const N = S8.N, pk = 1 - pAll(S8.k, N);
  let mean = 0; for (let k = 2; k <= N + 1; k++) mean += k * pK(k, N);
  $("r8").textContent = tr(`N = ${N.toLocaleString()}, k = ${S8.k}: P(충돌) = ${fx(pk, 4)}. `, `N = ${N.toLocaleString()}, k = ${S8.k}: P(collision) = ${fx(pk, 4)}. `) +
    (S8.trials ? tr(`simulation ${S8.trials}번: 첫 충돌까지 평균 ${fx(S8.sum / S8.trials, 2)}개 (계산 ${fx(mean, 3)}), 마지막 실행 K = ${S8.last}`, `Simulation, ${S8.trials} runs: mean draws to the first collision ${fx(S8.sum / S8.trials, 2)} (computed ${fx(mean, 3)}), last run K = ${S8.last}`)
      : tr(`첫 충돌까지 뽑는 수의 평균 (계산) = ${fx(mean, 3)}. '▶ 재생'으로 simulation.`, `Mean draws to the first collision (computed) = ${fx(mean, 3)}. Press '▶ Play' to simulate.`));
}
bindSeg("i8n", v => {
  S8.N = +v; const el = $("i8k"); el.max = KMAX8[S8.N]; S8.k = Math.min(S8.k, KMAX8[S8.N]);
  if (S8.N === 65536 && S8.k < 100) S8.k = 302;
  if (S8.N !== 65536 && S8.k > KMAX8[S8.N]) S8.k = 23;
  el.value = S8.k; $("o8k").textContent = S8.k; S8.hist.clear(); S8.trials = 0; S8.sum = 0; read8(); F8.repaint();
});
bindRange("i8k", "o8k", v => String(v), v => { S8.k = v; read8(); F8.repaint(); });
anim({ play: "b8p", reset: "b8r", target: "cv8",
  step: () => { const m = S8.N === 65536 ? 3 : 25; for (let i = 0; i < m; i++) trial8(); read8(); return S8.trials < 20000; },
  onReset: () => { S8.R.reseed(8); S8.hist.clear(); S8.trials = 0; S8.sum = 0; read8(); }, draw: () => F8.repaint() });
read8();
