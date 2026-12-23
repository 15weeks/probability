/* 13장 RV의 합, law of large numbers, CLT: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 13, sums, the law of large numbers and the CLT: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 (PMF, PDF, bound) = 파랑 (c.sig), simulation·측정값·뒤집은 p_Y = 주황 (c.miss), 지금 구하는 곱·넓이·띠 = 초록 (c.ok),
   tail·threshold = 빨강 (c.fa), 합·평균·approximation = 보라 (c.vio)
   theory (PMFs, PDFs, bounds) blue, simulations, readings and the flipped p_Y orange, the products, areas and bands being computed green,
   tails and thresholds red, sums, averages and approximations violet
   이 file 안에서 만든 도구 (공유 library에는 없음): split2, legend2 (12장과 같음), gpdf, convP (확률 vector의 convolution), f4·sciX (작은 확률 쓰기), ihCdf (Irwin–Hall CDF)
   Helpers defined in this file (not in the shared library): split2, legend2 (as in chapter 12), gpdf, convP (convolution of probability vectors),
   f4 and sciX (writing small probabilities), ihCdf (the Irwin–Hall CDF) */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const eqs = v => (Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-9 ? "=" : "≈");  // 넷째 자리에서 정확하면 '=' / '=' when exact at 4 decimals
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const gpdf = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * 2.5066282746310002);
const tn = (v, d) => fx(v, d).replace("−", "-");                 // KaTeX에 넣는 숫자 / numbers inside KaTeX
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
// 작은 확률: 0.001 이상은 소수 넷째 자리, 그보다 작으면 1.234×10⁻⁴ / small probabilities: 4 decimals down to 0.001, then 1.234×10⁻⁴
const sciX = v => { if (!(v > 0)) return "0"; const e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e); return m.toFixed(3) + "×10" + (e < 0 ? "⁻" : "") + String(Math.abs(e)).split("").map(ch => SUP[+ch]).join(""); };
const f4 = v => (v >= 0.001 ? fx(v, 4) : sciX(v));
function split2(w, h, frac, minW, gap = 22) {
  if (w >= minW) { const w0 = Math.round((w - gap) * frac); return [{ x: 0, y: 0, w: w0, h }, { x: w0 + gap, y: 0, w: w - w0 - gap, h }]; }
  const h0 = Math.round(h * frac); return [{ x: 0, y: 0, w, h: h0 }, { x: 0, y: h0, w, h: h - h0 }];
}
const inBox = (P, x, y) => !!P && x >= P.b.l - 4 && x <= P.b.l + P.b.w + 4 && y >= P.b.t - 8 && y <= P.b.t + P.b.h + 8;
// 범례: 배경 상자 + 견본 (box, outline, line, dash, dot); corner = tl, tc, tr, bl, br / legend with a background box
function legend2(P, c, items, corner = "tr", o = {}) {
  const ctx = P.ctx, size = o.size || 11.5, lh = size + 6, pad = 6;
  const wd = Math.min(P.b.w - 8, Math.max(...items.map(it => txtW(ctx, it[1], { size }))) + 17 + pad * 2), hh = items.length * lh + pad * 2 - 4;
  const x = corner[1] === "l" ? P.b.l + 6 : corner[1] === "c" ? P.b.l + (P.b.w - wd) / 2 : P.b.l + P.b.w - wd - 6;
  const y = corner[0] === "t" ? P.b.t + 6 : P.b.t + P.b.h - hh - 6;
  alpha(ctx, 0.86, () => { ctx.fillStyle = c.bg; ctx.fillRect(x, y, wd, hh); });
  items.forEach(([cl, s, kind], i) => {
    const yy = y + pad + i * lh, colr = P.col(cl);
    if (kind === "line") line(ctx, [[x + pad, yy + 5], [x + pad + 12, yy + 5]], colr, 2.6);
    else if (kind === "dash") line(ctx, [[x + pad, yy + 5], [x + pad + 13, yy + 5]], colr, 2, [4, 3]);
    else if (kind === "dot") dot(ctx, x + pad + 6, yy + 5, 4, colr);
    else if (kind === "outline") { ctx.save(); ctx.strokeStyle = colr; ctx.lineWidth = 2; ctx.strokeRect(x + pad + 1, yy + 1, 10, 9); ctx.restore(); }
    else alpha(ctx, 0.8, () => { ctx.fillStyle = colr; ctx.fillRect(x + pad, yy, 12, 10); });
    txt(ctx, s, x + pad + 17, yy + 9.5, { color: c.ink, size });
  });
}
// 확률 vector의 convolution / convolution of probability vectors
function convP(a, b) { const out = new Array(a.length + b.length - 1).fill(0); for (let i = 0; i < a.length; i++) { const ai = a[i]; if (!ai) continue; for (let j = 0; j < b.length; j++) out[i + j] += ai * b[j]; } return out; }
const binP = (n, p) => Array.from({ length: n + 1 }, (_, k) => Num.choose(n, k) * p ** k * (1 - p) ** (n - k));
const poisP = (lam, kmax) => Array.from({ length: kmax + 1 }, (_, k) => Math.exp(-lam + k * Math.log(lam) - Num.lgamma(k + 1)));
// uniform n개 합의 CDF (Irwin–Hall, n ≤ 20에서 정확) / CDF of a sum of n uniforms (Irwin–Hall, exact for n ≤ 20)
function ihCdf(x, n) { if (x <= 0) return 0; if (x >= n) return 1; let s = 0; for (let k = 0; k <= Math.floor(x); k++) s += (k % 2 ? -1 : 1) * Num.choose(n, k) * Math.pow(x - k, n); return s / Num.fact(n); }

