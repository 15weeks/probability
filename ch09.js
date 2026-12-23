/* 9장 RV의 함수와 MGF: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 9, functions of a random variable and MGFs: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation = 주황 (c.miss), 구하는 넓이·고른 값 = 초록 (c.ok), level y·음수 넓이 = 빨강 (c.fa),
   평균·moment·tangent line = 보라 (c.vio) / theory blue, simulation orange, the area or value being computed green,
   the level y and negative areas red, means, moments and tangent lines violet.
   이 장에서만 쓰는 도움 함수 (phi, gpdf, leg, strip, dragArea 등)는 이 파일 안에 둔다 / chapter-only helpers (phi, gpdf, leg, strip, dragArea …) live in this file */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const SQ2PI = 2.5066282746310002, R3 = Math.sqrt(3);
const phi = z => Math.exp(-0.5 * z * z) / SQ2PI;                // standard normal PDF φ
const gpdf = (x, m, s) => phi((x - m) / s) / s;                  // N(m, s²) PDF
const tn = (v, d) => fx(v, d).replace(/−/g, "-");                // KaTeX에 넣는 숫자 (ASCII 빼기) / numbers for KaTeX (ASCII minus)
const SUPS = { "-": "⁻", "−": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sup = n => String(n).split("").map(ch => SUPS[ch] ?? ch).join("");
// log 축: 눈금 글자는 sans 글꼴로 따로 (mono에는 위첨자 글리프가 없음) / log axis: tick labels drawn in the sans font (mono lacks superscripts)
function logAxes(P, ctx, c, o, ticks) {
  P.axes({ ...o, yt: ticks.map(([v]) => [v, ""]) });
  ticks.forEach(([v, s]) => txt(ctx, s, P.b.l - 5, P.Y(v) + 4, { color: c.muted, align: "right", size: 10.5 }));
}
// 범례: items = [[색 key, 글, "line" | "dash" | "dot2" | "dot" | "box"], …] / legend items
function leg(ctx, c, items, x, y) {
  alpha(ctx, 0.85, () => { ctx.fillStyle = c.bg; ctx.fillRect(x - 5, y - 14, legW(ctx, items) + 8, items.length * 17 + 4); });   // 옅은 바탕 / light backing
  items.forEach(([k, s, kind], i) => {
    const yy = y + i * 17, colr = c[k] || k;
    if (kind === "line" || kind === "dash" || kind === "dot2") line(ctx, [[x, yy - 4], [x + 18, yy - 4]], colr, 2.4, kind === "dash" ? [5, 3] : kind === "dot2" ? [2, 3] : null);
    else if (kind === "dot") dot(ctx, x + 9, yy - 4, 4.5, colr);
    else alpha(ctx, 0.7, () => { ctx.fillStyle = colr; ctx.fillRect(x + 2, yy - 9, 14, 10); });
    txt(ctx, s, x + 24, yy, { color: c.ink, size: 11.5 });
  });
}
function legW(ctx, items) { return 26 + Math.max(...items.map(it => txtW(ctx, it[1], { size: 11.5 }))); }
// 유도 띠의 작은 그림: 왼쪽 위 40×40은 비운다 (번호 자리) / a small strip plot; the top-left 40×40 stays empty (step badge)
function strip(id, xr, yr, paint) {
  return fig(id, HS, (ctx, w, h, c) => {
    const P = new Plot(ctx, c, { l: 12, t: 40, w: w - 24, h: h - 40 - 24 }, xr, yr);
    paint(P, ctx, w, h, c);
  });
}
// 띠 그림의 아래 축과 눈금 / bottom axis and ticks of a strip plot
function stripAxis(P, ctx, c, ticks) {
  const y0 = P.b.t + P.b.h;
  line(ctx, [[P.b.l, y0], [P.b.l + P.b.w, y0]], c.muted, 1);
  ticks.forEach(([v, s]) => { const x = P.X(v); line(ctx, [[x, y0], [x, y0 + 4]], c.muted, 1); txt(ctx, s, x, y0 + 16, { color: c.muted, size: 10.5, align: "center", mono: /^[−\-0-9.]+$/.test(s) }); });
}
// 그림 위에서 누르고 끌기 (합성 event의 setPointerCapture 실패도 견딤) / press-and-drag on a figure (survives a failing setPointerCapture on synthetic events)
function dragArea(f, inside, move) {
  const cv = f.cv; let on = false;
  const pos = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  cv.addEventListener("pointerdown", ev => {
    const [x, y] = pos(ev); if (!inside(x, y)) return;
    on = true; try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 합성 event에서는 실패할 수 있음 / may fail for synthetic events */ }
    move(x, y); ev.preventDefault();
  });
  cv.addEventListener("pointermove", ev => { if (on) { const [x, y] = pos(ev); move(x, y); } });
  const off = () => { on = false; };
  cv.addEventListener("pointerup", off); cv.addEventListener("pointercancel", off);
  cv.style.touchAction = "pan-y";
}

/* ---------- §1 discrete Y = g(X): y마다 확률 모으기 / discrete Y = g(X): collecting probabilities per y ---------- */
const PX1 = [1, 6, 15, 20, 15, 6, 1], XS1 = [-3, -2, -1, 0, 1, 2, 3];   // p_X(x) × 64, x = −3 … 3
const G1 = {
  sq: { g: x => x * x, ys: [0, 1, 4, 9], yr: [-0.9, 9.9], y0: 1, lab: "X²" },
  abs: { g: x => Math.abs(x), ys: [0, 1, 2, 3], yr: [-0.6, 3.6], y0: 1, lab: "|X|" },
  sign: { g: x => Math.sign(x), ys: [-1, 0, 1], yr: [-1.7, 1.7], y0: 1, lab: "sign(X)" },
  clip: { g: x => clamp(x, -2, 2), ys: [-2, -1, 0, 1, 2], yr: [-2.7, 2.7], y0: 2, lab: "clip(X, ±2)" }
};
const S1 = { g: "sq", y: 1, B: null };
const pY1 = y => XS1.reduce((a, x, i) => a + (G1[S1.g].g(x) === y ? PX1[i] : 0), 0);   // × 1/64
const F1 = fig("cv1", w => H(w, 0.6, 360, 450), (ctx, w, h, c) => {
  const G = G1[S1.g], ht = Math.round(h * 0.29), gap = Math.round(h * 0.21);
  const T = new Plot(ctx, c, { l: 46, t: 30, w: w - 62, h: ht }, [-3.7, 3.7], [0, 0.36]);
  const B = new Plot(ctx, c, { l: 46, t: 30 + ht + gap, w: w - 62, h: ht }, G.yr, [0, 0.56]); S1.B = B;
  const feeds = new Set(XS1.filter(x => G.g(x) === S1.y)), bwT = 0.56, bwB = 0.56 * (G.yr[1] - G.yr[0]) / 7.4;
  txt(ctx, tr("X의 PMF p_X(x)", "PMF of X, p_X(x)"), 46, 18, { color: c.ink, size: 12.5, w: "600" });
  line(ctx, [[T.b.l, T.Y(0)], [T.b.l + T.b.w, T.Y(0)]], c.muted, 1);
  XS1.forEach((x, i) => {
    const on = feeds.has(x), v = PX1[i] / 64;
    T.bars([x], [v], { color: on ? "ok" : "sig", w: bwT, alpha: on ? 0.85 : 0.6 });
    txt(ctx, `${PX1[i]}/64`, T.X(x), T.Y(v) - 5, { color: on ? c.ok : c.muted, size: 10.5, align: "center", w: on ? "700" : "400" });
    txt(ctx, fx(x, 0), T.X(x), T.Y(0) + 14, { color: c.ink, size: 11.5, align: "center", mono: true });
  });
  // 선: x에서 g(x)로 / lines from x to g(x)
  const y0 = T.Y(0) + 22, y1 = B.b.t - 4;
  XS1.forEach(x => {
    const on = feeds.has(x), xs = T.X(x), xe = B.X(G.g(x)), ym = (y0 + y1) / 2;
    ctx.save(); ctx.strokeStyle = on ? c.ok : c.muted; ctx.globalAlpha = on ? 1 : 0.55; ctx.lineWidth = on ? 2.4 : 1.3;
    ctx.beginPath(); ctx.moveTo(xs, y0); ctx.bezierCurveTo(xs, ym, xe, ym, xe, y1 - 7); ctx.stroke(); ctx.restore();
    arrow(ctx, xe, y1 - 9, xe, y1, on ? c.ok : c.muted, on ? 2.2 : 1.2, 7);
  });
  line(ctx, [[B.b.l, B.Y(0)], [B.b.l + B.b.w, B.Y(0)]], c.muted, 1);
  G.ys.forEach(y => {
    const k = pY1(y), v = k / 64, on = y === S1.y;
    B.bars([y], [v], { color: on ? "ok" : "sig", w: bwB, alpha: on ? 0.85 : 0.6 });
    txt(ctx, `${k}/64`, B.X(y), B.Y(v) - 5, { color: on ? c.ok : c.muted, size: 10.5, align: "center", w: on ? "700" : "400" });
    txt(ctx, fx(y, 0), B.X(y), B.Y(0) + 14, { color: c.ink, size: 11.5, align: "center", mono: true });
  });
  txt(ctx, tr(`Y = ${G.lab}의 PMF p_Y(y) (막대를 누르세요)`, `PMF of Y = ${G.lab}, p_Y(y) (click a bar)`), 46, B.Y(0) + 34, { color: c.ink, size: 12.5, w: "600" });
});
// 넷째 자리에서 정확하면 '=', 아니면 '≈' / '=' when exact at 4 decimals, otherwise '≈'
const eqs = v => (Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-9 ? "=" : "≈");
function read1() {
  const G = G1[S1.g], feeds = XS1.filter(x => G.g(x) === S1.y), k = pY1(S1.y), ey = XS1.reduce((a, x, i) => a + G.g(x) * PX1[i], 0);
  const sumP = feeds.map(x => `P(X = ${fx(x, 0)})`).join(" + "), sumV = feeds.map(x => `${PX1[x + 3]}/64`).join(" + ");
  $("r1").textContent = tr(`y = ${fx(S1.y, 0)}로 가는 x: {${feeds.map(x => fx(x, 0)).join(", ")}} → P(Y = ${fx(S1.y, 0)}) = ${sumP} = ${sumV} = ${k}/64 ${eqs(k / 64)} ${fx(k / 64, 4)} · E[Y] = Σ g(x) p_X(x) = ${ey}/64 ${eqs(ey / 64)} ${fx(ey / 64, 4)}`,
    `x landing on y = ${fx(S1.y, 0)}: {${feeds.map(x => fx(x, 0)).join(", ")}} → P(Y = ${fx(S1.y, 0)}) = ${sumP} = ${sumV} = ${k}/64 ${eqs(k / 64)} ${fx(k / 64, 4)} · E[Y] = Σ g(x) p_X(x) = ${ey}/64 ${eqs(ey / 64)} ${fx(ey / 64, 4)}`);
}
F1.cv.addEventListener("pointerdown", ev => {
  const B = S1.B; if (!B) return;
  const r = F1.cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  if (y < B.b.t - 12 || y > B.b.t + B.b.h + 22) return;
  const G = G1[S1.g], best = G.ys.reduce((b, v) => (Math.abs(B.X(v) - x) < Math.abs(B.X(b) - x) ? v : b), G.ys[0]);
  if (Math.abs(B.X(best) - x) > 44) return;
  S1.y = best; read1(); F1.repaint();
});
bindSeg("i1g", v => { S1.g = v; S1.y = G1[v].y0; read1(); F1.repaint(); });
read1(); F1.repaint();