/* ---------- §1 PMF의 convolution: flip-and-slide (움직임) / §1 convolving PMFs: flip and slide (animated) ---------- */
const SIX = [1, 1, 1, 1, 1, 1].map(v => v / 6), TWO = convP(SIX, SIX);
const C1 = {
  d2: { X: { lo: 1, p: SIX }, Y: { lo: 1, p: SIX }, kr: [-5.6, 12.6], s0: 7 },
  d3: { X: { lo: 2, p: TWO }, Y: { lo: 1, p: SIX }, kr: [-4.6, 17.6], s0: 10 },
  bin: { X: { lo: 0, p: binP(4, 0.3) }, Y: { lo: 0, p: binP(3, 0.3) }, kr: [-3.6, 7.6], s0: 2 }
};
const pv = (D, k) => (k >= D.lo && k < D.lo + D.p.length ? D.p[k - D.lo] : 0);
const sRange = C => [C.X.lo + C.Y.lo, C.X.lo + C.X.p.length - 1 + C.Y.lo + C.Y.p.length - 1];
const PS1 = {}; Object.keys(C1).forEach(k => { PS1[k] = convP(C1[k].X.p, C1[k].Y.p); });
const ps1 = (key, s) => { const lo = sRange(C1[key])[0], a = PS1[key]; return s >= lo && s - lo < a.length ? a[s - lo] : 0; };
const S1 = { cs: "d2", s: 7, done: new Set([2, 3, 4, 5, 6, 7]), t: 0 };
const F1 = fig("cv1", w => H(w, 0.62, 380, 480), (ctx, w, h, c) => {
  const C = C1[S1.cs], [slo, shi] = sRange(C), s = S1.s, h0 = Math.round(h * 0.54);
  const ks = []; for (let k = Math.ceil(C.kr[0]); k <= Math.floor(C.kr[1]); k++) ks.push(k);
  const ymax = Math.max(...C.X.p, ...C.Y.p) * 1.75;
  const P = new Plot(ctx, c, { l: 50, t: 24, w: w - 64, h: h0 - 58 }, C.kr, [0, ymax]);
  P.axes({ xt: ks.filter(k => ks.length <= 18 || k % 2 === 0), yt: niceTicks(0, ymax, 3), xlabel: "k" });
  ks.forEach(k => { if (pv(C.X, k) > 0 && pv(C.Y, s - k) > 0) P.clip(() => alpha(ctx, 0.15, () => { ctx.fillStyle = c.ok; ctx.fillRect(P.X(k - 0.46), P.b.t, P.X(k + 0.46) - P.X(k - 0.46), P.b.h); })); });
  P.bars(ks, ks.map(k => pv(C.X, k)), { color: "sig", w: 0.62, alpha: 0.72 });
  ks.forEach(k => { const v = pv(C.Y, s - k); if (v > 0) { ctx.save(); ctx.strokeStyle = c.miss; ctx.lineWidth = 2.2; ctx.strokeRect(P.X(k - 0.38), P.Y(v), P.X(k + 0.38) - P.X(k - 0.38), P.Y(0) - P.Y(v)); ctx.restore(); } });
  P.bars(ks, ks.map(k => pv(C.X, k) * pv(C.Y, s - k)), { color: "ok", w: 0.3, alpha: 0.95 });
  legend2(P, c, [["sig", "p_X(k)", "box"], ["miss", tr(`p_Y(${s} − k): 뒤집어 ${s}만큼 밈`, `p_Y(${s} − k): flipped, slid by ${s}`), "outline"], ["ok", tr("겹친 곳의 곱 p_X(k) p_Y(s − k)", "products where they overlap"), "box"]], s >= (slo + shi) / 2 ? "tl" : "tr", { size: 11 });
  // 아래: 하나씩 쌓이는 p_S(s) / bottom: p_S(s) built bar by bar
  const ss = []; for (let v = slo; v <= shi; v++) ss.push(v);
  const pmax = Math.max(...PS1[S1.cs]) * 1.35;
  const Q = new Plot(ctx, c, { l: 50, t: h0 + 26, w: w - 64, h: h - h0 - 66 }, [slo - 0.8, shi + 0.8], [0, pmax]);
  Q.axes({ xt: ss.filter(v => ss.length <= 18 || v % 2 === 0), yt: niceTicks(0, pmax, 3), xlabel: "s" });
  ss.forEach(v => { if (!S1.done.has(v)) { const y = ps1(S1.cs, v); ctx.save(); ctx.strokeStyle = c.line; ctx.setLineDash([3, 3]); ctx.strokeRect(Q.X(v - 0.35), Q.Y(y), Q.X(v + 0.35) - Q.X(v - 0.35), Q.Y(0) - Q.Y(y)); ctx.restore(); } });
  const dn = ss.filter(v => S1.done.has(v));
  Q.bars(dn, dn.map(v => ps1(S1.cs, v)), { color: x => (x === s ? c.ok : c.sig), w: 0.7, alpha: 0.82 });
  txt(ctx, fx(ps1(S1.cs, s), 4), Q.X(s), Q.Y(ps1(S1.cs, s)) - 6, { color: c.ok, size: 11.5, align: "center", w: "700", halo: c.bg });
  txt(ctx, tr("p_S(s): 겹친 곳의 곱을 더한 값 (점선 = 아직 안 구함)", "p_S(s): sum of the overlapping products (dotted = not yet computed)"), Q.b.l, Q.b.t - 10, { color: c.ink, size: 12, w: "600" });
});
function read1() {
  const C = C1[S1.cs], s = S1.s, v = ps1(S1.cs, s), ks = [];
  for (let k = C.X.lo; k < C.X.lo + C.X.p.length; k++) if (pv(C.Y, s - k) > 0) ks.push(k);
  let tex;
  if (S1.cs === "d2") tex = `p_S(${s}) = \\sum_k p_X(k)\\,p_Y(${s} - k) = ${ks.length} \\times \\tfrac{1}{36} = \\tfrac{${ks.length}}{36} = ${tn(v, 4)}`;
  else if (S1.cs === "d3") { const cs = ks.map(k => Math.round(pv(C.X, k) * 36)), tot = cs.reduce((a, b) => a + b, 0); tex = `p_S(${s}) = \\tfrac16 \\cdot \\tfrac{${cs.join(" + ")}}{36} = \\tfrac{${tot}}{216} = ${tn(v, 4)}`; }
  else tex = `p_S(${s}) = ${ks.map(k => `${tn(pv(C.X, k), 4)} \\cdot ${tn(pv(C.Y, s - k), 4)}`).join(" + ")} = ${tn(v, 4)}`;
  const note = S1.cs === "bin" ? tr(`겹친 자리 ${ks.length}개. Bin(7, 0.3)의 P(S = ${s})도 ${fx(binP(7, 0.3)[s] || 0, 4)}`, `${ks.length} overlapping positions. Bin(7, 0.3) gives P(S = ${s}) ${eqs(binP(7, 0.3)[s] || 0)} ${fx(binP(7, 0.3)[s] || 0, 4)} too`)
    : tr(`겹친 자리 ${ks.length}개 (초록 띠)`, `${ks.length} overlapping positions (green bands)`);
  readMix("r1", [{ tex }, { br: true }, note]);
}
function sync1() { const [lo, hi] = sRange(C1[S1.cs]), el = $("i1s"); el.min = lo; el.max = hi; el.value = S1.s; $("o1s").textContent = String(S1.s); }
bindSeg("i1c", v => { S1.cs = v; const lo = sRange(C1[v])[0]; S1.s = C1[v].s0; S1.done = new Set(); for (let x = lo; x <= S1.s; x++) S1.done.add(x); sync1(); read1(); F1.repaint(); });
bindRange("i1s", "o1s", v => String(v), v => { S1.s = v; S1.done.add(v); read1(); F1.repaint(); });
anim({ play: "b1p", reset: "b1r", target: "cv1",
  step: dt => { S1.t += dt; if (S1.t > 0.55) { S1.t = 0; const hi = sRange(C1[S1.cs])[1]; if (S1.s >= hi) return false; S1.s++; S1.done.add(S1.s); sync1(); read1(); } return true; },
  onReset: () => { const lo = sRange(C1[S1.cs])[0]; S1.s = lo; S1.done = new Set([lo]); sync1(); read1(); }, draw: () => F1.repaint() });
// 끝까지 간 뒤 재생을 누르면 처음부터 / pressing play at the end starts over
$("b1p").addEventListener("click", () => { const [lo, hi] = sRange(C1[S1.cs]); if (S1.s >= hi) { S1.s = lo; S1.done = new Set([lo]); S1.t = 0; sync1(); read1(); } });
sync1(); read1();

/* ---------- §1 convolution 유도 띠 / convolution derivation strip ---------- */
function grid6(ctx, w, h, c, fill) {
  const cell = Math.min((w - 70) / 6, (h - 72) / 6), x0 = Math.max(48, (w - 6 * cell) / 2 + 10), y0 = 48;
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) {
    const x = x0 + (j - 1) * cell, y = y0 + (i - 1) * cell, f = fill(i, j);
    if (f) alpha(ctx, f[1], () => { ctx.fillStyle = f[0]; ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2); });
    ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1); ctx.restore();
  }
  for (let j = 1; j <= 6; j++) txt(ctx, String(j), x0 + (j - 0.5) * cell, y0 - 5, { color: c.miss, size: 10.5, align: "center", mono: true });
  for (let i = 1; i <= 6; i++) txt(ctx, String(i), x0 - 7, y0 + (i - 0.5) * cell + 4, { color: c.sig, size: 10.5, align: "right", mono: true });
  return { x0, y0, cell };
}
fig("d1a", HS, (ctx, w, h, c) => {
  const g = grid6(ctx, w, h, c, (i, j) => (i + j === 7 ? [c.ok, 0.75] : null));
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) txt(ctx, String(i + j), g.x0 + (j - 0.5) * g.cell, g.y0 + (i - 0.5) * g.cell + 4, { color: i + j === 7 ? "#fff" : c.muted, size: Math.min(10.5, g.cell * 0.42), align: "center", mono: true });
  txt(ctx, tr("행 = X, 열 = Y, 칸 = 합", "row = X, column = Y, cell = sum"), g.x0, g.y0 + 6 * g.cell + 15, { color: c.muted, size: 10.5 });
});
fig("d1b", HS, (ctx, w, h, c) => {
  const g = grid6(ctx, w, h, c, (i, j) => (i === 3 && j === 4 ? [c.ok, 0.85] : i === 3 ? [c.sig, 0.22] : j === 4 ? [c.miss, 0.25] : null));
  txt(ctx, "1/36", g.x0 + 3.5 * g.cell, g.y0 + 2.5 * g.cell + 4, { color: "#fff", size: Math.min(10.5, g.cell * 0.42), align: "center", w: "700" });
  txt(ctx, "p_X(3) · p_Y(4) = 1/6 · 1/6", g.x0, g.y0 + 6 * g.cell + 15, { color: c.ink, size: 10.5 });
});
fig("d1c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 46, t: 48, w: w - 56, h: h - 78 }, [1.3, 12.7], [0, 0.2]);
  P.axes({ xt: [2, 4, 7, 10, 12], yt: [0, 0.1], grid: false });
  const xs = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  P.bars(xs, xs.map(s => (6 - Math.abs(s - 7)) / 36), { color: x => (x === 7 ? c.ok : c.sig), w: 0.7, alpha: 0.82 });
  txt(ctx, "6/36", P.X(7), P.Y(6 / 36) - 6, { color: c.ok, size: 12, align: "center", w: "700" });
  txt(ctx, "s", P.b.l + P.b.w, P.b.t + P.b.h + 28, { color: c.muted, size: 11, align: "right" });
});