/* ---------- §2 CDF 방법: {Y ≤ y}를 x 축으로 되돌리기 / the CDF method: pulling {Y ≤ y} back to the x-axis ---------- */
const G2 = {
  exp: { g: Math.exp, yr: [0, 6.3], lo: 0.05, hi: 6, y0: 2, set: y => [-Infinity, Math.log(y)], F: y => Num.Phi(Math.log(y)), lab: "exp(X)" },
  lin: { g: x => 1 - 2 * x, yr: [-5.6, 7.6], lo: -5, hi: 7, y0: 2, set: y => [(1 - y) / 2, Infinity], F: y => Num.Phi((y - 1) / 2), lab: "1 − 2X" },
  sq: { g: x => x * x, yr: [-0.3, 9.4], lo: 0.05, hi: 9, y0: 1, set: y => [-Math.sqrt(y), Math.sqrt(y)], F: y => 2 * Num.Phi(Math.sqrt(y)) - 1, lab: "X²" }
};
const S2 = { g: "exp", y: 2 };
const F2 = fig("cv2", w => (w >= 700 ? H(w, 0.5, 350, 440) : H(w, 1.45, 640, 780)), (ctx, w, h, c) => {
  const G = G2[S2.g], y = S2.y, [a, b] = G.set(y), A = Math.max(a, -3), B = Math.min(b, 3), wide = w >= 700;
  let bg, bf, bF;
  if (wide) { const lw = Math.round(w * 0.57); bg = { x: 0, y: 0, w: lw, h: h * 0.56 }; bf = { x: 0, y: h * 0.56, w: lw, h: h * 0.44 }; bF = { x: lw + 18, y: 0, w: w - lw - 18, h }; }
  else { bg = { x: 0, y: 0, w, h: h * 0.37 }; bf = { x: 0, y: h * 0.37, w, h: h * 0.27 }; bF = { x: 0, y: h * 0.64, w, h: h * 0.36 }; }
  // g의 곡선과 level y / the curve of g and the level y
  const P = new Plot(ctx, c, { l: bg.x + 44, t: bg.y + 28, w: bg.w - 56, h: bg.h - 50 }, [-3, 3], G.yr);
  P.axes({ xt: [-3, -2, -1, 0, 1, 2, 3], yt: niceTicks(G.yr[0], G.yr[1], 4) });
  txt(ctx, tr(`Y = ${G.lab}: level y 아래의 곡선 부분 (초록)`, `Y = ${G.lab}: the part of the curve below level y (green)`), bg.x + 6, bg.y + 16, { color: c.ink, size: 12.5, w: "600" });
  P.curve(G.g, -3, 3, { color: "sig", lw: 2.4 });
  if (B > A) { P.curve(G.g, A, B, { color: "ok", lw: 4.5 }); line(ctx, [[P.X(A), P.b.t + P.b.h], [P.X(B), P.b.t + P.b.h]], c.ok, 6); }
  [a, b].forEach(e => { if (isFinite(e) && e > -3 && e < 3) line(ctx, [[P.X(e), P.Y(G.g(e))], [P.X(e), P.b.t + P.b.h]], c.ok, 1.4, [4, 3]); });
  P.hline(y, { color: "fa", dash: [5, 4], lw: 1.8 });
  txt(ctx, `y = ${fx(y, 2)}`, P.b.l + 6, P.Y(y) - 6, { color: c.fa, size: 11.5, w: "700", halo: c.bg });
  // X의 PDF와 그 x 집합의 넓이 / the PDF of X and the area of the x-set
  const Q = new Plot(ctx, c, { l: bf.x + 44, t: bf.y + 22, w: bf.w - 56, h: bf.h - 54 }, [-3, 3], [0, 0.46]);
  Q.axes({ xt: [-3, -2, -1, 0, 1, 2, 3], yt: [0, 0.2, 0.4], xlabel: "x" });
  if (B > A) Q.area(phi, A, B, { color: "ok", alpha: 0.45 });
  Q.curve(phi, -3, 3, { color: "sig", lw: 2.2 });
  const Fy = G.F(y);
  txt(ctx, `X ~ N(0, 1): ${tr("초록 넓이", "green area")} = ${fx(Fy, 4)}`, Q.b.l + 6, Q.b.t + 12, { color: c.ok, size: 12, w: "700", halo: c.bg });
  // F_Y(y)
  const R = new Plot(ctx, c, { l: bF.x + 46, t: bF.y + 28, w: bF.w - 58, h: bF.h - 70 }, [G.lo, G.hi], [0, 1.05]);
  R.axes({ xt: niceTicks(G.lo, G.hi, 5), yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "y" });
  txt(ctx, tr("F_Y(y) = P(Y ≤ y) = 초록 넓이", "F_Y(y) = P(Y ≤ y) = the green area"), bF.x + 6, bF.y + 16, { color: c.ink, size: 12.5, w: "600" });
  R.curve(G.F, G.lo, G.hi, { color: "sig", lw: 2.4, n: 300 });
  line(ctx, [[R.b.l, R.Y(Fy)], [R.X(y), R.Y(Fy)]], c.ok, 1.2, [4, 3]);
  alpha(ctx, 0.85, () => line(ctx, [[R.X(y), R.Y(0)], [R.X(y), R.Y(Fy)]], c.ok, 4));
  dot(ctx, R.X(y), R.Y(Fy), 5.5, c.ok);
});
function read2() {
  const G = G2[S2.g], y = S2.y, Y = tn(y, 2), F = tn(G.F(y), 4);
  let tex;
  if (S2.g === "exp") tex = `\\{Y \\le ${Y}\\} = \\{X \\le \\ln ${Y} = ${tn(Math.log(y), 3)}\\} \\Rightarrow F_Y(${Y}) = \\Phi(${tn(Math.log(y), 3)}) = ${F}`;
  else if (S2.g === "lin") tex = `\\{Y \\le ${Y}\\} = \\{X \\ge ${tn((1 - y) / 2, 3)}\\} \\Rightarrow F_Y(${Y}) = 1 - \\Phi(${tn((1 - y) / 2, 3)}) = ${F}`;
  else tex = `\\{Y \\le ${Y}\\} = \\{-${tn(Math.sqrt(y), 3)} \\le X \\le ${tn(Math.sqrt(y), 3)}\\} \\Rightarrow F_Y(${Y}) = 2\\Phi(${tn(Math.sqrt(y), 3)}) - 1 = ${F}`;
  readMix("r2", [{ tex }]);
}
bindSeg("i2g", v => { S2.g = v; const G = G2[v], el = $("i2y"); el.min = G.lo; el.max = G.hi; el.value = G.y0; S2.y = G.y0; $("o2y").textContent = fx(G.y0, 2); read2(); F2.repaint(); });
bindRange("i2y", "o2y", v => fx(v, 2), v => { S2.y = v; read2(); F2.repaint(); });
read2();