/* ---------- §2 PDF의 convolution: 겹친 넓이 (slider, 끌기) / §2 convolving PDFs: the overlap area (slider, drag) ---------- */
const C2 = {
  uu: { fx: x => (x >= 0 && x <= 1 ? 1 : 0), fy: x => (x >= 0 && x <= 1 ? 1 : 0), fz: z => (z < 0 || z > 2 ? 0 : z <= 1 ? z : 2 - z),
    sup: z => [Math.max(0, z - 1), Math.min(1, z)], xr: [-1.6, 2.6], zr: [-0.5, 2.5], z0: 0.7, ytop: 1.45 },
  ee: { fx: x => (x < 0 ? 0 : Math.exp(-x)), fy: x => (x < 0 ? 0 : Math.exp(-x)), fz: z => (z < 0 ? 0 : z * Math.exp(-z)),
    sup: z => [0, Math.max(0, z)], xr: [-1.5, 8], zr: [0, 8], z0: 1, ytop: 1.45 },
  ug: { fx: x => (x >= -0.5 && x <= 0.5 ? 1 : 0), fy: x => gpdf(x, 0, 0.2), fz: z => Num.Phi((z + 0.5) / 0.2) - Num.Phi((z - 0.5) / 0.2),
    sup: () => [-0.5, 0.5], xr: [-1.4, 1.4], zr: [-1.2, 1.2], z0: 0, ytop: 2.6 }
};
const S2 = { cs: "uu", z: 0.7, Q: null };
const area2 = () => { const C = C2[S2.cs], [a, b] = C.sup(S2.z); return b > a ? Num.integrate(x => C.fx(x) * C.fy(S2.z - x), a, b, 2000) : 0; };
const F2 = fig("cv2", w => H(w, 0.6, 380, 470), (ctx, w, h, c) => {
  const C = C2[S2.cs], z = S2.z, h0 = Math.round(h * 0.52);
  const P = new Plot(ctx, c, { l: 50, t: 24, w: w - 64, h: h0 - 56 }, C.xr, [0, C.ytop]);
  P.axes({ xt: niceTicks(C.xr[0], C.xr[1], 8), yt: niceTicks(0, C.ytop, 3), xlabel: "x" });
  P.area(x => C.fx(x) * C.fy(z - x), C.xr[0], C.xr[1], { color: "ok", alpha: 0.5, n: 600 });
  P.curve(C.fx, C.xr[0], C.xr[1], { color: "sig", lw: 2.4, n: 800 });
  P.curve(x => C.fy(z - x), C.xr[0], C.xr[1], { color: "miss", lw: 2.4, n: 800 });
  P.vline(z, { color: "miss", dash: [3, 3], lw: 1.2 });
  legend2(P, c, [["sig", "f_X(x)", "line"], ["miss", tr(`f_Y(${fx(z, 2)} − x): 뒤집어 z만큼 밈`, `f_Y(${fx(z, 2)} − x): flipped, slid by z`), "line"], ["ok", tr(`곱의 넓이 = f_Z(${fx(z, 2)})`, `area of the product = f_Z(${fx(z, 2)})`), "box"]], "tr", { size: 11 });
  // 아래: 합의 PDF f_Z / bottom: the PDF of the sum
  const fmax = Math.max(...Array.from({ length: 121 }, (_, i) => C.fz(C.zr[0] + (C.zr[1] - C.zr[0]) * i / 120))) * 1.3;
  const Q = new Plot(ctx, c, { l: 50, t: h0 + 26, w: w - 64, h: h - h0 - 66 }, C.zr, [0, fmax]); S2.Q = Q;
  Q.axes({ xt: niceTicks(C.zr[0], C.zr[1], 8), yt: niceTicks(0, fmax, 3), xlabel: "z" });
  Q.curve(C.fz, C.zr[0], C.zr[1], { color: "sig", lw: 2.4, n: 500 });
  Q.vline(z, { color: "ok", dash: [3, 3], lw: 1.2 });
  dot(ctx, Q.X(z), Q.Y(C.fz(z)), 6, c.ok, c.ink);
  txt(ctx, tr("f_Z(z) = 합 Z = X + Y의 PDF (아래 칸을 끌어 z 바꾸기)", "f_Z(z) = PDF of the sum Z = X + Y (drag here to move z)"), Q.b.l, Q.b.t - 10, { color: c.ink, size: 12, w: "600" });
});
function read2() {
  const C = C2[S2.cs], a = area2(), z = S2.z;
  $("r2").textContent = tr(`z = ${fx(z, 2)}: 초록 넓이 ∫ f_X(x) f_Y(z − x) dx ${eqs(a)} ${fx(a, 4)} (수치 integral), 공식으로 f_Z(${fx(z, 2)}) ${eqs(C.fz(z))} ${fx(C.fz(z), 4)}`,
    `z = ${fx(z, 2)}: green area ∫ f_X(x) f_Y(z − x) dx ${eqs(a)} ${fx(a, 4)} (numerical integral); formula f_Z(${fx(z, 2)}) ${eqs(C.fz(z))} ${fx(C.fz(z), 4)}`);
}
function upd2() { read2(); F2.repaint(); }
function sync2() { const C = C2[S2.cs], el = $("i2z"); el.min = C.zr[0]; el.max = C.zr[1]; el.value = S2.z; $("o2z").textContent = fx(S2.z, 2); }
dragOn(F2, (x, y) => (inBox(S2.Q, x, y) ? 1 : null), (k, x) => { const C = C2[S2.cs]; S2.z = clamp(Math.round(S2.Q.ix(x) * 100) / 100, C.zr[0], C.zr[1]); sync2(); upd2(); });
bindSeg("i2c", v => { S2.cs = v; S2.z = C2[v].z0; sync2(); upd2(); });
bindRange("i2z", "o2z", v => fx(v, 2), v => { S2.z = v; upd2(); });
sync2(); upd2();

/* ---------- §3 MGF는 곱: ln M과 n번 convolution / §3 MGFs multiply: ln M and the n-fold convolution ---------- */
// 연속 distribution은 칸 h로 나눈 확률 vector로 convolution한다 (합의 칸 i ↔ x = n·x0 + (i + n/2)·h)
// continuous distributions are convolved as probability vectors on bins of width h (bin i of the sum ↔ x = n·x0 + (i + n/2)·h)
const binsOf = (F, x0, x1, h) => Array.from({ length: Math.round((x1 - x0) / h) }, (_, i) => F(x0 + (i + 1) * h) - F(x0 + i * h));
const D3 = {
  bern: { K: s => Math.log(0.7 + 0.3 * Math.exp(s)), mu: 0.3, v: 0.21, disc: true, one: [0.7, 0.3], named: n => binP(n, 0.3), sr: [-1, 1] },
  pois: { K: s => 1.5 * (Math.exp(s) - 1), mu: 1.5, v: 1.5, disc: true, one: poisP(1.5, 22), named: n => poisP(1.5 * n, 22 * n), sr: [-1, 0.9] },
  expo: { K: s => -Math.log(1 - s), mu: 1, v: 1, disc: false, x0: 0, h: 0.04, one: binsOf(x => 1 - Math.exp(-x), 0, 14, 0.04),
    named: n => x => (x <= 0 ? 0 : Math.exp((n - 1) * Math.log(x) - x - Num.lgamma(n))), sr: [-1, 0.8] },
  gauss: { K: s => s + s * s / 2, mu: 1, v: 1, disc: false, x0: -4, h: 0.05, one: binsOf(x => Num.Phi(x - 1), -4, 6, 0.05),
    named: n => x => gpdf(x, n, Math.sqrt(n)), sr: [-1, 1] }
};
const S3 = { d: "bern", n: 5, cache: {} };
function conv3() {
  const D = D3[S3.d], key = S3.d; if (!S3.cache[key]) S3.cache[key] = [null, D.one];
  const arr = S3.cache[key]; for (let k = arr.length; k <= S3.n; k++) arr.push(convP(arr[k - 1], D.one));
  return arr[S3.n];
}
const F3 = fig("cv3", w => (w >= 640 ? H(w, 0.44, 290, 380) : H(w, 1.1, 520, 680)), (ctx, w, h, c) => {
  const D = D3[S3.d], n = S3.n, [p0, p1] = split2(w, h, 0.46, 640), cv = conv3();
  // 왼쪽: ln M(t) / left: ln M(t)
  const ss = Array.from({ length: 121 }, (_, i) => D.sr[0] + (D.sr[1] - D.sr[0]) * i / 120), ks = ss.map(D.K);
  const ylo = Math.min(0, ...ks.map(v => n * v), ...ks) * 1.12, yhi = Math.max(...ks.map(v => n * v), ...ks) * 1.12;
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 64 }, D.sr, [ylo, yhi]);
  P.axes({ xt: niceTicks(D.sr[0], D.sr[1], 4), yt: niceTicks(ylo, yhi, 5), xlabel: "t", ylabel: "ln M(t)" });
  P.hline(0, { color: "muted", dash: null, lw: 1 }); P.vline(0, { color: "muted", dash: null, lw: 1 });
  P.curve(D.K, D.sr[0], D.sr[1], { color: "sig", lw: 2, dash: [6, 4] });
  P.curve(s => n * D.K(s), D.sr[0], D.sr[1], { color: "vio", lw: 2.6 });
  P.curve(s => n * D.mu * s, -0.35, 0.35, { color: "vio", lw: 1.2, dash: [2, 3] });
  legend2(P, c, [["sig", tr("한 항: ln M_X(t)", "one term: ln M_X(t)"), "dash"], ["vio", tr(`합: ln M_S(t) = ${n}·ln M_X(t)`, `sum: ln M_S(t) = ${n}·ln M_X(t)`), "line"]], "tl", { size: 11 });
  // 오른쪽: n번 convolution (초록) 대 이름난 distribution (파랑) / right: n-fold convolution (green) against the named distribution (blue)
  if (D.disc) {
    const named = D.named(n), kmax = Math.min(cv.length - 1, Math.max(4, Math.ceil(n * D.mu + 4.5 * Math.sqrt(n * D.v) + 2)));
    const xs = Array.from({ length: kmax + 1 }, (_, k) => k), ym = Math.max(...cv.slice(0, kmax + 1)) * 1.3;
    const Q = new Plot(ctx, c, { l: p1.x + 46, t: p1.y + 26, w: p1.w - 58, h: p1.h - 64 }, [-0.7, kmax + 0.7], [0, ym]);
    Q.axes({ xt: niceTicks(0, kmax, 8).filter(Number.isInteger), yt: niceTicks(0, ym, 4), xlabel: tr("합 S", "sum S") });
    Q.bars(xs, xs.map(k => cv[k]), { color: "ok", w: 0.62, alpha: 0.7 });
    xs.forEach(k => { if (named[k] > 1e-4) dot(ctx, Q.X(k), Q.Y(named[k]), 3.6, c.sig); });
    legend2(Q, c, [["ok", tr(`PMF를 ${n}번 convolution`, `PMF convolved ${n} times`), "box"], ["sig", S3.d === "bern" ? `Bin(${n}, 0.3)` : `Poisson(${fx(1.5 * n, 1)})`, "dot"]], "tr", { size: 11 });
  } else {
    const f = D.named(n), m = n * D.mu, sd = Math.sqrt(n * D.v), xa = Math.max(D.x0 * n, m - 4.2 * sd), xb = m + 5 * sd;
    const pts = cv.map((p, i) => [n * D.x0 + (i + n / 2) * D.h, p / D.h]).filter(q => q[0] >= xa && q[0] <= xb);
    const ym = Math.max(...pts.map(q => q[1]), f(Math.max(m - (n > 1 ? sd * 0 : 0), 1e-9))) * 1.3;
    const Q = new Plot(ctx, c, { l: p1.x + 46, t: p1.y + 26, w: p1.w - 58, h: p1.h - 64 }, [xa, xb], [0, ym]);
    Q.axes({ xt: niceTicks(xa, xb, 6), yt: niceTicks(0, ym, 4), xlabel: tr("합 S", "sum S") });
    Q.clip(() => { alpha(ctx, 0.35, () => poly2(ctx, [[Q.X(pts[0][0]), Q.Y(0)], ...pts.map(q => [Q.X(q[0]), Q.Y(q[1])]), [Q.X(pts[pts.length - 1][0]), Q.Y(0)]], c.ok, null)); line(ctx, pts.map(q => [Q.X(q[0]), Q.Y(q[1])]), c.ok, 2.2); });
    Q.curve(f, xa, xb, { color: "sig", lw: 2.2, dash: [6, 4], n: 400 });
    legend2(Q, c, [["ok", tr(`PDF를 ${n}번 convolution`, `PDF convolved ${n} times`), "box"], ["sig", S3.d === "expo" ? `Erlang (gamma ${n}, 1)` : `N(${n}, ${n})`, "dash"]], "tr", { size: 11 });
  }
});
function read3() {
  const D = D3[S3.d], n = S3.n, cv = conv3(), m = n * D.mu, v = n * D.v;
  let tex, extra;
  if (D.disc) {
    const k = Math.round(m), nm = D.named(n)[k];
    tex = S3.d === "bern" ? `M_S(t) = (0.7 + 0.3e^t)^{${n}} \\ \\Rightarrow\\ S \\sim \\mathrm{Bin}(${n},\\ 0.3)` : `M_S(t) = e^{${tn(1.5 * n, 1)}(e^t - 1)} \\ \\Rightarrow\\ S \\sim \\mathrm{Poisson}(${tn(1.5 * n, 1)})`;
    extra = tr(`E[S] = ${fx(m, 2)}, Var(S) ${eqs(v)} ${fx(v, 4)}; P(S = ${k}): convolution ${fx(cv[k], 4)}, 이름난 distribution ${fx(nm, 4)}`, `E[S] = ${fx(m, 2)}, Var(S) ${eqs(v)} ${fx(v, 4)}; P(S = ${k}): convolution ${fx(cv[k], 4)}, named distribution ${fx(nm, 4)}`);
  } else {
    const f = D.named(n); let dmax = 0;
    cv.forEach((p, i) => { const x = n * D.x0 + (i + n / 2) * D.h; if (x > 0.05 || S3.d === "gauss") dmax = Math.max(dmax, Math.abs(p / D.h - f(x))); });
    tex = S3.d === "expo" ? `M_S(t) = (1 - t)^{-${n}} \\ \\Rightarrow\\ S \\sim \\mathrm{Erlang}(${n},\\ 1)` : `M_S(t) = e^{${n}t + ${n}t^2/2} \\ \\Rightarrow\\ S \\sim \\mathcal N(${n},\\ ${n})`;
    extra = tr(`E[S] = ${fx(m, 2)}, Var(S) ${eqs(v)} ${fx(v, 4)}; convolution과 이름난 PDF의 가장 큰 차이 ${fx(dmax, 4)} (칸 폭 ${D.h}로 나눠 계산한 오차)`, `E[S] = ${fx(m, 2)}, Var(S) ${eqs(v)} ${fx(v, 4)}; largest gap between the convolution and the named PDF ${fx(dmax, 4)} (discretization with bins of ${D.h})`);
  }
  readMix("r3", [{ tex }, { br: true }, extra]);
}
bindSeg("i3d", v => { S3.d = v; read3(); F3.repaint(); });
bindRange("i3n", "o3n", v => String(v), v => { S3.n = v; read3(); F3.repaint(); });
read3();