/* §2 유도 띠: 증가 함수 g(x) = e^(0.7x), level y = 2 / derivation strip: increasing g(x) = e^(0.7x), level y = 2 */
const GS2 = x => Math.exp(0.7 * x), X02 = Math.log(2) / 0.7, XR2 = [-2.6, 2.6], YR2 = [0, 6.4];
strip("d2a", XR2, YR2, (P, ctx, w, h, c) => {
  stripAxis(P, ctx, c, [[X02, "g⁻¹(y)"]]);
  line(ctx, [[P.X(-2.6), P.b.t + P.b.h], [P.X(X02), P.b.t + P.b.h]], c.ok, 5);
  P.curve(GS2, -2.6, 2.6, { color: "sig", lw: 2.2 }); P.curve(GS2, -2.6, X02, { color: "ok", lw: 4 });
  P.hline(2, { color: "fa", dash: [4, 3] }); line(ctx, [[P.X(X02), P.Y(2)], [P.X(X02), P.b.t + P.b.h]], c.ok, 1.3, [3, 3]);
  P.label(2.55, 2, "y", { color: "fa", dy: -5, align: "right", size: 12, w: "700" });
  P.label(-0.8, 0.9, "X ≤ g⁻¹(y)", { color: "ok", align: "center", size: 11, w: "700" });
});
strip("d2b", XR2, YR2, (P, ctx, w, h, c) => {
  const x1 = X02, x2 = X02 + 0.45, y1 = GS2(x1), y2 = GS2(x2), yb = P.b.t + P.b.h;
  alpha(ctx, 0.28, () => { ctx.fillStyle = c.ok; ctx.fillRect(P.X(x1), P.Y(y2), P.X(x2) - P.X(x1), yb - P.Y(y2)); ctx.fillRect(P.b.l, P.Y(y2), P.X(x2) - P.b.l, P.Y(y1) - P.Y(y2)); });
  stripAxis(P, ctx, c, [[(x1 + x2) / 2, "dx"]]);
  P.curve(GS2, -2.6, 2.6, { color: "sig", lw: 2.2 });
  txt(ctx, "dy = g′(x) dx", P.b.l + 4, (P.Y(y1) + P.Y(y2)) / 2 + 4, { color: c.ok, size: 11, w: "700", halo: c.bg });
});
strip("d2c", XR2, YR2, (P, ctx, w, h, c) => {
  const gd = x => Math.exp(-0.7 * x), x0 = -X02;
  stripAxis(P, ctx, c, [[x0, "g⁻¹(y)"]]);
  line(ctx, [[P.X(x0), P.b.t + P.b.h], [P.X(2.6), P.b.t + P.b.h]], c.ok, 5);
  P.curve(gd, -2.6, 2.6, { color: "sig", lw: 2.2 }); P.curve(gd, x0, 2.6, { color: "ok", lw: 4 });
  P.hline(2, { color: "fa", dash: [4, 3] }); line(ctx, [[P.X(x0), P.Y(2)], [P.X(x0), P.b.t + P.b.h]], c.ok, 1.3, [3, 3]);
  P.label(2.55, 2, "y", { color: "fa", dy: -5, align: "right", size: 12, w: "700" });
  P.label(1.0, 0.9, "X ≥ g⁻¹(y)", { color: "ok", align: "center", size: 11, w: "700" });
});

/* ---------- §3 monotone 함수: sample이 곡선을 지나 density가 늘고 줄어드는 그림 (움직임) / monotone maps: samples through the curve, density stretching (animated) ---------- */
const G3 = {
  tanh: { g: Math.tanh, gi: y => Math.atanh(y), dg: x => 1 - Math.tanh(x) ** 2, yr: [-1.15, 1.15], ok: y => Math.abs(y) < 1, lab: "tanh x" },
  exp: { g: Math.exp, gi: y => Math.log(y), dg: x => Math.exp(x), yr: [0, 5], ok: y => y > 0, lab: "exp x" },
  lin: { g: x => 2 * x + 1, gi: y => (y - 1) / 2, dg: () => 2, yr: [-5.5, 7.5], ok: () => true, lab: "2x + 1" }
};
const NB3 = 46, XR3 = [-3, 3], D3 = 0.12;
const S3 = { g: "tanh", s: 1, R: rng(33), parts: [], hx: new Float64Array(NB3), hy: new Float64Array(NB3), Nx: 0, Ny: 0, x0: 0.8, acc: 0, M: null };
const fY3 = y => { const G = G3[S3.g]; if (!G.ok(y)) return 0; const x = G.gi(y); return gpdf(x, 0, S3.s) / Math.abs(G.dg(x)); };
const binY3 = y => { const [a, b] = G3[S3.g].yr; return Math.floor((y - a) / (b - a) * NB3); };
const binX3 = x => Math.floor((x - XR3[0]) / (XR3[1] - XR3[0]) * NB3);
function reset3() { S3.parts = []; S3.hx.fill(0); S3.hy.fill(0); S3.Nx = 0; S3.Ny = 0; S3.acc = 0; }
function input3(x) { const j = binX3(x); if (j >= 0 && j < NB3) S3.hx[j]++; S3.Nx++; }
function output3(x) { const i = binY3(G3[S3.g].g(x)); if (i >= 0 && i < NB3) S3.hy[i]++; S3.Ny++; }
const F3 = fig("cv3", w => H(w, 0.62, 400, 500), (ctx, w, h, c) => {
  const G = G3[S3.g], Lw = Math.round(clamp(w * 0.22, 92, 200)), Bh = Math.round(h * 0.28);
  const main = { l: Lw + 44, t: 30, w: w - Lw - 44 - 14, h: h - Bh - 30 - 22 };
  const bot = { l: main.l, t: main.t + main.h + 22, w: main.w, h: Bh - 56 };
  const left = { l: 10, t: main.t, w: Lw - 22, h: main.h }, base = left.l + left.w;
  txt(ctx, tr(`X ~ N(0, ${fx(S3.s, 2)}²) → Y = ${G.lab}`, `X ~ N(0, ${fx(S3.s, 2)}²) → Y = ${G.lab}`), main.l, 18, { color: c.ink, size: 12.5, w: "600" });
  // 가운데: g의 곡선 / centre: the curve of g
  const M = new Plot(ctx, c, main, XR3, G.yr); S3.M = M;
  M.axes({ xt: [-3, -2, -1, 0, 1, 2, 3].map(v => [v, ""]), yt: niceTicks(G.yr[0], G.yr[1], 5) });
  const x0 = S3.x0, xa = x0 - D3, xb = x0 + D3, ya = G.g(xa), yb = G.g(xb), yLo = Math.min(ya, yb), yHi = Math.max(ya, yb);
  M.clip(() => alpha(ctx, 0.22, () => {
    ctx.fillStyle = c.ok;
    ctx.fillRect(M.X(xa), M.Y(yHi), M.X(xb) - M.X(xa), main.t + main.h - M.Y(yHi));
    ctx.fillRect(main.l, M.Y(yHi), M.X(xb) - main.l, M.Y(yLo) - M.Y(yHi));
  }));
  M.curve(G.g, XR3[0], XR3[1], { color: "sig", lw: 2.6, n: 300 });
  dot(ctx, M.X(x0), M.Y(G.g(x0)), 5, c.ok);
  txt(ctx, `|g′(x₀)| = ${fx(Math.abs(G.dg(x0)), 3)}`, M.X(x0) + 8, M.Y(G.g(x0)) + (S3.g === "exp" ? -10 : 18), { color: c.ok, size: 12, w: "700", halo: c.bg });
  // 아래: X의 histogram과 f_X / bottom: histogram of X and f_X
  const fxm = 1 / (S3.s * SQ2PI), Bp = new Plot(ctx, c, bot, XR3, [0, fxm * 1.3]);
  Bp.axes({ xt: [-3, -2, -1, 0, 1, 2, 3], yt: [], xlabel: "x" });
  const bwx = (XR3[1] - XR3[0]) / NB3;
  if (S3.Nx) Bp.hist(Stat.edges(XR3[0], XR3[1], NB3), Array.from(S3.hx, v => v / (S3.Nx * bwx)), { color: "miss", alpha: 0.6 });
  Bp.area(x => gpdf(x, 0, S3.s), xa, xb, { color: "ok", alpha: 0.4 });
  Bp.curve(x => gpdf(x, 0, S3.s), XR3[0], XR3[1], { color: "sig", lw: 2.2 });
  txt(ctx, "f_X(x)", bot.l + 4, bot.t + 12, { color: c.sig, size: 11.5, w: "700", halo: c.bg });
  // 왼쪽: Y의 histogram과 f_Y (옆으로 누움) / left: histogram of Y and f_Y (sideways)
  const [ya0, ya1] = G.yr, bwy = (ya1 - ya0) / NB3;
  let dmax = 0;
  for (let i = 0; i <= 240; i++) { const y = ya0 + (ya1 - ya0) * i / 240; if (S3.g === "tanh" && Math.abs(y) > 0.985) continue; if (S3.g === "exp" && y < 0.03) continue; dmax = Math.max(dmax, fY3(y)); }
  if (S3.Ny) S3.hy.forEach(v => { dmax = Math.max(dmax, v / (S3.Ny * bwy)); });
  dmax = clamp(dmax, 0.3, 4) * 1.1;
  const DX = d => base - clamp(d / dmax, 0, 1) * left.w;
  line(ctx, [[base, main.t], [base, main.t + main.h]], c.muted, 1);
  txt(ctx, "f_Y(y)", left.l, main.t - 8, { color: c.sig, size: 11.5, w: "700" });
  if (S3.Ny) alpha(ctx, 0.6, () => { ctx.fillStyle = c.miss; S3.hy.forEach((v, i) => { if (!v) return; const d = v / (S3.Ny * bwy), y0 = M.Y(ya0 + i * bwy), y1 = M.Y(ya0 + (i + 1) * bwy); ctx.fillRect(DX(d), y1 + 0.5, base - DX(d), Math.max(1, y0 - y1 - 1)); }); });
  const ys = []; for (let i = 0; i <= 300; i++) ys.push(ya0 + (ya1 - ya0) * i / 300);
  const band = ys.filter(y => y >= yLo && y <= yHi).map(y => [DX(fY3(y)), M.Y(y)]);
  if (band.length > 1) alpha(ctx, 0.4, () => poly2(ctx, [[base, M.Y(yLo)], ...band, [base, M.Y(yHi)]], c.ok, null));
  ctx.save(); ctx.beginPath(); ctx.rect(left.l - 2, main.t, left.w + 4, main.h); ctx.clip();
  line(ctx, ys.filter(y => G.ok(y)).map(y => [DX(fY3(y)), M.Y(y)]), c.sig, 2.2); ctx.restore();
  // 날아가는 sample / samples in flight
  S3.parts.forEach(p => {
    const gy = clamp(G.g(p.x), ya0, ya1), xs = M.X(clamp(p.x, XR3[0], XR3[1])), yc = M.Y(gy), yStart = bot.t + bot.h;
    let px, py;
    if (p.t < 0.5) { const u = p.t / 0.5; px = xs; py = yStart + (yc - yStart) * u; }
    else { const u = (p.t - 0.5) / 0.5; px = xs + (base - xs) * u; py = yc; }
    dot(ctx, px, py, 3.2, c.miss);
  });
  leg(ctx, c, [["miss", tr("sample, histogram", "samples, histogram"), "box"], ["sig", tr("f_X, f_Y (이론)", "f_X, f_Y (theory)"), "line"], ["ok", "dx → dy", "box"]], main.l + 10, main.t + 14);
});
function read3() {
  const G = G3[S3.g], x0 = S3.x0, y0 = G.g(x0), d = Math.abs(G.dg(x0)), fv = gpdf(x0, 0, S3.s);
  $("r3").textContent = tr(`x₀ = ${fx(x0, 2)} → y₀ = g(x₀) = ${fx(y0, 3)} · |g′(x₀)| = ${fx(d, 4)} · f_Y(y₀) = f_X(x₀)/|g′(x₀)| ≈ ${fx(fv, 4)}/${fx(d, 4)} ≈ ${fx(fv / d, 4)} · Y의 sample ${S3.Ny.toLocaleString()}개`,
    `x₀ = ${fx(x0, 2)} → y₀ = g(x₀) = ${fx(y0, 3)} · |g′(x₀)| = ${fx(d, 4)} · f_Y(y₀) = f_X(x₀)/|g′(x₀)| ≈ ${fx(fv, 4)}/${fx(d, 4)} ≈ ${fx(fv / d, 4)} · ${S3.Ny.toLocaleString()} samples of Y`);
}
bindSeg("i3g", v => { S3.g = v; reset3(); read3(); F3.repaint(); });
bindRange("i3s", "o3s", v => fx(v, 2), v => { S3.s = v; reset3(); read3(); F3.repaint(); });
dragArea(F3, (x, y) => { const M = S3.M; return !!M && x >= M.b.l && x <= M.b.l + M.b.w && y >= M.b.t && y <= M.b.t + M.b.h; },
  x => { S3.x0 = Math.round(clamp(S3.M.ix(x), -2.8, 2.8) * 100) / 100; read3(); F3.repaint(); });