/* ---------- §4 Markov와 Chebyshev: bound 대 실제 tail (slider) / §4 Markov and Chebyshev bounds against the true tail (slider) ---------- */
const D4 = {
  expo: { pdf: x => (x < 0 ? 0 : 0.5 * Math.exp(-x / 2)), tail: a => Math.exp(-a / 2), mu: 2, v: 4, E: 2, xr: [0, 14], ar: [0.5, 14], a0: 10, two: false },
  unif: { pdf: x => (x >= 0 && x <= 4 ? 0.25 : 0), tail: a => clamp((4 - a) / 4, 0, 1), mu: 2, v: 4 / 3, E: 2, xr: [0, 5], ar: [0.5, 4], a0: 3, two: false },
  gauss: { pdf: x => gpdf(x, 0, 1), tail: a => 2 * Num.Q(a), mu: 0, v: 1, E: Math.sqrt(2 / Math.PI), xr: [-4.5, 4.5], ar: [0.2, 5], a0: 3, two: true }
};
const markov4 = (D, a) => Math.min(1, D.E / a);
const cheb4 = (D, a) => (D.two ? Math.min(1, D.v / (a * a)) : a > D.mu ? Math.min(1, D.v / (a - D.mu) ** 2) : 1);
const S4 = { d: "expo", a: 10 };
const LOG4 = [[-4, "10⁻⁴"], [-3, "10⁻³"], [-2, "0.01"], [-1, "0.1"], [0, "1"]];
const F4 = fig("cv4", w => (w >= 640 ? H(w, 0.44, 290, 380) : H(w, 1.1, 520, 680)), (ctx, w, h, c) => {
  const D = D4[S4.d], a = S4.a, [p0, p1] = split2(w, h, 0.5, 640);
  const ym = Math.max(...Array.from({ length: 101 }, (_, i) => D.pdf(D.xr[0] + (D.xr[1] - D.xr[0]) * i / 100))) * 1.35;
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 64 }, D.xr, [0, ym]);
  P.axes({ xt: niceTicks(D.xr[0], D.xr[1], 6), yt: niceTicks(0, ym, 3), xlabel: D.two ? tr("noise N (σ = 1)", "noise N (σ = 1)") : tr("지연 X (ms)", "delay X (ms)"), ylabel: "PDF" });
  P.area(D.pdf, a, D.xr[1], { color: "fa", alpha: 0.4, n: 300 });
  if (D.two) P.area(D.pdf, D.xr[0], -a, { color: "fa", alpha: 0.4, n: 300 });
  P.curve(D.pdf, D.xr[0], D.xr[1], { color: "sig", lw: 2.4, n: 500 });
  P.vline(a, { color: "fa", dash: null, lw: 2 }); if (D.two) P.vline(-a, { color: "fa", dash: null, lw: 2 });
  if (!D.two) { poly2(ctx, [[P.X(D.mu), P.Y(0) - 1], [P.X(D.mu) - 7, P.Y(0) - 14], [P.X(D.mu) + 7, P.Y(0) - 14]], c.vio, null); }
  legend2(P, c, [["sig", "PDF", "line"], ["fa", D.two ? "|N| ≥ a" : "X ≥ a", "box"]].concat(D.two ? [] : [["vio", tr("평균 (▼)", "mean (▼)"), "box"]]), D.two ? "tl" : "tr", { size: 11 });
  // 오른쪽: a에 따른 tail과 bound (log 눈금) / right: tail and bounds against a (log scale)
  const lg = v => Math.log10(clamp(v, 1e-4, 1));
  const Q = new Plot(ctx, c, { l: p1.x + 46, t: p1.y + 26, w: p1.w - 58, h: p1.h - 64 }, D.ar, [-4, 0.15]);
  Q.axes({ xt: niceTicks(D.ar[0], D.ar[1], 5), yt: LOG4, xlabel: "a", ylabel: tr("확률 (log 눈금)", "probability (log scale)") });
  Q.curve(t => lg(D.tail(t)), D.ar[0], D.ar[1], { color: "fa", lw: 2.6, n: 300 });
  Q.curve(t => lg(markov4(D, t)), D.ar[0], D.ar[1], { color: "sig", lw: 2, dash: [6, 4], n: 300 });
  Q.curve(t => lg(cheb4(D, t)), D.ar[0], D.ar[1], { color: "vio", lw: 2, dash: [2, 3], n: 300 });
  Q.vline(a, { color: "ink", dash: [3, 3], lw: 1.1 });
  [[D.tail(a), "fa"], [markov4(D, a), "sig"], [cheb4(D, a), "vio"]].forEach(([v, k]) => { if (v >= 1e-4) dot(ctx, Q.X(a), Q.Y(lg(v)), 4.5, c[k]); });
  legend2(Q, c, [["fa", tr("실제 tail 확률", "true tail probability"), "line"], ["sig", "Markov E[X]/a", "dash"], ["vio", "Chebyshev σ²/(a − μ)²", "dash"]], "bl", { size: 11 });
});
function read4() {
  const D = D4[S4.d], a = S4.a, ev = D.two ? `P(|N| ≥ ${fx(a, 2)})` : `P(X ≥ ${fx(a, 2)})`;
  $("r4").textContent = tr(`a = ${fx(a, 2)}: 실제 ${ev} ${eqs(D.tail(a))} ${f4(D.tail(a))}, Markov bound ${fx(markov4(D, a), 4)}, Chebyshev bound ${fx(cheb4(D, a), 4)}` + (!D.two && a <= D.mu ? " (a ≤ 평균이라 Chebyshev는 1)" : ""),
    `a = ${fx(a, 2)}: true ${ev} ${eqs(D.tail(a))} ${f4(D.tail(a))}, Markov bound ${fx(markov4(D, a), 4)}, Chebyshev bound ${fx(cheb4(D, a), 4)}` + (!D.two && a <= D.mu ? " (a ≤ the mean, so Chebyshev says only 1)" : ""));
}
function sync4() { const D = D4[S4.d], el = $("i4a"); el.min = D.ar[0]; el.max = D.ar[1]; el.value = S4.a; $("o4a").textContent = fx(S4.a, 2); }
bindSeg("i4d", v => { S4.d = v; S4.a = D4[v].a0; sync4(); read4(); F4.repaint(); });
bindRange("i4a", "o4a", v => fx(v, 2), v => { S4.a = v; read4(); F4.repaint(); });
sync4(); read4();

/* ---------- §4 Markov·Chebyshev 유도 띠 / Markov and Chebyshev derivation strip ---------- */
fig("d4a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 44, t: 46, w: w - 56, h: h - 76 }, [0, 2.4], [0, 2.4]);
  P.axes({ xt: [[0, "0"], [1, "a"], [2, "2a"]], yt: [[1, "a"]], grid: false });
  P.curve(x => x, 0, 2.4, { color: "sig", lw: 2.4 });
  P.seg(0, 0, 1, 0, { color: "fa", lw: 3 }); P.seg(1, 1, 2.4, 1, { color: "fa", lw: 3 });
  dot(ctx, P.X(1), P.Y(1), 4, c.fa); dot(ctx, P.X(1), P.Y(0), 4, c.bg, c.fa);
  txt(ctx, "X", P.X(2.25), P.Y(2.25) + 16, { color: c.sig, size: 12, w: "700", align: "right" });
  txt(ctx, "a·1{X ≥ a}", P.X(2.35), P.Y(1) - 7, { color: c.fa, size: 11.5, w: "700", align: "right", halo: c.bg });
});
fig("d4b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 30, t: 46, w: w - 40, h: h - 74 }, [0, 6], [0, 1.15]);
  P.axes({ xt: [[1, "E[X]"], [3, "a"]], grid: false });
  P.area(x => Math.exp(-x), 3, 6, { color: "fa", alpha: 0.5 });
  P.curve(x => Math.exp(-x), 0, 6, { color: "sig", lw: 2.4 });
  P.vline(3, { color: "fa", dash: null, lw: 2 });
  poly2(ctx, [[P.X(1), P.Y(0) - 1], [P.X(1) - 6, P.Y(0) - 13], [P.X(1) + 6, P.Y(0) - 13]], c.vio, null);
  txt(ctx, "P(X ≥ a)", P.X(3.15), P.Y(0.32), { color: c.fa, size: 11.5, w: "700", halo: c.bg });
});
fig("d4c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 30, t: 46, w: w - 40, h: h - 74 }, [-2.3, 2.3], [0, 3.2]);
  P.axes({ xt: [[-1, "μ − d"], [0, "μ"], [1, "μ + d"]], grid: false });
  P.curve(x => x * x, -2.3, 2.3, { color: "sig", lw: 2.4 });
  P.seg(-2.3, 1, -1, 1, { color: "fa", lw: 3 }); P.seg(-1, 0, 1, 0, { color: "fa", lw: 3 }); P.seg(1, 1, 2.3, 1, { color: "fa", lw: 3 });
  txt(ctx, "(X − μ)²", P.X(1.65), P.Y(2.9), { color: c.sig, size: 11.5, w: "700", align: "center" });
  txt(ctx, "d²·1{|X − μ| ≥ d}", P.X(0), P.Y(1) - 8, { color: c.fa, size: 11, w: "700", align: "center", halo: c.bg });
});