anim({ play: "b3p", once: "b3o", reset: "b3r", target: "cv3",
  step: (dt, once) => {
    if (once) { for (let i = 0; i < 2000; i++) { const x = S3.s * S3.R.norm(); input3(x); output3(x); } read3(); return true; }
    S3.acc += dt * 70; while (S3.acc >= 1) { const x = S3.s * S3.R.norm(); input3(x); S3.parts.push({ x, t: 0 }); S3.acc -= 1; }
    S3.parts.forEach(p => { p.t += dt * 1.1; });
    S3.parts.filter(p => p.t >= 1).forEach(p => output3(p.x)); S3.parts = S3.parts.filter(p => p.t < 1);
    read3(); return S3.Ny < 40000;
  },
  onReset: () => { S3.R.reseed(33); reset3(); read3(); }, draw: () => F3.repaint() });
read3();

/* ---------- §4 square-law detector Y = X²: 두 branch와 histogram (움직임) / square-law detector Y = X²: two branches and the histogram (animated) ---------- */
const BW4 = 0.25, NB4 = 40, YM4 = NB4 * BW4;
const S4 = { s: 1, m: 0, y0: 1, R: rng(44), cnt: new Float64Array(NB4), N: 0, sum: 0 };
const fX4 = x => gpdf(x, S4.m, S4.s);
const br4 = y => (y > 0 ? [fX4(Math.sqrt(y)) / (2 * Math.sqrt(y)), fX4(-Math.sqrt(y)) / (2 * Math.sqrt(y))] : [0, 0]);
const fY4 = y => { const b = br4(y); return b[0] + b[1]; };
const FY4 = y => (y <= 0 ? 0 : Num.Phi((Math.sqrt(y) - S4.m) / S4.s) - Num.Phi((-Math.sqrt(y) - S4.m) / S4.s));
function sample4(k) { for (let i = 0; i < k; i++) { const x = S4.m + S4.s * S4.R.norm(), y = x * x, j = Math.floor(y / BW4); if (j < NB4) S4.cnt[j]++; S4.N++; S4.sum += y; } }
function reset4() { S4.cnt.fill(0); S4.N = 0; S4.sum = 0; }
const F4 = fig("cv4", w => (w >= 640 ? H(w, 0.44, 310, 390) : H(w, 1.15, 580, 720)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 24, 300), r0 = Math.sqrt(S4.y0);
  // 왼쪽: parabola / left: the parabola
  const b0 = Pn[0], L = new Plot(ctx, c, { l: b0.x + 40, t: b0.y + 28, w: b0.w - 50, h: b0.h - 70 }, [-3.5, 3.5], [0, 10]);
  L.axes({ xt: [-3, -2, -1, 0, 1, 2, 3], yt: [0, 2, 4, 6, 8, 10], xlabel: "x" });
  txt(ctx, tr("y = x²: +x와 −x가 같은 y로", "y = x²: +x and −x land on the same y"), b0.x + 6, b0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const sc = 2.6 / (1 / (S4.s * SQ2PI));                           // 입력 density를 아래에 작게 / the input density drawn small along the bottom
  L.area(x => fX4(x) * sc, -3.5, 3.5, { color: "sig", alpha: 0.12 }); L.curve(x => fX4(x) * sc, -3.5, 3.5, { color: "sig", lw: 1.2, dash: [3, 3] });
  L.curve(x => x * x, -3.5, 3.5, { color: "sig", lw: 2.6 });
  L.hline(S4.y0, { color: "fa", dash: [5, 4], lw: 1.6 });
  [-r0, r0].forEach(x => { line(ctx, [[L.X(x), L.Y(S4.y0)], [L.X(x), L.Y(0)]], c.vio, 1.3, [3, 3]); dot(ctx, L.X(x), L.Y(S4.y0), 5, c.vio); });
  txt(ctx, "−√y₀", L.X(-r0) - 6, L.Y(S4.y0) - 8, { color: c.vio, size: 11.5, w: "700", align: "right", halo: c.bg });
  txt(ctx, "+√y₀", L.X(r0) + 6, L.Y(S4.y0) - 8, { color: c.vio, size: 11.5, w: "700", halo: c.bg });
  txt(ctx, `f_X: N(${fx(S4.m, 2)}, ${fx(S4.s, 2)}²)`, L.b.l + 6, L.b.t + L.b.h - 8, { color: c.sig, size: 11, halo: c.bg });
  // 오른쪽: histogram과 PDF / right: histogram and PDF
  const b1 = Pn[1], first = FY4(BW4) / BW4, ymax = Math.max(first, fY4(0.6), 0.5) * 1.15;
  const R = new Plot(ctx, c, { l: b1.x + 44, t: b1.y + 28, w: b1.w - 54, h: b1.h - 70 }, [0, YM4], [0, ymax]);
  R.axes({ xt: [0, 2, 4, 6, 8, 10], yt: niceTicks(0, ymax, 4), xlabel: "y" });
  txt(ctx, tr("Y = X²의 histogram과 유도한 PDF", "Histogram of Y = X² and the derived PDF"), b1.x + 6, b1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  if (S4.N) R.hist(Stat.edges(0, YM4, NB4), Array.from(S4.cnt, v => v / (S4.N * BW4)), { color: "miss", alpha: 0.6 });
  R.curve(y => br4(y)[0], 0.004, YM4, { color: "sig", lw: 1.6, dash: [6, 4], n: 400 });
  R.curve(y => br4(y)[1], 0.004, YM4, { color: "sig", lw: 1.6, dash: [2, 3], n: 400 });
  R.curve(fY4, 0.004, YM4, { color: "sig", lw: 2.6, n: 500 });
  R.vline(S4.y0, { color: "fa", dash: [5, 4] });
  const b = br4(S4.y0); dot(ctx, R.X(S4.y0), R.Y(b[0]), 4, c.vio); dot(ctx, R.X(S4.y0), R.Y(b[1]), 4, c.vio); dot(ctx, R.X(S4.y0), R.Y(b[0] + b[1]), 5, c.sig);
  const items = [["miss", `simulation (${S4.N.toLocaleString()})`, "box"], ["sig", "f_Y(y)", "line"], ["sig", tr("+√y 쪽", "+√y branch"), "dash"], ["sig", tr("−√y 쪽", "−√y branch"), "dot2"]];
  leg(ctx, c, items, R.b.l + R.b.w - legW(ctx, items) - 4, R.b.t + 14);
});
function read4() {
  const b = br4(S4.y0), em = S4.m * S4.m + S4.s * S4.s;
  const sim = S4.N ? tr(` · simulation ${S4.N.toLocaleString()}개: 평균 ${fx(S4.sum / S4.N, 3)}`, ` · simulation, ${S4.N.toLocaleString()} samples: mean ${fx(S4.sum / S4.N, 3)}`) : "";
  $("r4").textContent = tr(`y₀ = ${fx(S4.y0, 2)}: +√y₀ 쪽 ${fx(b[0], 4)} + −√y₀ 쪽 ${fx(b[1], 4)} ≈ f_Y(y₀) ≈ ${fx(b[0] + b[1], 4)} · E[Y] = m² + σ² = ${fx(em, 3)}`,
    `y₀ = ${fx(S4.y0, 2)}: +√y₀ branch ${fx(b[0], 4)} + −√y₀ branch ${fx(b[1], 4)} ≈ f_Y(y₀) ≈ ${fx(b[0] + b[1], 4)} · E[Y] = m² + σ² = ${fx(em, 3)}`) + sim;
}
bindRange("i4s", "o4s", v => fx(v, 2), v => { S4.s = v; reset4(); read4(); F4.repaint(); });
bindRange("i4m", "o4m", v => fx(v, 2), v => { S4.m = v; reset4(); read4(); F4.repaint(); });
bindRange("i4y", "o4y", v => fx(v, 2), v => { S4.y0 = v; read4(); F4.repaint(); });
anim({ play: "b4p", once: "b4o", reset: "b4r", target: "cv4",
  step: (dt, once) => { sample4(once ? 5000 : 400); read4(); return S4.N < 150000; },
  onReset: () => { S4.R.reseed(44); reset4(); read4(); }, draw: () => F4.repaint() });
read4();

/* §4 유도 띠 (y = 2) / derivation strip (y = 2) */
const RT2 = Math.SQRT2, SQ = x => x * x;
strip("d4a", [-2.6, 2.6], [0, 6.6], (P, ctx, w, h, c) => {
  stripAxis(P, ctx, c, [[-RT2, "−√y"], [RT2, "√y"]]);
  line(ctx, [[P.X(-RT2), P.b.t + P.b.h], [P.X(RT2), P.b.t + P.b.h]], c.ok, 5);
  P.curve(SQ, -2.6, 2.6, { color: "sig", lw: 2.2 }); P.curve(SQ, -RT2, RT2, { color: "ok", lw: 4 });
  P.hline(2, { color: "fa", dash: [4, 3] });
  [-RT2, RT2].forEach(e => line(ctx, [[P.X(e), P.Y(2)], [P.X(e), P.b.t + P.b.h]], c.ok, 1.3, [3, 3]));
  P.label(2.55, 2, "y", { color: "fa", dy: -5, align: "right", size: 12, w: "700" });
});
strip("d4b", [-2.6, 2.6], [0, 6.6], (P, ctx, w, h, c) => {
  const d = 0.3, yb = P.b.t + P.b.h, yHi = SQ(RT2 + d);
  alpha(ctx, 0.28, () => {
    ctx.fillStyle = c.ok;
    ctx.fillRect(P.X(RT2), P.Y(yHi), P.X(RT2 + d) - P.X(RT2), yb - P.Y(yHi));
    ctx.fillRect(P.X(-RT2 - d), P.Y(yHi), P.X(-RT2) - P.X(-RT2 - d), yb - P.Y(yHi));
    ctx.fillRect(P.b.l, P.Y(yHi), P.b.w, P.Y(2) - P.Y(yHi));
  });
  stripAxis(P, ctx, c, [[-RT2, "−√y"], [RT2, "√y"]]);
  P.curve(SQ, -2.6, 2.6, { color: "sig", lw: 2.2 });
  P.label(0, 2.4, tr("두 strip → 한 strip", "two strips → one"), { color: "ok", align: "center", size: 11, w: "700" });
});
strip("d4c", [0, 6], [0, 1.25], (P, ctx, w, h, c) => {
  const chi = y => Math.exp(-y / 2) / Math.sqrt(2 * Math.PI * y);
  stripAxis(P, ctx, c, [[0, "0"], [1, "1"], [4, "4"]]);
  P.area(chi, 0.01, 6, { color: "sig", alpha: 0.15 }); P.curve(chi, 0.01, 6, { color: "sig", lw: 2.2, n: 300 });
  dot(ctx, P.X(1), P.Y(chi(1)), 4.5, c.vio);
  P.label(1.15, chi(1), "f_Y(1) = 0.2420", { color: "vio", dy: -6, size: 11, w: "700" });
  txt(ctx, "χ²₁", P.b.l + P.b.w, P.b.t + 12, { color: c.sig, size: 12, w: "700", align: "right" });
});

/* ---------- §5 linear transformation: 두 축 사이의 quantile 선 / linear maps: quantile lines between two axes ---------- */
const D5 = {
  norm: { pdf: x => gpdf(x, 1, 1), q: p => 1 + Num.PhiInv(p), top: 0.45, lab: "N(1, 1)" },
  unif: { pdf: x => (x >= 1 - R3 && x <= 1 + R3 ? 1 / (2 * R3) : 0), q: p => 1 - R3 + 2 * R3 * p, top: 0.36, lab: "Uniform(1 − √3, 1 + √3)" },
  expo: { pdf: x => (x >= 0 ? Math.exp(-x) : 0), q: p => -Math.log(1 - p), top: 1.05, lab: "Expo(1)" }
};
const QS5 = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95], XR5 = [-10, 10];
const S5 = { d: "norm", a: 2, b: 1 };
const F5 = fig("cv5", w => H(w, 0.62, 400, 480), (ctx, w, h, c) => {
  const D = D5[S5.d], a = S5.a, b = S5.b, ht = Math.round(h * 0.32), gap = Math.round(h * 0.24);
  const T = new Plot(ctx, c, { l: 20, t: 28, w: w - 40, h: ht }, XR5, [0, D.top]);
  const yb = D.top / Math.min(1, Math.max(Math.abs(a), 0.25));
  const Bm = new Plot(ctx, c, { l: 20, t: 28 + ht + gap, w: w - 40, h: ht }, XR5, [yb, 0]);   // 거꾸로 매단 그림 / hanging plot
  txt(ctx, `X: ${D.lab} (${tr("평균 1, standard deviation 1", "mean 1, standard deviation 1")})`, 20, 18, { color: c.ink, size: 12.5, w: "600" });
  const ticks = [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10];
  // 위: X / top: X
  line(ctx, [[T.b.l, T.Y(0)], [T.b.l + T.b.w, T.Y(0)]], c.muted, 1);
  ticks.forEach(v => { line(ctx, [[T.X(v), T.Y(0)], [T.X(v), T.Y(0) + 4]], c.muted, 1); txt(ctx, String(v).replace("-", "−"), T.X(v), T.Y(0) + 15, { color: c.muted, size: 10.5, align: "center", mono: true }); });
  T.area(D.pdf, XR5[0], XR5[1], { color: "sig", alpha: 0.16, n: 600 }); T.curve(D.pdf, XR5[0], XR5[1], { color: "sig", lw: 2.2, n: 600 });
  T.vline(1, { color: "vio", dash: [5, 4] });
  // 아래: Y = aX + b / bottom: Y = aX + b
  const yAx = Bm.Y(0);
  line(ctx, [[Bm.b.l, yAx], [Bm.b.l + Bm.b.w, yAx]], c.muted, 1);
  ticks.forEach(v => { line(ctx, [[Bm.X(v), yAx], [Bm.X(v), yAx - 4]], c.muted, 1); txt(ctx, String(v).replace("-", "−"), Bm.X(v), yAx - 7, { color: c.muted, size: 10.5, align: "center", mono: true }); });
  if (Math.abs(a) > 1e-9) {
    const fy = y => D.pdf((y - b) / a) / Math.abs(a);
    Bm.area(fy, XR5[0], XR5[1], { color: "sig", alpha: 0.16, n: 600 }); Bm.curve(fy, XR5[0], XR5[1], { color: "sig", lw: 2.4, n: 600 });
    Bm.vline(a + b, { color: "vio", dash: [5, 4] });
  } else {
    arrow(ctx, Bm.X(b), yAx + 4, Bm.X(b), Bm.b.t + Bm.b.h - 6, c.sig, 2.6, 9);
    txt(ctx, tr(`a = 0: Y = ${fx(b, 1)} (늘 같은 값)`, `a = 0: Y = ${fx(b, 1)} (a constant)`), Bm.X(b) + 8, Bm.b.t + Bm.b.h - 12, { color: c.sig, size: 12, w: "700" });
  }
  txt(ctx, `Y = ${fx(a, 2)}X ${b < 0 ? "−" : "+"} ${fx(Math.abs(b), 1)}`, 20, Bm.b.t + Bm.b.h + 16, { color: c.ink, size: 12.5, w: "600" });
  // quantile 선 / quantile lines
  clipBox(ctx, { l: T.b.l, t: 0, w: T.b.w, h });
  QS5.forEach(p => {
    const xq = D.q(p), yq = a * xq + b, x0 = T.X(xq), x1 = Bm.X(yq), y0 = T.Y(0) + 26, y1 = yAx - 26, med = p === 0.5;
    line(ctx, [[x0, y0], [x1, y1]], med ? c.vio : c.muted, med ? 2.2 : 1.2);
    dot(ctx, x0, y0, med ? 4 : 3, med ? c.vio : c.muted); dot(ctx, x1, y1, med ? 4 : 3, med ? c.vio : c.muted);
  });
  ctx.restore();
});
function read5() {
  const D = D5[S5.d], a = S5.a, b = S5.b, m = a + b, sd = Math.abs(a);
  const tail = S5.d === "norm" ? ` → Y ~ N(${fx(m, 2)}, ${fx(a * a, 4)})` : tr(` → 모양은 ${S5.d === "unif" ? "uniform" : "exponential"} 그대로${a < 0 ? " (좌우 뒤집힘)" : ""}`, ` → still ${S5.d === "unif" ? "uniform" : "exponential"} in shape${a < 0 ? " (mirrored)" : ""}`);
  $("r5").textContent = tr(`Y = ${fx(a, 2)}X + ${fx(b, 1)}: 평균 aμ + b = ${fx(a, 2)}·1 + ${fx(b, 1)} = ${fx(m, 2)}, 폭 |a|σ = ${fx(sd, 2)}`, `Y = ${fx(a, 2)}X + ${fx(b, 1)}: mean aμ + b = ${fx(a, 2)}·1 + ${fx(b, 1)} = ${fx(m, 2)}, width |a|σ = ${fx(sd, 2)}`) + (Math.abs(a) > 1e-9 ? tail : "");
}
bindSeg("i5d", v => { S5.d = v; read5(); F5.repaint(); });
bindRange("i5a", "o5a", v => fx(v, 2), v => { S5.a = v; read5(); F5.repaint(); });
bindRange("i5b", "o5b", v => fx(v, 1), v => { S5.b = v; read5(); F5.repaint(); });
read5();

/* ---------- §6 moment = x^k f(x) 아래 넓이 / moments as the area under x^k f(x) ---------- */
const D6 = {
  n0: { pdf: phi, xr: [-4.5, 4.5], ir: [-12, 12], mu: 0, sd: 1, raw: [0, 1, 0, 3], cen: [0, 1, 0, 3], lab: "N(0, 1)" },
  n1: { pdf: x => gpdf(x, 1, 1), xr: [-3.5, 5.5], ir: [-11, 13], mu: 1, sd: 1, raw: [1, 2, 4, 10], cen: [0, 1, 0, 3], lab: "N(1, 1)" },
  unif: { pdf: x => (x >= 0 && x <= 1 ? 1 : 0), xr: [-0.4, 1.4], ir: [0, 1], mu: 0.5, sd: Math.sqrt(1 / 12), raw: [1 / 2, 1 / 3, 1 / 4, 1 / 5], cen: [0, 1 / 12, 0, 1 / 80], lab: "Uniform(0, 1)" },
  expo: { pdf: x => (x >= 0 ? Math.exp(-x) : 0), xr: [-0.5, 10], ir: [0, 60], mu: 1, sd: 1, raw: [1, 2, 6, 24], cen: [0, 1, 2, 9], lab: "Expo(1)" }
};
const S6 = { d: "n0", c: "raw", k: 2 };
const h6 = x => { const D = D6[S6.d], u = S6.c === "cen" ? x - D.mu : x; return Math.pow(u, S6.k) * D.pdf(x); };
const F6 = fig("cv6", w => H(w, 0.5, 300, 400), (ctx, w, h, c) => {
  const D = D6[S6.d]; let lo = 0, hi = 0;
  for (let i = 0; i <= 400; i++) { const x = D.xr[0] + (D.xr[1] - D.xr[0]) * i / 400, v = h6(x); lo = Math.min(lo, v); hi = Math.max(hi, v, D.pdf(x)); }
  const pad = (hi - lo) * 0.15 || 0.1, P = new Plot(ctx, c, plotBox(w, h, { l: 50, b: 40, t: 26, r: 14 }), D.xr, [lo - (lo < 0 ? pad : 0), hi + pad]);
  P.axes({ xt: niceTicks(D.xr[0], D.xr[1], 8), yt: niceTicks(lo, hi + pad, 5), xlabel: "x" });
  P.hline(0, { color: "muted", dash: null, lw: 1 });
  P.area(x => Math.max(0, h6(x)), D.xr[0], D.xr[1], { color: "ok", alpha: 0.45, n: 500 });
  P.area(x => Math.min(0, h6(x)), D.xr[0], D.xr[1], { color: "fa", alpha: 0.45, n: 500 });
  P.curve(D.pdf, D.xr[0], D.xr[1], { color: "muted", dash: [5, 4], lw: 1.5, n: 500 });
  P.curve(h6, D.xr[0], D.xr[1], { color: "sig", lw: 2.6, n: 500 });
  P.vline(D.mu, { color: "vio", dash: [5, 4] });
  const lab = S6.c === "cen" ? `(x − μ)${sup(S6.k)} f(x)` : `x${sup(S6.k)} f(x)`;
  txt(ctx, `${D.lab}: ${lab}`, 14, 16, { color: c.ink, size: 12.5, w: "600" });
  const items = [["sig", lab, "line"], ["muted", "f(x)", "dash"], ["ok", tr("+ 넓이", "+ area"), "box"], ["fa", tr("− 넓이", "− area"), "box"], ["vio", tr("평균 μ", "mean μ"), "dash"]];
  leg(ctx, c, items, P.b.l + P.b.w - legW(ctx, items) - 4, P.b.t + 14);
});
function read6() {
  const D = D6[S6.d], k = S6.k, cen = S6.c === "cen", num = Num.integrate(h6, D.ir[0], D.ir[1], 6000), ex = (cen ? D.cen : D.raw)[k - 1];
  const name = cen ? `E[(X − μ)${sup(k)}]` : `E[X${sup(k)}]`;
  let s = tr(`${name} = 넓이 = ${fx(num, 4)} (정확한 값 ${fx(ex, 4)})`, `${name} = area = ${fx(num, 4)} (exact ${fx(ex, 4)})`);
  if (cen && k === 2) s += tr(` = variance, standard deviation ${fx(D.sd, 4)}`, ` = the variance, standard deviation ${fx(D.sd, 4)}`);
  if (!cen && k === 2) s += tr(` → Var = E[X²] − (E[X])² = ${fx(D.raw[1] - D.raw[0] ** 2, 4)}`, ` → Var = E[X²] − (E[X])² = ${fx(D.raw[1] - D.raw[0] ** 2, 4)}`);
  $("r6").textContent = s;
}
bindSeg("i6d", v => { S6.d = v; read6(); F6.repaint(); });
bindSeg("i6c", v => { S6.c = v; read6(); F6.repaint(); });
bindRange("i6k", "o6k", v => String(v), v => { S6.k = v; read6(); F6.repaint(); });
read6();