/* ---------- §5 law of large numbers: running mean 20개 (움직임) / §5 the law of large numbers: 20 running means (animated) ---------- */
const D5 = {
  bern: { draw: R => (R.u() < 0.1 ? 1 : 0), mu: 0.1, v: 0.09, yr: [0, 0.32], er: [0.005, 0.05, 0.005, 0.02] },
  die: { draw: R => R.int(1, 6), mu: 3.5, v: 35 / 12, yr: [1.5, 5.5], er: [0.05, 0.5, 0.05, 0.2] },
  expo: { draw: R => R.expo(1), mu: 1, v: 1, yr: [0, 2.6], er: [0.02, 0.3, 0.02, 0.1] }
};
const S5 = { d: "bern", eps: 0.02, R: rng(5), K: 20, NMAX: 5000, n: 0, sums: [], paths: [] };
function grow5(target) {
  const D = D5[S5.d]; target = Math.min(S5.NMAX, target);
  while (S5.n < target) {
    S5.n++; for (let k = 0; k < S5.K; k++) S5.sums[k] += D.draw(S5.R);
    if (S5.n <= 40 || S5.n % Math.max(1, Math.floor(S5.n / 50)) === 0 || S5.n === target) S5.paths.forEach((pth, k) => pth.push([S5.n, S5.sums[k] / S5.n]));
  }
}
function reset5() { S5.R.reseed(5); S5.n = 0; S5.sums = new Array(S5.K).fill(0); S5.paths = Array.from({ length: S5.K }, () => []); grow5(30); }
const LX5 = [[0, "1"], [1, "10"], [2, "100"], [3, "1000"], [Math.log10(5000), "5000"]];
const F5 = fig("cv5", w => H(w, 0.5, 320, 420), (ctx, w, h, c) => {
  const D = D5[S5.d], sd = Math.sqrt(D.v);
  const P = new Plot(ctx, c, { l: 50, t: 24, w: w - 64, h: h - 64 }, [0, Math.log10(S5.NMAX)], D.yr);
  P.axes({ xt: LX5, yt: niceTicks(D.yr[0], D.yr[1], 5), xlabel: tr("sample 수 n (log 눈금)", "number of samples n (log scale)"), ylabel: "running mean" });
  P.clip(() => alpha(ctx, 0.16, () => { ctx.fillStyle = c.ok; ctx.fillRect(P.b.l, P.Y(D.mu + S5.eps), P.b.w, P.Y(D.mu - S5.eps) - P.Y(D.mu + S5.eps)); }));
  P.hline(D.mu, { color: "ok", dash: null, lw: 1.8 });
  [1, -1].forEach(sg => P.curve(lx => D.mu + sg * 2 * sd / Math.sqrt(Math.pow(10, lx)), 0, Math.log10(S5.NMAX), { color: "sig", lw: 1.6, dash: [6, 4] }));
  P.clip(() => alpha(ctx, 0.55, () => S5.paths.forEach(pth => line(ctx, pth.map(q => [P.X(Math.log10(q[0])), P.Y(q[1])]), c.miss, 1.3))));
  const lx = Math.log10(Math.max(1, S5.n));
  S5.sums.forEach(s => { const m = s / S5.n, out = Math.abs(m - D.mu) >= S5.eps; P.clip(() => dot(ctx, P.X(lx), P.Y(m), 3.2, out ? c.fa : c.miss)); });
  legend2(P, c, [["miss", tr("running mean 20개 (빨간 점 = 띠 밖)", "20 running means (red dot = outside the band)"), "line"], ["ok", "μ ± ε", "box"], ["sig", "μ ± 2σ/√n", "dash"]], "tr", { size: 11 });
});
function read5() {
  const D = D5[S5.d], n = S5.n, out = S5.sums.filter(s => Math.abs(s / n - D.mu) >= S5.eps).length;
  const ch = D.v / (n * S5.eps * S5.eps), ga = 2 * Num.Q(S5.eps * Math.sqrt(n) / Math.sqrt(D.v));
  $("r5").textContent = tr(`n = ${n.toLocaleString()}: 20개 중 ${out}개 (${fx(out / 20 * 100, 0)}%)가 |running mean − μ| ≥ ε = ${S5.eps} · Chebyshev bound σ²/(nε²) = ${ch >= 1 ? "≥ 1" : fx(ch, 4)} · Gaussian approximation 2Q(ε√n/σ) = ${f4(ga)}`,
    `n = ${n.toLocaleString()}: ${out} of 20 (${fx(out / 20 * 100, 0)}%) have |running mean − μ| ≥ ε = ${S5.eps} · Chebyshev bound σ²/(nε²) = ${ch >= 1 ? "≥ 1" : fx(ch, 4)} · Gaussian approximation 2Q(ε√n/σ) = ${f4(ga)}`);
}
function sync5() { const e = D5[S5.d].er, el = $("i5e"); el.min = e[0]; el.max = e[1]; el.step = e[2]; S5.eps = e[3]; el.value = e[3]; $("o5e").textContent = fx(e[3], 3); }
bindSeg("i5d", v => { S5.d = v; sync5(); reset5(); read5(); F5.repaint(); });
bindRange("i5e", "o5e", v => fx(v, 3), v => { S5.eps = v; read5(); F5.repaint(); });
anim({ play: "b5p", once: "b5o", reset: "b5r", target: "cv5",
  step: (dt, once) => { grow5(once ? S5.n + 10 : Math.max(S5.n + 1, Math.ceil(S5.n * 1.045))); read5(); return S5.n < S5.NMAX; },
  onReset: () => { reset5(); read5(); }, draw: () => F5.repaint() });
$("b5p").addEventListener("click", () => { if (S5.n >= S5.NMAX) { reset5(); read5(); } });
sync5(); reset5(); read5();

/* ---------- §6 CLT: standardize한 합의 histogram (움직임) / §6 CLT: histogram of the standardized sum (animated) ---------- */
const D6 = {
  unif: { draw: R => R.u(), mu: 0.5, sd: Math.sqrt(1 / 12), ko: "uniform", en: "uniform" },
  expo: { draw: R => R.expo(1), mu: 1, sd: 1, ko: "exponential", en: "exponential" },
  cos: { draw: R => Math.cos(2 * Math.PI * R.u()), mu: 0, sd: Math.SQRT1_2, ko: "random phase cos", en: "random-phase cos" }
};
const S6 = { d: "unif", n: 2, R: rng(6), cnt: new Array(40).fill(0), N: 0, over: 0, ex: null };
// 이 n에서의 정확한 PDF와 P(Z > 2) / the exact PDF and P(Z > 2) at this n
function exact6() {
  const D = D6[S6.d], n = S6.n, sn = D.sd * Math.sqrt(n), m = n * D.mu;
  if (S6.d === "expo") return { f: z => { const s = m + z * sn; return s <= 0 ? 0 : sn * Math.exp((n - 1) * Math.log(s) - s - Num.lgamma(n)); }, tail: Num.gammaQ(n, m + 2 * sn) };
  const h = S6.d === "unif" ? 1 / 50 : 1 / 50, x0 = S6.d === "unif" ? 0 : -1;
  const base = S6.d === "unif" ? new Array(50).fill(1 / 50) : Array.from({ length: 100 }, (_, i) => (Math.asin(-1 + (i + 1) * h) - Math.asin(-1 + i * h)) / Math.PI);
  let p = base.slice(); for (let k = 1; k < n; k++) p = convP(p, base);
  const at = i => n * x0 + (i + n / 2) * h, thr = m + 2 * sn;
  let tail = 0; p.forEach((v, i) => { if (at(i) > thr) tail += v; });
  if (S6.d === "unif" && n <= 20) tail = 1 - ihCdf(thr, n);
  return { f: z => { const i = Math.round((m + z * sn - n * x0) / h - n / 2); return i < 0 || i >= p.length ? 0 : sn * p[i] / h; }, tail };
}
function clear6() { S6.cnt.fill(0); S6.N = 0; S6.over = 0; S6.R.reseed(6); S6.ex = exact6(); }
function sample6(m) {
  const D = D6[S6.d], n = S6.n, sn = D.sd * Math.sqrt(n);
  for (let j = 0; j < m; j++) { let s = 0; for (let k = 0; k < n; k++) s += D.draw(S6.R); const z = (s - n * D.mu) / sn, b = Math.floor((z + 4) / 0.2); if (b >= 0 && b < 40) S6.cnt[b]++; S6.N++; if (z > 2) S6.over++; }
}
const F6 = fig("cv6", w => H(w, 0.52, 320, 420), (ctx, w, h, c) => {
  const E = S6.ex, dens = S6.cnt.map(v => (S6.N ? v / (S6.N * 0.2) : 0));
  let emax = 0; for (let i = 0; i <= 160; i++) emax = Math.max(emax, E.f(-4 + i * 0.05));
  const ym = clamp(Math.max(0.5, ...dens, emax) * 1.12, 0.5, 1.25);
  const P = new Plot(ctx, c, { l: 50, t: 24, w: w - 64, h: h - 64 }, [-4, 4], [0, ym]);
  P.axes({ xt: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yt: niceTicks(0, ym, 4), xlabel: tr("standardize한 합 Z_n = (S_n − nμ)/(σ√n)", "standardized sum Z_n = (S_n − nμ)/(σ√n)"), ylabel: "density" });
  if (S6.N) P.hist(Stat.edges(-4, 4, 40), dens, { color: "miss", alpha: 0.6 });
  P.area(z => gpdf(z, 0, 1), 2, 4, { color: "fa", alpha: 0.12 });
  P.curve(z => gpdf(z, 0, 1), -4, 4, { color: "sig", lw: 2.4 });
  P.curve(E.f, -4, 4, { color: "vio", lw: 2, dash: [5, 4], n: 600 });
  P.vline(2, { color: "fa", dash: [3, 3], lw: 1.2 });
  legend2(P, c, [["miss", tr(`simulation (${S6.N.toLocaleString()}개)`, `simulation (${S6.N.toLocaleString()} sums)`), "box"], ["sig", "N(0, 1)", "line"], ["vio", tr(`n = ${S6.n}에서의 정확한 PDF`, `exact PDF at n = ${S6.n}`), "dash"]], "tl", { size: 11 });
});
function read6() {
  const D = D6[S6.d], E = S6.ex, nm = tr(D.ko, D.en);
  $("r6").textContent = tr(`n = ${S6.n} (${nm}): 정확한 P(Z > 2) ${eqs(E.tail)} ${fx(E.tail, 4)}, Gaussian Q(2) ${eqs(Num.Q(2))} ${fx(Num.Q(2), 4)}` + (S6.N ? `\nsimulation: 합 ${S6.N.toLocaleString()}개 중 Z > 2의 비율 ${fx(S6.over / S6.N, 4)}` : "\n'▶ 재생'을 누르면 합을 뽑아 histogram을 쌓습니다."),
    `n = ${S6.n} (${nm}): exact P(Z > 2) ${eqs(E.tail)} ${fx(E.tail, 4)}, Gaussian Q(2) ${eqs(Num.Q(2))} ${fx(Num.Q(2), 4)}` + (S6.N ? `\nsimulation: fraction of the ${S6.N.toLocaleString()} sums with Z > 2 ${eqs(S6.over / S6.N)} ${fx(S6.over / S6.N, 4)}` : "\nPress '▶ Play' to draw sums and pile up the histogram."));
}
bindSeg("i6d", v => { S6.d = v; clear6(); read6(); F6.repaint(); });
bindRange("i6n", "o6n", v => String(v), v => { S6.n = v; clear6(); read6(); F6.repaint(); });
anim({ play: "b6p", reset: "b6r", target: "cv6",
  step: () => { sample6(300); read6(); return S6.N < 200000; },
  onReset: () => { clear6(); read6(); }, draw: () => F6.repaint() });