/* ---------- §7 MGF: e^(tx) f(x)의 넓이와 t = 0의 기울기 / the MGF: the area of e^(tx) f(x) and the slope at t = 0 ---------- */
const POIS1 = Array.from({ length: 9 }, (_, k) => Math.exp(-1) / Num.fact(k));
const D7 = {
  bern: { kind: "d", xs: [0, 1], ps: [0.7, 0.3], xr: [-0.6, 1.6], M: t => 0.7 + 0.3 * Math.exp(t), m1: 0.3, m2: 0.3, lab: "Bernoulli(0.3)" },
  expo: { kind: "c", pdf: x => (x >= 0 ? 2 * Math.exp(-2 * x) : 0), xr: [-0.3, 4], M: t => 2 / (2 - t), m1: 0.5, m2: 0.5, lab: "Expo(2)" },
  norm: { kind: "c", pdf: x => gpdf(x, 1, 0.5), xr: [-1, 3], M: t => Math.exp(t + 0.125 * t * t), m1: 1, m2: 1.25, lab: "N(1, 0.5²)" },
  pois: { kind: "d", xs: POIS1.map((_, k) => k), ps: POIS1, xr: [-0.6, 8.6], M: t => Math.exp(Math.exp(t) - 1), m1: 1, m2: 2, lab: "Poisson(1)" }
};
const S7 = { d: "expo", t: 0.5 };
const F7 = fig("cv7", w => (w >= 700 ? H(w, 0.42, 300, 380) : H(w, 1.1, 560, 720)), (ctx, w, h, c) => {
  const D = D7[S7.d], t = S7.t, Pn = panels(w, h, 2, 26, 330), et = x => Math.exp(t * x);
  // 왼쪽: f와 e^(tx) f / left: f and e^(tx) f
  const b0 = Pn[0]; let top = 0;
  if (D.kind === "c") { for (let i = 0; i <= 300; i++) { const x = D.xr[0] + (D.xr[1] - D.xr[0]) * i / 300; top = Math.max(top, D.pdf(x), et(x) * D.pdf(x)); } }
  else D.xs.forEach((x, i) => { top = Math.max(top, D.ps[i], et(x) * D.ps[i]); });
  const L = new Plot(ctx, c, { l: b0.x + 44, t: b0.y + 30, w: b0.w - 54, h: b0.h - 72 }, D.xr, [0, top * 1.18]);
  L.axes({ xt: niceTicks(D.xr[0], D.xr[1], 6), yt: niceTicks(0, top * 1.18, 4), xlabel: "x" });
  txt(ctx, tr(`${D.lab}: exp(tx) f(x)의 넓이 = M(t)`, `${D.lab}: the area of exp(tx) f(x) is M(t)`), b0.x + 6, b0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  if (D.kind === "c") {
    L.area(x => et(x) * D.pdf(x), D.xr[0], D.xr[1], { color: "ok", alpha: 0.4, n: 400 });
    L.curve(D.pdf, D.xr[0], D.xr[1], { color: "sig", dash: [5, 4], lw: 1.8, n: 400 });
    L.curve(x => et(x) * D.pdf(x), D.xr[0], D.xr[1], { color: "ok", lw: 2.4, n: 400 });
  } else {
    L.stems(D.xs.map(x => x - 0.1), D.ps, { color: "sig", r: 3.5, lw: 1.8 });
    L.stems(D.xs.map(x => x + 0.1), D.xs.map((x, i) => et(x) * D.ps[i]), { color: "ok", r: 4.5, lw: 2.6 });
  }
  leg(ctx, c, [["sig", D.kind === "c" ? "f(x)" : "p(x)", D.kind === "c" ? "dash" : "line"], ["ok", `exp(${fx(t, 2)}x) · ${D.kind === "c" ? "f(x)" : "p(x)"}`, "line"]], L.b.l + L.b.w - 150, L.b.t + 14);
  // 오른쪽: M(t) / right: M(t)
  const b1 = Pn[1], par = s => 1 + D.m1 * s + D.m2 * s * s / 2;
  const mtop = Math.max(D.M(1), D.M(-1), par(1), par(-1)) * 1.1;
  const R = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 30, w: b1.w - 56, h: b1.h - 72 }, [-1, 1], [0, mtop]);
  R.axes({ xt: [-1, -0.5, 0, 0.5, 1], yt: niceTicks(0, mtop, 4), xlabel: "t" });
  txt(ctx, tr("M(t) = E[exp(tX)]와 t = 0의 기울기", "M(t) = E[exp(tX)] and its slope at t = 0"), b1.x + 6, b1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  R.curve(par, -1, 1, { color: "vio", dash: [5, 4], lw: 1.8 });
  R.curve(s => 1 + D.m1 * s, -1, 1, { color: "vio", lw: 1.8 });
  R.curve(D.M, -1, 1, { color: "sig", lw: 2.6, n: 300 });
  dot(ctx, R.X(0), R.Y(1), 4.5, c.ink);
  line(ctx, [[R.X(t), R.Y(0)], [R.X(t), R.Y(D.M(t))]], c.ok, 1.3, [3, 3]); dot(ctx, R.X(t), R.Y(D.M(t)), 5.5, c.ok);
  const items = [["sig", "M(t)", "line"], ["vio", tr("tangent: 1 + E[X]t", "tangent: 1 + E[X]t"), "line"], ["vio", "1 + E[X]t + E[X²]t²/2", "dash"], ["ok", tr("지금 t의 M(t)", "M(t) at this t"), "dot"]];
  leg(ctx, c, items, R.b.l + 8, R.b.t + 14);
});
function read7() {
  const D = D7[S7.d], t = S7.t, M = D.M(t);
  $("r7").textContent = tr(`${D.lab}, t = ${fx(t, 2)}: M(t) = E[exp(tX)] = ${fx(M, 4)} (초록 넓이) · M′(0) = E[X] = ${fx(D.m1, 4)} (보라 직선의 기울기) · M″(0) = E[X²] = ${fx(D.m2, 4)} → Var = ${fx(D.m2 - D.m1 * D.m1, 4)}`,
    `${D.lab}, t = ${fx(t, 2)}: M(t) = E[exp(tX)] = ${fx(M, 4)} (the green area) · M′(0) = E[X] = ${fx(D.m1, 4)} (slope of the violet line) · M″(0) = E[X²] = ${fx(D.m2, 4)} → Var = ${fx(D.m2 - D.m1 * D.m1, 4)}`);
}
bindSeg("i7d", v => { S7.d = v; read7(); F7.repaint(); });
bindRange("i7t", "o7t", v => fx(v, 2), v => { S7.t = v; read7(); F7.repaint(); });
read7();

/* §7 유도 띠: Taylor series, Expo(2)의 처음 세 항, t = 0의 기울기 / derivation strip: Taylor series, the first three terms for Expo(2), the slope at t = 0 */
const MX7 = t => 2 / (2 - t);
strip("d7a", [-2, 2], [-1, 7.6], (P, ctx, w, h, c) => {
  stripAxis(P, ctx, c, [[-2, "−2"], [0, "0"], [2, "2 = u"]]);
  P.curve(u => 1 + u, -2, 2, { color: "vio", lw: 1.4 });
  P.curve(u => 1 + u + u * u / 2, -2, 2, { color: "vio", dash: [5, 3], lw: 1.6 });
  P.curve(u => 1 + u + u * u / 2 + u * u * u / 6, -2, 2, { color: "vio", dash: [2, 3], lw: 1.6 });
  P.curve(Math.exp, -2, 2, { color: "sig", lw: 2.4 });
  P.label(1.9, Math.exp(1.9), "exp(u)", { color: "sig", align: "right", dx: -6, dy: 2, size: 12, w: "700" });
  P.label(1.95, 2.95, "1 + u", { color: "vio", align: "right", dy: 12, size: 10.5, w: "700" });
});
strip("d7b", [-1, 1.3], [0, 3.4], (P, ctx, w, h, c) => {
  stripAxis(P, ctx, c, [[-1, "−1"], [0, "0"], [0.5, "0.5"], [1, "1 = t"]]);
  P.curve(t => 1 + 0.5 * t + 0.25 * t * t, -1, 1.3, { color: "vio", dash: [5, 3], lw: 1.8 });
  P.curve(MX7, -1, 1.3, { color: "sig", lw: 2.4 });
  line(ctx, [[P.X(0.5), P.Y(0)], [P.X(0.5), P.Y(MX7(0.5))]], c.ok, 1.2, [3, 3]);
  dot(ctx, P.X(0.5), P.Y(MX7(0.5)), 4, c.sig); dot(ctx, P.X(0.5), P.Y(1.3125), 4, c.vio);
  P.label(0.42, MX7(0.5), "1.3333", { color: "sig", align: "right", dy: -6, size: 10.5, w: "700" });
  P.label(0.58, 1.3125, "1.3125", { color: "vio", align: "left", dy: 12, size: 10.5, w: "700" });
  txt(ctx, "2/(2 − t)", P.b.l + P.b.w, P.b.t + 12, { color: c.sig, size: 11.5, w: "700", align: "right" });
});
strip("d7c", [-1, 1.3], [0, 3.4], (P, ctx, w, h, c) => {
  stripAxis(P, ctx, c, [[-1, "−1"], [0, "0"], [1, "1 = t"]]);
  P.curve(t => 1 + 0.5 * t, -1, 1.3, { color: "vio", lw: 2 });
  P.curve(MX7, -1, 1.3, { color: "sig", lw: 2.4 });
  dot(ctx, P.X(0), P.Y(1), 4.5, c.ink);
  line(ctx, [[P.X(0), P.Y(1)], [P.X(1), P.Y(1)], [P.X(1), P.Y(1.5)]], c.vio, 1.3, [3, 3]);
  P.label(0.5, 1, "Δt = 1", { color: "vio", align: "center", dy: 14, size: 10.5, w: "700" });
  P.label(1.04, 1.25, "0.5", { color: "vio", align: "left", size: 10.5, w: "700" });
  txt(ctx, tr("기울기 = E[X] = 0.5", "slope = E[X] = 0.5"), P.b.l + P.b.w, P.b.t + 12, { color: c.vio, size: 11.5, w: "700", align: "right" });
});