clear6(); read6();

/* ---------- §6 CLT 유도 띠 (exponential 예) / CLT derivation strip (exponential example) ---------- */
const MZ = (s, n) => { const t = s / Math.sqrt(n); return t >= 1 ? NaN : Math.pow(Math.exp(-t) / (1 - t), n); };
fig("d6a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 30, t: 46, w: w - 40, h: h - 76 }, [-1.6, 4], [0, 1.15]);
  P.axes({ xt: [-1, 0, 1, 2, 3], grid: false });
  P.area(u => (u < -1 ? 0 : Math.exp(-(u + 1))), -1, 4, { color: "sig", alpha: 0.2 });
  P.curve(u => (u < -1 ? 0 : Math.exp(-(u + 1))), -1.6, 4, { color: "sig", lw: 2.4, n: 400 });
  poly2(ctx, [[P.X(0), P.Y(0) - 1], [P.X(0) - 6, P.Y(0) - 13], [P.X(0) + 6, P.Y(0) - 13]], c.vio, null);
  txt(ctx, tr("U = X − 1 (평균 0, variance 1)", "U = X − 1 (mean 0, variance 1)"), P.b.l + P.b.w, P.b.t + 8, { color: c.sig, size: 11, align: "right", w: "700" });
});
fig("d6b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 30, t: 46, w: w - 40, h: h - 76 }, [-1.5, 1.5], [0.8, 3.2]);
  P.axes({ xt: [-1, 0, 1], yt: [[1, "1"], [2, "2"], [3, "3"]], grid: false });
  [[1, "miss", [2, 3]], [4, "vio", [6, 4]], [16, "vio", null]].forEach(([n, k, d]) => P.curve(s => MZ(s, n), -1.5, 1.5, { color: k, lw: 2.2, dash: d, n: 400 }));
  txt(ctx, "n = 1", P.X(0.6), P.Y(2.9), { color: c.miss, size: 11, w: "700", align: "right" });
  txt(ctx, "n = 4, 16", P.X(-1.45), P.Y(2.95), { color: c.vio, size: 11, w: "700" });
});
fig("d6c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 30, t: 46, w: w - 40, h: h - 76 }, [-1.5, 1.5], [0.8, 3.2]);
  P.axes({ xt: [-1, 0, 1], yt: [[1, "1"], [2, "2"], [3, "3"]], grid: false });
  P.curve(s => Math.exp(s * s / 2), -1.5, 1.5, { color: "sig", lw: 4.5 });
  [[16, [6, 4]], [64, null]].forEach(([n, d]) => P.curve(s => MZ(s, n), -1.5, 1.5, { color: "vio", lw: 1.8, dash: d, n: 400 }));
  txt(ctx, "exp(t²/2)", P.X(0), P.Y(2.9), { color: c.sig, size: 12, w: "700", align: "center" });
  txt(ctx, "n = 16, 64", P.X(1.45), P.Y(1.15), { color: c.vio, size: 11, w: "700", align: "right" });
});

/* ---------- §7 bit error 수: Gaussian approximation과 tail (slider) / §7 bit-error counts: the Gaussian approximation and its tail (sliders) ---------- */
const N7 = 10000, S7 = { m: 10, t: 20, log: false };
function data7() {
  const p = S7.m / N7, mu = S7.m, sd = Math.sqrt(N7 * p * (1 - p)), B = Dist.binom(N7, p);
  const k0 = Math.max(0, Math.floor(mu - 5 * sd)), k1 = Math.ceil(mu + 9 * sd + 6), ks = [], pm = [];
  for (let k = k0; k <= k1; k++) { ks.push(k); pm.push(B.pmf(k)); }
  let tail = 0; for (let k = S7.t + 1; k <= N7; k++) { const v = B.pmf(k); tail += v; if (k > mu + 10 && v < tail * 1e-14) break; }
  return { p, mu, sd, ks, pm, tail, z: (S7.t + 0.5 - mu) / sd, clt: Num.Q((S7.t + 0.5 - mu) / sd), pois: Num.gammaP(S7.t + 1, mu) };
}
const F7 = fig("cv7", w => H(w, 0.5, 320, 420), (ctx, w, h, c) => {
  const T = data7(), lo = S7.log ? Math.max(-12, Math.floor(Math.log10(Math.min(...T.pm.filter(v => v > 0))))) : 0;
  const yr = S7.log ? [lo, Math.log10(Math.max(...T.pm)) + 0.35] : [0, Math.max(...T.pm) * 1.22];
  const P = new Plot(ctx, c, { l: 54, t: 24, w: w - 68, h: h - 64 }, [T.ks[0] - 0.8, T.ks[T.ks.length - 1] + 0.8], yr);
  const yt = S7.log ? niceTicks(yr[0], yr[1], 6).filter(v => Number.isInteger(v)).map(v => [v, v === 0 ? "1" : "10" + (v < 0 ? "⁻" : "") + String(Math.abs(v)).split("").map(ch => SUP[+ch]).join("")]) : niceTicks(0, yr[1], 4);
  P.axes({ xt: niceTicks(T.ks[0], T.ks[T.ks.length - 1], 8), yt, xlabel: tr("packet 안 bit error 수 X (n = 10,000)", "bit errors in the packet, X (n = 10,000)"), ylabel: S7.log ? "log₁₀ P" : "P(X = k)" });
  const bw = Math.max(1, Math.min(10, (P.X(1) - P.X(0)) * 0.7));
  P.clip(() => T.ks.forEach((k, i) => {
    const v = T.pm[i]; if (!(v > 0)) return; const yv = S7.log ? Math.log10(v) : v, y0 = S7.log ? yr[0] : 0;
    alpha(ctx, 0.75, () => { ctx.fillStyle = k > S7.t ? c.fa : c.sig; ctx.fillRect(P.X(k) - bw / 2, P.Y(yv), bw, P.Y(y0) - P.Y(yv)); });
  }));
  const g = x => gpdf(x, T.mu, T.sd);
  if (!S7.log) P.area(g, S7.t + 0.5, T.ks[T.ks.length - 1] + 1, { color: "vio", alpha: 0.18 });
  P.curve(x => (S7.log ? Math.log10(Math.max(g(x), 1e-300)) : g(x)), T.ks[0] - 0.8, T.ks[T.ks.length - 1] + 0.8, { color: "vio", lw: 2.4, n: 500 });
  P.vline(S7.t + 0.5, { color: "fa", dash: [5, 3], lw: 1.6 });
  legend2(P, c, [["sig", tr("binomial PMF (정확)", "binomial PMF (exact)"), "box"], ["fa", tr(`tail X > ${S7.t}`, `tail X > ${S7.t}`), "box"], ["vio", "Gaussian approximation N(np, np(1 − p))", "line"]], "tr", { size: 11 });
});
function read7() {
  const T = data7();
  $("r7").textContent = tr(`np = ${S7.m} (p ${eqs(T.p)} ${fx(T.p, 4)}), σ ${eqs(T.sd)} ${fx(T.sd, 4)}, t = ${S7.t}: 정확한 P(X > ${S7.t}) ≈ ${sciX(T.tail)}\nCLT Q((t + 0.5 − np)/σ) ≈ Q(${fx(T.z, 4)}) ≈ ${sciX(T.clt)} → 정확한 값 / CLT = ${fx(T.tail / T.clt, 2)} · Poisson(${S7.m}) ${sciX(T.pois)}`,
    `np = ${S7.m} (p ${eqs(T.p)} ${fx(T.p, 4)}), σ ${eqs(T.sd)} ${fx(T.sd, 4)}, t = ${S7.t}: exact P(X > ${S7.t}) ≈ ${sciX(T.tail)}\nCLT Q((t + 0.5 − np)/σ) ≈ Q(${fx(T.z, 4)}) ≈ ${sciX(T.clt)} → exact / CLT = ${fx(T.tail / T.clt, 2)} · Poisson(${S7.m}) ${sciX(T.pois)}`);
}
function sync7() {
  const sd = Math.sqrt(S7.m * (1 - S7.m / N7)), lo = Math.ceil(S7.m), hi = Math.ceil(S7.m + 8 * sd), el = $("i7t");
  el.min = lo; el.max = hi; if (S7.t < lo || S7.t > hi) S7.t = Math.round(S7.m + 3 * sd); el.value = S7.t; $("o7t").textContent = String(S7.t);
}
bindSeg("i7y", v => { S7.log = v === "log"; F7.repaint(); });
bindRange("i7m", "o7m", v => String(v), v => { S7.m = v; sync7(); read7(); F7.repaint(); });
bindRange("i7t", "o7t", v => String(v), v => { S7.t = v; read7(); F7.repaint(); });
sync7(); read7();