/* ---------- §8 independent 합의 MGF = 곱 (움직임) / the MGF of an independent sum is a product (animated) ---------- */
const S8 = { mode: "bern", n: 8, p: 0.1, l1: 2, l2: 3, R: rng(88), cnt: new Float64Array(61), N: 0 };
const CFG8 = {
  bern: { a: ["n", 1, 30, 1, 8], b: ["p", 0.02, 0.5, 0.01, 0.1] },
  pois: { a: ["λ₁", 0.5, 6, 0.1, 2], b: ["λ₂", 0.5, 6, 0.1, 3] }
};
function dist8() { return S8.mode === "bern" ? Dist.binom(S8.n, S8.p) : Dist.poisson(S8.l1 + S8.l2); }
function xmax8() { return S8.mode === "bern" ? S8.n : Math.min(60, Math.ceil(S8.l1 + S8.l2 + 4 * Math.sqrt(S8.l1 + S8.l2) + 3)); }
function sample8(k) {
  for (let i = 0; i < k; i++) {
    let s = 0;
    if (S8.mode === "bern") { for (let j = 0; j < S8.n; j++) if (S8.R.u() < S8.p) s++; }
    else s = S8.R.poisson(S8.l1) + S8.R.poisson(S8.l2);
    S8.cnt[Math.min(60, s)]++; S8.N++;
  }
}
const reset8 = () => { S8.cnt.fill(0); S8.N = 0; };
const F8 = fig("cv8", w => (w >= 700 ? H(w, 0.42, 300, 380) : H(w, 1.1, 560, 720)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 26, 330), bern = S8.mode === "bern", D = dist8(), K = xmax8();
  const comps = bern ? [[t => 1 - S8.p + S8.p * Math.exp(t), "dash", tr("bit 하나: 1 − p + p·exp(t)", "one bit: 1 − p + p·exp(t)")]]
    : [[t => Math.exp(S8.l1 * (Math.exp(t) - 1)), "dash", `Poisson(${fx(S8.l1, 1)})`], [t => Math.exp(S8.l2 * (Math.exp(t) - 1)), "dot2", `Poisson(${fx(S8.l2, 1)})`]];
  const prod = bern ? t => Math.pow(1 - S8.p + S8.p * Math.exp(t), S8.n) : t => Math.exp((S8.l1 + S8.l2) * (Math.exp(t) - 1));
  // 이름 붙인 distribution의 MGF를 PMF에서 직접 / the MGF of the named distribution, straight from its PMF
  const named = t => { let s = 0; for (let k = 0; k <= Math.max(K, 80); k++) s += D.pmf(k) * Math.exp(t * k); return s; };
  // 왼쪽: MGF (log 눈금) / left: MGFs (log scale)
  const b0 = Pn[0], L10 = Math.log10; let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= 60; i++) { const t = -1 + 2 * i / 60; [prod, ...comps.map(q => q[0])].forEach(f => { const v = L10(f(t)); lo = Math.min(lo, v); hi = Math.max(hi, v); }); }
  lo = Math.floor(lo) - 0.2; hi = Math.ceil(hi) + 0.2;
  const L = new Plot(ctx, c, { l: b0.x + 52, t: b0.y + 30, w: b0.w - 62, h: b0.h - 72 }, [-1, 1], [lo, hi]);
  const step = hi - lo > 8 ? 2 : 1, ticks = []; for (let e = Math.ceil(lo); e <= hi; e += step) ticks.push([e, e === 0 ? "1" : "10" + sup(e)]);
  logAxes(L, ctx, c, { xt: [-1, -0.5, 0, 0.5, 1], xlabel: "t" }, ticks);
  txt(ctx, tr("MGF (log 눈금): 곱 = 합의 MGF", "MGFs (log scale): product = MGF of the sum"), b0.x + 6, b0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  comps.forEach(([f, kind]) => L.curve(t => L10(f(t)), -1, 1, { color: "sig", lw: 1.8, dash: kind === "dash" ? [6, 4] : [2, 3] }));
  L.curve(t => L10(prod(t)), -1, 1, { color: "sig", lw: 2.6 });
  [-1, -0.5, 0, 0.5, 1].forEach(t => dot(ctx, L.X(t), L.Y(L10(named(t))), 4.5, c.vio));
  const lab = bern ? `Bin(${S8.n}, ${fx(S8.p, 2)})` : `Poisson(${fx(S8.l1 + S8.l2, 1)})`;
  const items = [...comps.map(([, kind, s]) => ["sig", s, kind]), ["sig", tr("곱", "product"), "line"], ["vio", tr(`${lab}의 MGF`, `MGF of ${lab}`), "dot"]];
  leg(ctx, c, items, L.b.l + 8, L.b.t + 14);
  // 오른쪽: 합의 PMF / right: PMF of the sum
  const b1 = Pn[1], xs = Array.from({ length: K + 1 }, (_, k) => k), th = xs.map(k => D.pmf(k)), sim = xs.map(k => (S8.N ? S8.cnt[k] / S8.N : 0));
  const ymax = Math.max(...th, ...sim) * 1.22;
  const R = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 30, w: b1.w - 56, h: b1.h - 72 }, [-0.7, K + 0.7], [0, ymax]);
  R.axes({ xt: K <= 12 ? xs : niceTicks(0, K, 6), yt: niceTicks(0, ymax, 4), xlabel: tr("합 S", "sum S") });
  txt(ctx, tr(`합의 PMF: ${lab}`, `PMF of the sum: ${lab}`), b1.x + 6, b1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  if (S8.N) R.bars(xs, sim, { color: "miss", w: 0.7, alpha: 0.6 });
  R.stems(xs, th, { color: "sig", r: K > 30 ? 2.5 : 3.5, lw: 1.8 });
  const it2 = [["miss", `simulation (${S8.N.toLocaleString()})`, "box"], ["sig", tr("MGF로 찾은 PMF", "PMF named by the MGF"), "line"]];
  leg(ctx, c, it2, R.b.l + R.b.w - legW(ctx, it2) - 4, R.b.t + 14);
});
function read8() {
  const bern = S8.mode === "bern", D = dist8(), p0 = D.pmf(0), simTxt = S8.N ? tr(` · simulation ${S8.N.toLocaleString()}개: P(S = 0) ≈ ${fx(S8.cnt[0] / S8.N, 4)}`, ` · simulation, ${S8.N.toLocaleString()} sums: P(S = 0) ≈ ${fx(S8.cnt[0] / S8.N, 4)}`) : tr(" · '▶ 재생'으로 합을 만들어 보세요.", " · Press '▶ Play' to build sums.");
  if (bern) readMix("r8", [{ tex: `M_S(t) = (${tn(1 - S8.p, 2)} + ${tn(S8.p, 2)}e^t)^{${S8.n}} = M_{\\mathrm{Bin}(${S8.n},\\,${tn(S8.p, 2)})}(t)` }, tr(` · E[S] = M′(0) = np = ${fx(S8.n * S8.p, 3)} · P(S = 0) = ${fx(p0, 4)}`, ` · E[S] = M′(0) = np = ${fx(S8.n * S8.p, 3)} · P(S = 0) = ${fx(p0, 4)}`) + simTxt]);
  else readMix("r8", [{ tex: `e^{${tn(S8.l1, 1)}(e^t - 1)}\\,e^{${tn(S8.l2, 1)}(e^t - 1)} = e^{${tn(S8.l1 + S8.l2, 1)}(e^t - 1)} = M_{\\mathrm{Pois}(${tn(S8.l1 + S8.l2, 1)})}(t)` }, tr(` · P(S = 0) = exp(−${fx(S8.l1 + S8.l2, 1)}) = ${fx(p0, 5)}`, ` · P(S = 0) = exp(−${fx(S8.l1 + S8.l2, 1)}) = ${fx(p0, 5)}`) + simTxt]);
}
function setMode8(m) {
  S8.mode = m; const C = CFG8[m];
  [["a", C.a], ["b", C.b]].forEach(([k, [lab, mn, mx, st, val]]) => {
    const el = $("i8" + k); el.min = mn; el.max = mx; el.step = st; el.value = val; $("l8" + k).textContent = lab; $("o8" + k).textContent = fx(val, st < 1 ? 2 : 0);
  });
  if (m === "bern") { S8.n = C.a[4]; S8.p = C.b[4]; } else { S8.l1 = C.a[4]; S8.l2 = C.b[4]; }
  reset8(); read8(); F8.repaint();
}
bindSeg("i8m", v => setMode8(v));
bindRange("i8a", "o8a", v => fx(v, S8.mode === "bern" ? 0 : 1), v => { if (S8.mode === "bern") S8.n = Math.round(v); else S8.l1 = v; reset8(); read8(); F8.repaint(); });
bindRange("i8b", "o8b", v => fx(v, 2), v => { if (S8.mode === "bern") S8.p = v; else S8.l2 = v; reset8(); read8(); F8.repaint(); });
anim({ play: "b8p", reset: "b8r", target: "cv8",
  step: () => { sample8(200); read8(); return S8.N < 50000; },
  onReset: () => { S8.R.reseed(88); reset8(); read8(); }, draw: () => F8.repaint() });
read8();