/* ---------- §8 N번 평균과 SNR (움직임) / §8 averaging N readings and the SNR (animated) ---------- */
const NS8 = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
const S8 = { i: 6, A: 0.2, sg: 1, R: rng(8), blocks: [], made: 0, t: 0 };
function block8() {
  const N = NS8[S8.i], raw = S8.A + S8.sg * S8.R.norm(); let s = raw;
  for (let j = 1; j < N; j++) s += S8.A + S8.sg * S8.R.norm();
  S8.blocks.push([raw, s / N]); S8.made++; if (S8.blocks.length > 2000) S8.blocks.shift();
}
function reset8() { S8.R.reseed(8 + S8.i); S8.blocks = []; S8.made = 0; for (let k = 0; k < 40; k++) block8(); }
const measured8 = () => { const a = S8.blocks.map(b => b[1]); return a.length >= 10 ? 10 * Math.log10(S8.A ** 2 / Stat.var(a)) : null; };
const F8 = fig("cv8", w => H(w, 0.62, 380, 480), (ctx, w, h, c) => {
  const N = NS8[S8.i], h0 = Math.round(h * 0.55), vis = S8.blocks.slice(-60), sdN = S8.sg / Math.sqrt(N);
  const P = new Plot(ctx, c, { l: 50, t: 24, w: w - 64, h: h0 - 54 }, [0, 61], [w < 640 ? -6.2 : -3.4, 3.8]);
  P.axes({ xt: [1, 10, 20, 30, 40, 50, 60], yt: [-3, -2, -1, 0, 1, 2, 3], xlabel: tr("평균값 번호 (최근 60개)", "average number (last 60)"), ylabel: "V" });
  P.hline(S8.A + sdN, { color: "sig", dash: [5, 4], lw: 1.4 }); P.hline(S8.A - sdN, { color: "sig", dash: [5, 4], lw: 1.4 });
  P.pts(vis.map((b, i) => [i + 1, b[0]]), { color: "miss", r: 2.4, alpha: 0.6 });
  P.hline(S8.A, { color: "ok", dash: null, lw: 2.2 });
  P.pts(vis.map((b, i) => [i + 1, b[1]]), { color: "vio", r: 3.6, alpha: 0.95 });
  legend2(P, c, [["miss", tr("측정값 하나", "single reading"), "dot"], ["vio", tr(`측정값 ${N}개의 평균`, `average of ${N} readings`), "dot"], ["ok", tr("참 DC level 0.2 V", "true DC level 0.2 V"), "line"], ["sig", "0.2 ± σ/√N", "dash"]], "bl", { size: 11 });
  // 아래: N에 따른 SNR (dB) / bottom: SNR (dB) against N
  const Q = new Plot(ctx, c, { l: 50, t: h0 + 26, w: w - 64, h: h - h0 - 66 }, [-0.15, 4.15], [-17, 25]);
  Q.axes({ xt: [[0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10⁴"]], yt: [-10, 0, 10, 20], xlabel: tr("평균하는 측정 수 N (log 눈금)", "readings averaged, N (log scale)"), ylabel: "SNR (dB)" });
  Q.hline(0, { color: "muted", dash: [2, 3], lw: 1 });
  Q.curve(lx => 10 * Math.log10(0.04 * Math.pow(10, lx)), -0.15, 4.15, { color: "sig", lw: 2.4 });
  const lx = Math.log10(N), th = 10 * Math.log10(0.04 * N), ms = measured8();
  Q.vline(lx, { color: "muted", dash: [3, 3], lw: 1.1 });
  dot(ctx, Q.X(lx), Q.Y(th), 6, c.vio);
  if (ms !== null) dot(ctx, Q.X(lx) + 9, Q.Y(clamp(ms, -17, 25)), 5, c.miss, c.ink);
  legend2(Q, c, [["sig", tr("이론 10 log₁₀(0.04 N)", "theory 10 log₁₀(0.04 N)"), "line"], ["vio", tr("지금 N", "current N"), "dot"], ["miss", tr("평균값들로 잰 SNR", "SNR measured from the averages"), "dot"]], "tl", { size: 11 });
});
function read8() {
  const N = NS8[S8.i], snr = 0.04 * N, ms = measured8();
  $("r8").textContent = tr(`N = ${N.toLocaleString()}: 평균의 noise standard deviation σ/√N ${eqs(1 / Math.sqrt(N))} ${fx(1 / Math.sqrt(N), 4)} V, SNR = 0.04 × ${N.toLocaleString()} ${eqs(snr)} ${fx(snr, 4)} (${fx(10 * Math.log10(snr), 2)} dB), gain +${fx(10 * Math.log10(N), 2)} dB` + (ms !== null ? `\n평균값 ${S8.blocks.length}개로 잰 SNR: ${fx(ms, 2)} dB` : ""),
    `N = ${N.toLocaleString()}: noise standard deviation of the average σ/√N ${eqs(1 / Math.sqrt(N))} ${fx(1 / Math.sqrt(N), 4)} V, SNR = 0.04 × ${N.toLocaleString()} ${eqs(snr)} ${fx(snr, 4)} (${fx(10 * Math.log10(snr), 2)} dB), gain +${fx(10 * Math.log10(N), 2)} dB` + (ms !== null ? `\nSNR measured from ${S8.blocks.length} averages: ${fx(ms, 2)} dB` : ""));
}
bindRange("i8n", "o8n", v => NS8[v].toLocaleString(), v => { S8.i = v; reset8(); read8(); F8.repaint(); });
anim({ play: "b8p", reset: "b8r", target: "cv8",
  step: dt => { S8.t += dt; if (S8.t > 0.12) { S8.t = 0; block8(); read8(); } return S8.made < 2000; },
  onReset: () => { reset8(); read8(); }, draw: () => F8.repaint() });
reset8(); read8();
