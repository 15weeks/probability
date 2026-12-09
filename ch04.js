/* 4장 discrete random variable: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 4, discrete random variables: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 (PMF·CDF) = 파랑 (c.sig), simulation = 주황 (c.miss), 지금 구하는 event = 초록 (c.ok),
   오류·꼬리·불량 = 빨강 (c.fa), binomial로 바꿔 쓴 값 = 보라 (c.vio)
   theory (PMF, CDF) blue, simulation orange, the event being computed green, errors, tails and defectives red, the binomial stand-in violet
   이 파일에서 새로 만든 도구 (공용 library가 아님) / helpers defined here (not in the shared library): pbox, range, cell, triDown, legend */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
// panels() 칸 → 그래프 상자 / a panels() cell → a plot box
const pbox = (P, m = {}) => ({ l: P.x + (m.l ?? 50), t: P.y + (m.t ?? 28), w: P.w - (m.l ?? 50) - (m.r ?? 14), h: P.h - (m.t ?? 28) - (m.b ?? 40) });
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
// 칠한 정사각형 칸 / a filled square cell
function cell(ctx, x, y, s, fill, stroke) { ctx.save(); if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, s, s); } ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); ctx.restore(); }
// 아래를 가리키는 삼각형 (끝 = x, y) / a downward triangle with its tip at (x, y)
function triDown(ctx, x, y, s, color) { ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s, y - s * 1.5); ctx.lineTo(x + s, y - s * 1.5); ctx.closePath(); ctx.fill(); ctx.restore(); }
// 범례 (자유 위치) / a legend at any position: items = [[색, 글], …]
function legend(ctx, c, x, y, items) {
  items.forEach(([cl, s], i) => { alpha(ctx, 0.85, () => { ctx.fillStyle = cl; ctx.fillRect(x, y + i * 17, 12, 10); }); txt(ctx, s, x + 17, y + i * 17 + 9.5, { color: c.ink, size: 11.5 }); });
}
const nerr = s => s.split("1").length - 1;                     // 오류 pattern의 1 개수 / number of 1s in an error pattern

/* ---------- §1 random variable = Ω에서 수직선으로 가는 화살표 / arrows from Ω to a number line ---------- */
const PAT1 = ["000", "001", "010", "011", "100", "101", "110", "111"];
const RV1 = {
  X: { f: nerr, vals: [0, 1, 2, 3], lab: ["X = 오류 개수", "X = number of errors"] },
  D: { f: s => nerr(s) % 2, vals: [0, 1], lab: ["D = 1 (오류가 홀수 개), 아니면 0", "D = 1 (odd number of errors), else 0"] },
  L: { f: s => s.indexOf("1") + 1, vals: [0, 1, 2, 3], lab: ["L = 첫 오류의 자리 (0 = 없음)", "L = first error position (0 = none)"] }
};
const S1 = { rv: "X", p: 0.1, sel: 2, pts: [], rows: [] };
const pw1 = s => Math.pow(S1.p, nerr(s)) * Math.pow(1 - S1.p, 3 - nerr(s));
const mass1 = v => PAT1.filter(s => RV1[S1.rv].f(s) === v).reduce((a, s) => a + pw1(s), 0);
const F1 = fig("cv1", w => H(w, 0.5, 340, 400), (ctx, w, h, c) => {
  const R = RV1[S1.rv], top = 50, bot = h - 16, rowH = (bot - top) / 8;
  const xP = Math.max(74, Math.round(w * 0.15)), xL = Math.round(w * 0.55), bx = xL + 34, barMax = Math.max(40, w - bx - 62);
  const rad = Math.min(15, rowH * 0.42), vy = v => top + (bot - top) * (R.vals.indexOf(v) + 0.5) / R.vals.length;
  txt(ctx, tr("Ω (점 = outcome)", "Ω (point = outcome)"), xP, 17, { color: c.ink, size: 12.5, w: "600", align: "center" });
  txt(ctx, "P(ω)", xP - rad - 6, 38, { color: c.muted, size: 11, align: "right" });
  txt(ctx, tr(R.lab[0], R.lab[1]), xL - 4, 17, { color: c.ink, size: 12.5, w: "600" });
  txt(ctx, `P(${S1.rv} = x)`, bx, 38, { color: c.muted, size: 11 });
  line(ctx, [[xL, top - 6], [xL, bot + 4]], c.muted, 1.5);
  S1.pts = []; S1.rows = [];
  PAT1.forEach((s, i) => {   // 화살표 먼저 (점 밑에 깔림) / arrows first, so the points sit on top
    const y = top + rowH * (i + 0.5), v = R.f(s), on = v === S1.sel;
    arrow(ctx, xP + rad + 3, y, xL - 7, vy(v), on ? c.ok : c.muted, on ? 2.2 : 1.1, 8);
  });
  PAT1.forEach((s, i) => {
    const y = top + rowH * (i + 0.5), on = R.f(s) === S1.sel;
    dot(ctx, xP, y, rad, on ? c.okwash : c.bg, on ? c.ok : c.line);
    [...s].forEach((ch, j) => txt(ctx, ch, xP + (j - 1) * 8.5, y + 4.5, { color: ch === "1" ? c.fa : c.ink, size: 12, align: "center", mono: true, w: "700" }));
    txt(ctx, fx(pw1(s), 4), xP - rad - 6, y + 4, { color: on ? c.ok : c.muted, size: 10.5, align: "right", mono: true, w: on ? "700" : "400" });
    S1.pts.push([xP, y, rad + 4, R.f(s)]);
  });
  const half = Math.min(18, (bot - top) / R.vals.length / 2);
  R.vals.forEach(v => {
    const y = vy(v), on = v === S1.sel, pv = mass1(v), bl = Math.max(1.5, barMax * pv);
    line(ctx, [[xL - 5, y], [xL + 5, y]], c.ink, 1.6);
    txt(ctx, String(v), xL + 12, y + 5, { color: on ? c.ok : c.ink, size: 14, w: "700", mono: true });
    alpha(ctx, 0.85, () => { ctx.fillStyle = on ? c.ok : c.sig; ctx.fillRect(bx, y - 8, bl, 16); });
    txt(ctx, fx(pv, 4), bx + bl + 6, y + 4, { color: on ? c.ok : c.ink, size: 11.5, mono: true, w: on ? "700" : "400" });
    S1.rows.push([xL - 12, y - half, w, y + half, v]);
  });
});
F1.cv.addEventListener("pointerdown", ev => {
  const r = F1.cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  const p = S1.pts.find(([cx, cy, rr]) => Math.hypot(x - cx, y - cy) <= rr), row = S1.rows.find(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const v = p ? p[3] : row ? row[4] : null;
  if (v === null) return;
  S1.sel = v; upd1();
});
function upd1() {
  const R = RV1[S1.rv], nm = S1.rv, ev = PAT1.filter(s => R.f(s) === S1.sel), ps = ev.map(pw1), tot = ps.reduce((a, b) => a + b, 0);
  const same = ps.every(q => Math.abs(q - ps[0]) < 1e-12);
  const sum = ev.length > 1 ? (same ? `${ev.length} × ${fx(ps[0], 4)}` : ps.map(q => fx(q, 4)).join(" + ")) + " = " : "";
  const pmf = R.vals.map(v => fx(mass1(v), 4)).join(", ");
  $("r1").textContent = `{${nm} = ${S1.sel}} = {${ev.join(", ")}}:  P(${nm} = ${S1.sel}) = ${sum}${fx(tot, 4)}\n` +
    tr(`PMF (${nm} = ${R.vals.join(", ")}): ${pmf}  (합 1)`, `PMF (${nm} = ${R.vals.join(", ")}): ${pmf}  (sum 1)`);
  F1.repaint();
}
bindSeg("i1x", v => { S1.rv = v; if (!RV1[v].vals.includes(S1.sel)) S1.sel = RV1[v].vals[RV1[v].vals.length - 1]; upd1(); });
bindRange("i1p", "o1p", v => fx(v, 2), v => { S1.p = v; upd1(); });
upd1();

/* ---------- §2 PMF 막대와 CDF 계단: 주사위 두 개의 합 / PMF bars and CDF staircase: the sum of two dice ---------- */
const S2 = { view: "both", a: 4, b: 9 };
const pS = k => (k >= 2 && k <= 12) ? (6 - Math.abs(k - 7)) / 36 : 0;
const cdfS = x => { let s = 0; for (let k = 2; k <= Math.floor(x); k++) s += pS(k); return s; };
const n36 = v => Math.round(v * 36);
const XS2 = range(2, 12);
const inAB = k => k >= S2.a && k <= S2.b;
function pmf2(ctx, c, P) {
  const B = pbox(P, { l: 50, t: 32, b: 40 }), Q = new Plot(ctx, c, B, [1.4, 12.6], [0, 7.3 / 36]);
  Q.axes({ xt: XS2, yt: [[0, "0"], [2 / 36, "2/36"], [4 / 36, "4/36"], [6 / 36, "6/36"]], xlabel: tr("두 주사위의 합 k", "sum of two dice k") });
  Q.bars(XS2, XS2.map(pS), { color: k => inAB(k) ? c.ok : c.sig, w: 0.66, alpha: 0.85 });
  if (B.w > 280) XS2.forEach(k => Q.label(k, pS(k), String(n36(pS(k))), { color: inAB(k) ? "ok" : "muted", dy: -4, align: "center", size: 10.5, mono: true }));
  txt(ctx, tr("PMF: P(S = k) (막대 위 숫자 = 36분의 몇)", "PMF: P(S = k) (numbers = 36ths)"), B.l, P.y + 16, { color: c.ink, size: 12, w: "600" });
}
function cdf2(ctx, c, P) {
  const B = pbox(P, { l: 50, t: 32, b: 40 }), Q = new Plot(ctx, c, B, [1.2, 12.8], [0, 1.08]);
  Q.axes({ xt: XS2, yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "x" });
  txt(ctx, "CDF: F(x) = P(S ≤ x)", B.l, P.y + 16, { color: c.ink, size: 12, w: "600" });
  line(ctx, [[Q.X(1.2), Q.Y(0)], [Q.X(2), Q.Y(0)]], c.sig, 2); dot(ctx, Q.X(2), Q.Y(0), 3.5, c.bg, c.sig);
  Q.steps(XS2, XS2.map(cdfS), { color: "sig" });
  const Fb = cdfS(S2.b), Fa = cdfS(S2.a - 1), xr = Q.X(12.55);
  line(ctx, [[Q.X(S2.b), Q.Y(Fb)], [xr, Q.Y(Fb)]], c.ok, 1.3, [5, 4]);
  line(ctx, [[Q.X(Math.max(1.2, S2.a - 1)), Q.Y(Fa)], [xr, Q.Y(Fa)]], c.ok, 1.3, [5, 4]);
  line(ctx, [[xr, Q.Y(Fa)], [xr, Q.Y(Fb)]], c.ok, 3.5);
  dot(ctx, Q.X(S2.b), Q.Y(Fb), 5, c.ok); if (S2.a - 1 >= 2) dot(ctx, Q.X(S2.a - 1), Q.Y(Fa), 5, c.ok);
  const lb = `F(${S2.b}) = ${n36(Fb)}/36`, lw = txtW(ctx, lb, { size: 11.5, w: "700", mono: true });
  // 점 왼쪽 위가 비어 있으면 거기에 (계단은 F(b)보다 낮다), 아니면 오른쪽 끝에 / left of the point if it fits (the staircase is lower there), else at the right end
  if (Q.X(S2.b) - 10 - lw > B.l) txt(ctx, lb, Q.X(S2.b) - 10, Q.Y(Fb) - 7, { color: c.ok, size: 11.5, align: "right", w: "700", mono: true });
  else txt(ctx, lb, xr - 8, Q.Y(Fb) - 6, { color: c.ok, size: 11.5, align: "right", w: "700", mono: true });
  // 축에 너무 가까우면 선 위에 (오른쪽 끝에서는 계단이 훨씬 높다) / too close to the axis → above the line (the staircase is far higher at the right end)
  const ya = Q.Y(Fa) + 15 > Q.Y(0) - 4 ? Q.Y(Fa) - 6 : Q.Y(Fa) + 15;
  txt(ctx, `F(${S2.a - 1}) = ${n36(Fa)}/36`, xr - 8, ya, { color: c.ok, size: 11.5, align: "right", w: "700", mono: true });
}
const F2 = fig("cv2", w => S2.view === "both" ? (w >= 640 ? H(w, 0.42, 290, 370) : H(w, 1.12, 540, 720)) : H(w, 0.5, 290, 380), (ctx, w, h, c) => {
  if (S2.view === "both") { const P = panels(w, h, 2, 24, 310); pmf2(ctx, c, P[0]); cdf2(ctx, c, P[1]); }
  else if (S2.view === "pmf") pmf2(ctx, c, { x: 0, y: 0, w, h });
  else cdf2(ctx, c, { x: 0, y: 0, w, h });
});
function upd2() {
  const a = S2.a, b = S2.b, Fb = n36(cdfS(b)), Fa = n36(cdfS(a - 1)), cnt = Fb - Fa;
  setTex("r2", `P(${a} \\le S \\le ${b}) = \\sum_{k=${a}}^{${b}} p_S(k) = F_S(${b}) - F_S(${a - 1}) = \\tfrac{${Fb}}{36} - \\tfrac{${Fa}}{36} = \\tfrac{${cnt}}{36} \\approx ${fx(cnt / 36, 4)}`);
  F2.repaint();
}
bindSeg("i2v", v => { S2.view = v; F2.w = 0; upd2(); });
bindRange("i2a", "o2a", String, v => { S2.a = v; if (S2.b < v) { S2.b = v; $("i2b").value = v; $("o2b").textContent = v; } upd2(); });
bindRange("i2b", "o2b", String, v => { S2.b = v; if (S2.a > v) { S2.a = v; $("i2a").value = v; $("o2a").textContent = v; } upd2(); });
upd2();
// 유도 띠: 막대 → 쌓기 → 계단 / derivation strip: bars → stacking → staircase (위 왼쪽 40 px는 번호 자리 / top-left 40 px kept for the badge)
const stripBox = (w, h) => ({ l: 14, t: 40, w: w - 24, h: h - 66 });
fig("d2a", HS, (ctx, w, h, c) => {
  const Q = new Plot(ctx, c, stripBox(w, h), [1.4, 12.6], [0, 7.4 / 36]);
  Q.axes({ xt: [2, 7, 12], yt: [], grid: false });
  Q.bars(XS2, XS2.map(pS), { color: "sig", w: 0.66 });
  Q.label(7, 6 / 36, "6/36", { color: "sig", dy: -5, align: "center", size: 11, mono: true, w: "700" });
});
fig("d2b", HS, (ctx, w, h, c) => {
  const Q = new Plot(ctx, c, stripBox(w, h), [1.4, 12.6], [0, 1.12]);
  Q.axes({ xt: [2, 7, 12], yt: [], grid: false });
  XS2.forEach(k => {
    const lo = cdfS(k - 1), hi = cdfS(k), x0 = Q.X(k - 0.33), bw = Q.X(k + 0.33) - x0;
    alpha(ctx, 0.25, () => { ctx.fillStyle = c.sig; ctx.fillRect(x0, Q.Y(lo), bw, Q.Y(0) - Q.Y(lo)); });   // 이미 쌓인 것 / already piled
    alpha(ctx, 0.95, () => { ctx.fillStyle = c.sig; ctx.fillRect(x0, Q.Y(hi), bw, Q.Y(lo) - Q.Y(hi)); });  // 새로 얹은 막대 / the bar just added
  });
  Q.label(7, cdfS(7), "21/36", { color: "sig", dy: -5, align: "right", dx: 6, size: 11, mono: true, w: "700" });
  Q.label(12, 1, "1", { color: "sig", dy: -5, align: "center", size: 11, mono: true, w: "700" });
});
fig("d2c", HS, (ctx, w, h, c) => {
  const Q = new Plot(ctx, c, stripBox(w, h), [1.2, 12.8], [0, 1.08]);
  Q.axes({ xt: [3, 9], yt: [], grid: false });
  Q.steps(XS2, XS2.map(cdfS), { color: "sig" });
  const F9 = cdfS(9), F3 = cdfS(3), xr = Q.X(12.55);
  line(ctx, [[Q.X(9), Q.Y(F9)], [xr, Q.Y(F9)]], c.ok, 1.2, [4, 3]); line(ctx, [[Q.X(3), Q.Y(F3)], [xr, Q.Y(F3)]], c.ok, 1.2, [4, 3]);
  line(ctx, [[xr, Q.Y(F3)], [xr, Q.Y(F9)]], c.ok, 3.5);
  txt(ctx, "27/36", xr - 7, (Q.Y(F3) + Q.Y(F9)) / 2 + 12, { color: c.ok, size: 12, align: "right", w: "700", mono: true });
});

/* ---------- §3 binomial: packet의 오류 개수와 고칠 수 없는 꼬리 / binomial: a packet's error count and the uncorrectable tail ---------- */
const S3 = { n: 20, p: 0.1, t: 2, R: rng(33), pkt: null };
const err3 = () => (S3.pkt ? S3.pkt.reduce((a, b) => a + b, 0) : null);
function send3() { S3.pkt = Array.from({ length: S3.n }, () => (S3.R.u() < S3.p ? 1 : 0)); }
const F3 = fig("cv3", w => H(w, 0.56, 340, 430), (ctx, w, h, c) => {
  const n = S3.n, B = Dist.binom(n, S3.p), cw = Math.min(22, (w - 40) / n), x0 = (w - cw * n) / 2, y0 = 30, X = err3();
  txt(ctx, X !== null ? tr(`보낸 packet (빨강 = 틀린 bit): X = ${X}`, `packet sent (red = wrong bit): X = ${X}`) : tr("'packet 하나 보내기'를 누르면 무작위 packet이 여기에 나옵니다", "Press 'Send one packet' to show a random packet here"), 16, 18, { color: c.ink, size: 12.5, w: "600" });
  for (let i = 0; i < n; i++) cell(ctx, x0 + i * cw, y0, cw - 2, S3.pkt && S3.pkt[i] ? c.fa : c.bg, c.line);
  let km = 0; while (km < n && B.cdf(km) < 0.9995) km++;
  km = Math.min(n, Math.max(km, S3.t + 2, 5, X ?? 0));
  const xs = range(0, km), ys = xs.map(k => B.pmf(k)), ymax = Math.max(...ys) * 1.22, top = y0 + cw + 34;
  const Q = new Plot(ctx, c, { l: 56, t: top, w: w - 76, h: h - top - 44 }, [-0.6, km + 0.6], [0, ymax]);
  Q.axes({ xt: km <= 24 ? xs : niceTicks(0, km, 10), yt: niceTicks(0, ymax, 4), xlabel: tr("오류 개수 k", "number of errors k") });
  txt(ctx, "P(X = k)", 56, top - 9, { color: c.muted, size: 12 });
  Q.bars(xs, ys, { color: k => k > S3.t ? c.fa : c.sig, w: 0.7, alpha: 0.85 });
  if (S3.t < km) Q.vline(S3.t + 0.5, { color: "fa", dash: [5, 4] });
  if (X !== null && X <= km) triDown(ctx, Q.X(X), Q.Y(B.pmf(X)) - 4, 6, c.miss);
  Q.legend([["sig", tr(`X ≤ ${S3.t}: 고침`, `X ≤ ${S3.t}: corrected`)], ["fa", tr(`X > ${S3.t}: packet 실패`, `X > ${S3.t}: packet fails`)]].concat(X !== null ? [["miss", tr("▼ 이번 packet", "▼ this packet")]] : []), { w: 158 });
});
function upd3() {
  const B = Dist.binom(S3.n, S3.p), Pt = B.cdf(S3.t), X = err3();
  let s = `n = ${S3.n}, p = ${fx(S3.p, 2)}:  P(X = 0) = ${fx(B.pmf(0), 4)},  P(X ≤ ${S3.t}) = ${fx(Pt, 4)},  ` +
    tr(`packet 실패 P(X > ${S3.t}) = ${fx(1 - Pt, 4)}`, `packet failure P(X > ${S3.t}) = ${fx(1 - Pt, 4)}`);
  if (X !== null) s += "\n" + tr(`이번 packet: 오류 ${X}개 → ${X > S3.t ? "실패" : "고침"}`, `this packet: ${X} error${X === 1 ? "" : "s"} → ${X > S3.t ? "fails" : "corrected"}`);
  $("r3").textContent = s; F3.repaint();
}
bindRange("i3n", "o3n", String, v => { S3.n = v; S3.pkt = null; upd3(); });
bindRange("i3p", "o3p", v => fx(v, 2), v => { S3.p = v; S3.pkt = null; upd3(); });
bindRange("i3t", "o3t", String, v => { S3.t = v; upd3(); });
$("b3s").addEventListener("click", () => { send3(); upd3(); });
upd3();
// 유도 띠: pattern 하나 → 28개 → PMF / derivation strip: one pattern → 28 patterns → the PMF
const ERR3 = [2, 5];
fig("d3a", HS, (ctx, w, h, c) => {
  const cw = Math.min(26, (w - 24) / 8), x0 = (w - cw * 8) / 2, y0 = Math.max(48, Math.round((h - cw - 84) / 2) + 14);
  for (let i = 0; i < 8; i++) {
    const on = ERR3.includes(i + 1), x = x0 + i * cw;
    cell(ctx, x, y0, cw - 2, on ? c.fa : c.bg, c.line);
    txt(ctx, on ? "1" : "0", x + cw / 2 - 1, y0 + cw / 2 + 3, { color: on ? "#fff" : c.muted, size: 11, align: "center", mono: true, w: "700" });
    txt(ctx, on ? "p" : "q", x + cw / 2 - 1, y0 + cw + 15, { color: on ? c.fa : c.muted, size: 12.5, align: "center", it: true, w: "700" });
  }
  txt(ctx, "p · p · q⁶ = p²q⁶", w / 2, y0 + cw + 42, { color: c.ink, size: 12.5, align: "center", mono: true });
  txt(ctx, "p = 0.1 → 0.005314", w / 2, y0 + cw + 70, { color: c.fa, size: 12, align: "center", w: "700", mono: true });
});
fig("d3b", HS, (ctx, w, h, c) => {
  const pats = []; for (let a = 1; a <= 8; a++) for (let b = a + 1; b <= 8; b++) pats.push([a, b]);
  const cols = 4, rows = 7, gap = 8, cs = Math.min(7, (w - 20 - gap * (cols - 1)) / (cols * 8)), rg = Math.max(3, Math.min(7, (h - 92 - rows * cs) / rows));
  const bw = cs * 8, x0 = (w - (bw * cols + gap * (cols - 1))) / 2, y0 = 44;
  pats.forEach((p, i) => {
    const x = x0 + Math.floor(i / rows) * (bw + gap), y = y0 + (i % rows) * (cs + rg);
    for (let j = 0; j < 8; j++) alpha(ctx, p.includes(j + 1) ? 0.9 : 0.45, () => { ctx.fillStyle = p.includes(j + 1) ? c.fa : c.muted; ctx.fillRect(x + j * cs, y, cs - 1, cs - 1); });
  });
  txt(ctx, tr("28개, 모두 p²q⁶", "28 patterns, each p²q⁶"), w / 2, h - 10, { color: c.miss, size: 12, align: "center", w: "700" });
});
fig("d3c", HS, (ctx, w, h, c) => {
  const B = Dist.binom(8, 0.1), xs = range(0, 8), Q = new Plot(ctx, c, stripBox(w, h), [-0.6, 8.6], [0, 0.5]);
  Q.axes({ xt: xs, yt: [], grid: false });
  Q.bars(xs, xs.map(k => B.pmf(k)), { color: k => k === 2 ? c.ok : c.sig, w: 0.66 });
  Q.label(2, B.pmf(2), "0.1488", { color: "ok", dy: -5, dx: -6, align: "left", size: 11.5, mono: true, w: "700" });
  txt(ctx, "Bin(8, 0.1)", w - 10, 50, { color: c.sig, size: 11.5, align: "right", w: "600" });
});

/* ---------- §4 Galton board (움직임) / Galton board (animated) ---------- */
const S4 = { n: 10, p: 0.5, R: rng(44), balls: [], cnt: [], landed: 0, acc: 0 };
function reset4() { S4.R.reseed(44); S4.balls = []; S4.cnt = new Array(S4.n + 1).fill(0); S4.landed = 0; S4.acc = 0; }
function path4() { const path = [0]; let j = 0; for (let r = 0; r < S4.n; r++) { if (S4.R.u() < S4.p) j++; path.push(j); } return path; }
function land4(k) { S4.cnt[k]++; S4.landed++; }
function step4(dt, once) {
  if (once) { for (let i = 0; i < 200; i++) land4(path4()[S4.n]); return true; }
  S4.acc += dt * 30;                                            // 초당 공 30개 / 30 balls per second
  while (S4.acc >= 1) { S4.acc -= 1; if (S4.balls.length < 90) S4.balls.push({ path: path4(), t: 0 }); }
  S4.balls.forEach(b => { b.t += dt * 10; });                   // 초당 10줄 / 10 rows per second
  S4.balls = S4.balls.filter(b => { if (b.t >= S4.n + 0.7) { land4(b.path[S4.n]); return false; } return true; });
  return S4.landed < 30000;
}
reset4();
const F4 = fig("cv4", w => H(w, 0.7, 390, 520), (ctx, w, h, c) => {
  const n = S4.n, bins = n + 1, bw = Math.min(56, (w - 40) / bins), cx = w / 2, top = 46, boardH = (h - top) * 0.46, rowH = boardH / n;
  const binTop = top + boardH + 14, base = h - 24, xAt = (r, j) => cx + (j - r / 2) * bw, yAt = r => top + r * rowH;
  const B = Dist.binom(n, S4.p), N = S4.landed, ex = range(0, n).map(k => N * B.pmf(k));
  const ymax = Math.max(1, ...S4.cnt, ...ex) * 1.08, Y = v => base - (base - binTop) * v / ymax;
  for (let k = 0; k <= bins; k++) { const x = cx + (k - bins / 2) * bw; line(ctx, [[x, binTop - 6], [x, base]], c.line, 1); }
  line(ctx, [[cx - bins / 2 * bw, base], [cx + bins / 2 * bw, base]], c.muted, 1.2);
  S4.cnt.forEach((v, k) => { if (v > 0) alpha(ctx, 0.75, () => { ctx.fillStyle = c.miss; ctx.fillRect(xAt(n, k) - bw * 0.38, Y(v), bw * 0.76, base - Y(v)); }); });
  if (N > 0) ex.forEach((v, k) => { line(ctx, [[xAt(n, k) - bw * 0.42, Y(v)], [xAt(n, k) + bw * 0.42, Y(v)]], c.sig, 2); dot(ctx, xAt(n, k), Y(v), 3.2, c.sig); });
  range(0, n).forEach(k => txt(ctx, String(k), xAt(n, k), base + 15, { color: c.muted, size: 10.5, align: "center", mono: true }));
  const pr = Math.max(2, Math.min(3.5, bw * 0.09)), br = Math.max(2.5, Math.min(5, bw * 0.13));
  for (let r = 0; r < n; r++) for (let j = 0; j <= r; j++) dot(ctx, xAt(r, j), yAt(r), pr, c.muted);
  S4.balls.forEach(b => {
    let x, y;
    if (b.t < n) { const r = Math.floor(b.t), f = b.t - r; x = xAt(r, b.path[r]) + (xAt(r + 1, b.path[r + 1]) - xAt(r, b.path[r])) * f; y = yAt(r) + rowH * f - Math.sin(Math.PI * f) * rowH * 0.35 - pr - br; }
    else { const f = Math.min(1, (b.t - n) / 0.7), k = b.path[n]; x = xAt(n, k); y = yAt(n) - pr - br + (Y(S4.cnt[k]) - br - yAt(n) + pr + br) * f; }
    dot(ctx, x, y, br, c.miss);
  });
  txt(ctx, tr(`공 ${N.toLocaleString()}개 착지 (칸 번호 = 오른쪽으로 간 횟수)`, `${N.toLocaleString()} balls landed (bin = number of right bounces)`), 14, 18, { color: c.ink, size: 12.5, w: "600" });
  legend(ctx, c, 14, 30, [[c.miss, tr("쌓인 공 (simulation)", "piled balls (simulation)")], [c.sig, tr("공 수 × Bin(n, p)", "balls × Bin(n, p)")]]);
});
function read4() {
  const N = S4.landed, B = Dist.binom(S4.n, S4.p);
  if (!N) { $("r4").textContent = tr("아직 공이 없습니다. '▶ 재생'을 누르세요.", "No balls yet. Press '▶ Play'."); return; }
  let mode = 0; for (let k = 1; k <= S4.n; k++) if (B.pmf(k) > B.pmf(mode)) mode = k;
  let dev = 0; S4.cnt.forEach((v, k) => { dev = Math.max(dev, Math.abs(v / N - B.pmf(k))); });
  $("r4").textContent = tr(`공 ${N.toLocaleString()}개: 칸 ${mode}의 비율 ${fx(S4.cnt[mode] / N, 4)} (Bin(${S4.n}, ${fx(S4.p, 2)}): ${fx(B.pmf(mode), 4)}). 비율과 PMF의 가장 큰 차이 ${fx(dev, 4)}`,
    `${N.toLocaleString()} balls: bin ${mode} holds a fraction ${fx(S4.cnt[mode] / N, 4)} (Bin(${S4.n}, ${fx(S4.p, 2)}): ${fx(B.pmf(mode), 4)}). Largest gap between fractions and PMF: ${fx(dev, 4)}`);
}
bindRange("i4n", "o4n", String, v => { S4.n = v; reset4(); read4(); F4.repaint(); });
bindRange("i4p", "o4p", v => fx(v, 2), v => { S4.p = v; reset4(); read4(); F4.repaint(); });
anim({ play: "b4p", once: "b4o", reset: "b4r", target: "cv4",
  step: (dt, once) => { const more = step4(dt, once); read4(); return more; },
  onReset: () => { reset4(); read4(); }, draw: () => F4.repaint() });
read4();

/* ---------- §5 geometric: 성공할 때까지 전송 (움직임) / geometric: transmissions until success (animated) ---------- */
const S5 = { p: 0.3, mode: "X", R: rng(55), cur: [], rows: [], hist: [], done: 0, sum: 0, over3: 0, t: 0 };
function reset5() { S5.R.reseed(55); S5.cur = []; S5.rows = []; S5.hist = []; S5.done = 0; S5.sum = 0; S5.over3 = 0; S5.t = 0; }
function attempt5() {
  const ok = S5.R.u() < S5.p; S5.cur.push(ok ? 1 : 0);
  if (!ok) return;
  const X = S5.cur.length; S5.hist[X] = (S5.hist[X] || 0) + 1; S5.done++; S5.sum += X; if (X > 3) S5.over3++;
  S5.rows.unshift(S5.cur); if (S5.rows.length > 16) S5.rows.pop(); S5.cur = [];
}
function packet5() { do attempt5(); while (S5.cur.length); }
function step5(dt, once) {
  if (once) { for (let i = 0; i < 100; i++) packet5(); return true; }
  if (S5.done < 30) { S5.t += dt; while (S5.t > 0.07) { S5.t -= 0.07; attempt5(); } }   // 처음 30개는 한 번씩 보이게 / the first 30 packets attempt by attempt
  else for (let i = 0; i < 6; i++) packet5();
  return S5.done < 100000;
}
const F5 = fig("cv5", w => (w >= 640 ? H(w, 0.44, 310, 390) : H(w, 1.15, 560, 720)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 26, 300), p = S5.p, sh = S5.mode === "Y" ? 1 : 0, L = P[0];
  txt(ctx, tr("packet마다 전송 (✗ 실패, ✓ 성공)", "transmissions per packet (✗ fail, ✓ success)"), L.x + 6, L.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const MAXC = 12, cs = Math.min(18, (L.w - 74) / MAXC), rowH = cs + 5, nrow = Math.max(1, Math.floor((L.h - 34) / rowH));
  const list = (S5.cur.length ? [[S5.cur, true]] : []).concat(S5.rows.map(r => [r, false])).slice(0, nrow);
  list.forEach(([r, now], i) => {
    const y = L.y + 30 + i * rowH, x0 = L.x + 64;
    txt(ctx, now ? tr("지금", "now") : (sh ? `X − 1 = ${r.length - 1}` : `X = ${r.length}`), x0 - 8, y + cs * 0.75, { color: now ? c.miss : c.muted, size: 11, align: "right", mono: !now });
    r.slice(0, MAXC).forEach((v, j) => {
      const x = x0 + j * cs; alpha(ctx, 0.85, () => { ctx.fillStyle = v ? c.ok : c.fa; ctx.fillRect(x, y, cs - 2, cs - 2); });
      txt(ctx, v ? "✓" : "✗", x + cs / 2 - 1, y + cs * 0.72, { color: "#fff", size: Math.min(12, cs * 0.7), align: "center", w: "700" });
    });
    if (r.length > MAXC) txt(ctx, `… +${r.length - MAXC}`, x0 + MAXC * cs + 4, y + cs * 0.72, { color: c.muted, size: 11 });
  });
  const kmax = Math.min(25, Math.max(6, Math.ceil(Math.log(0.01) / Math.log(1 - p)))), ks = range(1, kmax);
  const rel = ks.map(k => (S5.done ? (S5.hist[k] || 0) / S5.done : 0)), ymax = Math.max(p, ...rel) * 1.18;
  const Q = new Plot(ctx, c, pbox(P[1], { l: 48, t: 30, b: 40 }), [0.4 - sh, kmax + 0.6 - sh], [0, ymax]);
  Q.axes({ xt: kmax <= 13 ? ks.map(k => k - sh) : niceTicks(1 - sh, kmax - sh, 8), yt: niceTicks(0, ymax, 4), xlabel: sh ? tr("실패 횟수 X − 1 (B&H)", "failures X − 1 (B&H)") : tr("전송 횟수 X", "transmissions X") });
  txt(ctx, tr("비율과 PMF", "fraction and PMF"), P[1].x + 48, P[1].y + 16, { color: c.ink, size: 12, w: "600" });
  if (S5.done) Q.bars(ks.map(k => k - sh), rel, { color: "miss", w: 0.66, alpha: 0.7 });
  ks.forEach(k => dot(ctx, Q.X(k - sh), Q.Y((1 - p) ** (k - 1) * p), 4, c.sig));
  Q.legend([["sig", tr("PMF (계산)", "PMF (computed)")], ["miss", tr(`simulation ${S5.done.toLocaleString()}개`, `simulation, ${S5.done.toLocaleString()}`)]], { w: 165 });
});
function read5() {
  const p = S5.p, t3 = fx((1 - p) ** 3, 4);
  if (!S5.done) { $("r5").textContent = tr(`p = ${fx(p, 2)}: P(X = 1) = ${fx(p, 4)}, P(X > 3) = (1 − p)³ = ${t3}. '▶ 재생'을 누르세요.`, `p = ${fx(p, 2)}: P(X = 1) = ${fx(p, 4)}, P(X > 3) = (1 − p)³ = ${t3}. Press '▶ Play'.`); return; }
  const m = S5.sum / S5.done, f3 = fx(S5.over3 / S5.done, 4), D = S5.done.toLocaleString();
  $("r5").textContent = S5.mode === "X"
    ? tr(`packet ${D}개: 평균 전송 ${fx(m, 3)}번 (5장의 1/p = ${fx(1 / p, 3)}), X > 3인 비율 ${f3} (계산 (1 − p)³ = ${t3})`, `${D} packets: mean ${fx(m, 3)} transmissions (chapter 5: 1/p = ${fx(1 / p, 3)}), fraction with X > 3 ${f3} (computed (1 − p)³ = ${t3})`)
    : tr(`packet ${D}개: 평균 실패 ${fx(m - 1, 3)}번 (B&H의 (1 − p)/p = ${fx((1 - p) / p, 3)}), X − 1 > 2인 비율 ${f3} (계산 ${t3})`, `${D} packets: mean ${fx(m - 1, 3)} failures (B&H: (1 − p)/p = ${fx((1 - p) / p, 3)}), fraction with X − 1 > 2 ${f3} (computed ${t3})`);
}
bindRange("i5p", "o5p", v => fx(v, 2), v => { S5.p = v; reset5(); read5(); F5.repaint(); });
bindSeg("i5c", v => { S5.mode = v; read5(); F5.repaint(); });
anim({ play: "b5p", once: "b5o", reset: "b5r", target: "cv5",
  step: (dt, once) => { const more = step5(dt, once); read5(); return more; },
  onReset: () => { reset5(); read5(); }, draw: () => F5.repaint() });
read5();
// 유도 띠: 순서 하나 → 곱 → 꼬리 / derivation strip: one sequence → product → tail
fig("d5a", HS, (ctx, w, h, c) => {
  const cs = Math.min(40, (w - 40) / 4.6), x0 = (w - cs * 4 - 18) / 2, y0 = Math.max(50, h / 2 - cs / 2 - 8);
  ["F", "F", "F", "S"].forEach((s, i) => {
    const x = x0 + i * (cs + 6), ok = s === "S";
    alpha(ctx, 0.85, () => { ctx.fillStyle = ok ? c.ok : c.fa; ctx.fillRect(x, y0, cs, cs); });
    txt(ctx, ok ? "✓" : "✗", x + cs / 2, y0 + cs / 2 + 7, { color: "#fff", size: 20, align: "center", w: "700" });
    txt(ctx, String(i + 1), x + cs / 2, y0 + cs + 16, { color: c.muted, size: 11, align: "center", mono: true });
  });
  txt(ctx, tr("전송 1, 2, 3, 4 → X = 4", "transmissions 1, 2, 3, 4 → X = 4"), w / 2, h - 10, { color: c.ink, size: 12, align: "center", w: "600" });
});
fig("d5b", HS, (ctx, w, h, c) => {
  const p = 0.3, xs = range(1, 8), Q = new Plot(ctx, c, stripBox(w, h), [0.4, 8.6], [0, 0.38]);
  Q.axes({ xt: xs, yt: [], grid: false });
  Q.bars(xs, xs.map(k => (1 - p) ** (k - 1) * p), { color: k => k === 4 ? c.ok : c.sig, w: 0.66 });
  Q.label(3.67, 0.7 ** 3 * 0.3, "0.1029", { color: "ok", dy: -5, align: "left", size: 11, mono: true, w: "700" });
  Q.label(1.45, 0.3, "× 0.7 →", { color: "muted", dy: 2, align: "left", size: 11 });
});
fig("d5c", HS, (ctx, w, h, c) => {
  const p = 0.3, pm = k => (1 - p) ** (k - 1) * p, gap = 18, half = (w - 24 - gap) / 2, ymax = 0.36;
  const QL = new Plot(ctx, c, { l: 14, t: 44, w: half, h: h - 70 }, [3.4, 10.6], [0, ymax]);
  QL.axes({ xt: [4, 7, 10], yt: [], grid: false });
  QL.bars(range(4, 10), range(4, 10).map(pm), { color: "fa", w: 0.62, alpha: 0.8 });
  txt(ctx, "X > 3", 14 + half / 2, 40, { color: c.fa, size: 11.5, align: "center", w: "700" });
  const QR = new Plot(ctx, c, { l: 14 + half + gap, t: 44, w: half, h: h - 70 }, [0.4, 7.6], [0, ymax]);
  QR.axes({ xt: [1, 4, 7], yt: [], grid: false });
  QR.bars(range(1, 7), range(1, 7).map(pm), { color: "sig", w: 0.62, alpha: 0.8 });
  range(1, 7).forEach(k => { const v = pm(k + 3) / (1 - p) ** 3; ctx.save(); ctx.strokeStyle = c.miss; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(QR.X(k), QR.Y(v), 4.2, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); });
  const ym = 44 + (h - 70) * 0.55;
  arrow(ctx, 14 + half - 6, ym, 14 + half + gap + 4, ym, c.miss, 1.6, 7);
  txt(ctx, tr("−3칸, ÷0.343", "−3 steps, ÷0.343"), 14 + half + gap + half / 2, 40, { color: c.miss, size: 11, align: "center", w: "700" });
});

/* ---------- §6 hypergeometric: lot과 sample 검사 / hypergeometric: a lot and sampling inspection ---------- */
const S6 = { N: 50, K: 5, n: 10, c: 0, R: rng(66), bad: new Set(), sample: null };
function lot6() { S6.bad = new Set(rng(600 + S6.N).shuffle(range(0, S6.N - 1)).slice(0, S6.K)); }   // 불량 자리는 N마다 고정 / defective positions fixed per N
function draw6() { S6.sample = new Set(S6.R.shuffle(range(0, S6.N - 1)).slice(0, S6.n)); }
const X6 = () => (S6.sample ? [...S6.sample].filter(i => S6.bad.has(i)).length : null);
const F6 = fig("cv6", w => (w >= 640 ? H(w, 0.44, 310, 390) : H(w, 1.2, 580, 760)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 26, 300), L = P[0], cols = 10, rows = Math.ceil(S6.N / cols);
  const cs = Math.min(38, (L.w - 24) / cols, (L.h - 62) / rows), gx = L.x + (L.w - cs * cols) / 2, gy = L.y + 32;
  txt(ctx, tr(`lot: N = ${S6.N}개, 불량 K = ${S6.K}개 (빨강)`, `lot: N = ${S6.N}, defectives K = ${S6.K} (red)`), L.x + 6, L.y + 16, { color: c.ink, size: 12.5, w: "600" });
  for (let i = 0; i < S6.N; i++) {
    const x = gx + (i % cols) * cs + cs / 2, y = gy + Math.floor(i / cols) * cs + cs / 2, bad = S6.bad.has(i);
    dot(ctx, x, y, cs * 0.3, bad ? c.fa : c.bg, bad ? c.fa : c.muted);
    if (S6.sample && S6.sample.has(i)) { ctx.save(); ctx.strokeStyle = c.miss; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y, cs * 0.45, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
  }
  const X = X6();
  txt(ctx, X !== null ? tr(`주황 고리 = sample ${S6.n}개, 그중 불량 ${X}개`, `orange rings = sample of ${S6.n}, ${X} defective`) : tr("'sample 뽑기'를 누르세요", "Press 'Draw a sample'"), L.x + 6, gy + rows * cs + 18, { color: X !== null ? c.miss : c.muted, size: 11.5 });
  const D = Dist.hypergeom(S6.N, S6.K, S6.n), [k0, k1] = D.support();
  let hi = k0; for (let k = k0; k <= k1; k++) if (D.pmf(k) >= 1e-3 || k <= S6.c + 1 || k === X) hi = k;
  hi = Math.min(k1, Math.max(hi, k0 + 3));
  const xs = range(k0, hi), ys = xs.map(k => D.pmf(k)), ymax = Math.max(...ys) * 1.22;
  const Q = new Plot(ctx, c, pbox(P[1], { l: 48, t: 30, b: 40 }), [k0 - 0.6, hi + 0.6], [0, ymax]);
  Q.axes({ xt: xs.length <= 16 ? xs : niceTicks(k0, hi, 8), yt: niceTicks(0, ymax, 4), xlabel: tr("sample 속 불량 수 k", "defectives in the sample k") });
  txt(ctx, "P(X = k)", P[1].x + 48, P[1].y + 16, { color: c.ink, size: 12, w: "600" });
  Q.bars(xs, ys, { color: k => k <= S6.c ? c.ok : c.sig, w: 0.66, alpha: 0.85 });
  if (X !== null && X <= hi) triDown(ctx, Q.X(X), Q.Y(D.pmf(X)) - 4, 6, c.miss);
  Q.legend([["ok", tr(`받음 (X ≤ ${S6.c})`, `accept (X ≤ ${S6.c})`)], ["sig", tr("돌려보냄", "reject")]].concat(X !== null ? [["miss", tr("▼ 이번 sample", "▼ this sample")]] : []), { w: 140 });
});
function upd6() {
  const D = Dist.hypergeom(S6.N, S6.K, S6.n), acc = D.cdf(S6.c), X = X6();
  let s = `N = ${S6.N}, K = ${S6.K}, n = ${S6.n}:  P(X = 0) = ${fx(D.pmf(0), 4)},  ` +
    tr(`받을 확률 P(X ≤ ${S6.c}) = ${fx(acc, 4)}, 돌려보낼 확률 ${fx(1 - acc, 4)}`, `acceptance P(X ≤ ${S6.c}) = ${fx(acc, 4)}, rejection ${fx(1 - acc, 4)}`);
  if (X !== null) s += "\n" + tr(`이번 sample: 불량 ${X}개 → ${X <= S6.c ? "받음" : "돌려보냄"}`, `this sample: ${X} defective → ${X <= S6.c ? "accept" : "reject"}`);
  $("r6").textContent = s; F6.repaint();
}
function limits6() {   // K, n ≤ N, c ≤ n를 지키고 slider를 맞춘다 / keep K, n ≤ N and c ≤ n, and sync the sliders
  S6.K = Math.min(S6.K, S6.N); S6.n = Math.min(S6.n, S6.N); S6.c = Math.min(S6.c, S6.n);
  [["i6K", "o6K", S6.N, S6.K], ["i6n", "o6n", S6.N, S6.n], ["i6c", "o6c", S6.n, S6.c]].forEach(([id, o, mx, v]) => { const el = $(id); el.max = mx; el.value = v; $(o).textContent = v; });
}
bindRange("i6N", "o6N", String, v => { S6.N = v; limits6(); lot6(); S6.sample = null; upd6(); });
bindRange("i6K", "o6K", String, v => { S6.K = Math.min(v, S6.N); lot6(); S6.sample = null; upd6(); });
bindRange("i6n", "o6n", String, v => { S6.n = Math.min(v, S6.N); limits6(); S6.sample = null; upd6(); });
bindRange("i6c", "o6c", String, v => { S6.c = Math.min(v, S6.n); upd6(); });
$("b6s").addEventListener("click", () => { draw6(); upd6(); });
limits6(); lot6(); upd6();

/* ---------- §7 discrete uniform: PMF·CDF와 두 기기의 m × m 칸 / PMF, CDF and the m × m grid of two devices ---------- */
const S7 = { m: 8, ev: "eq", j: 4 };
const EV7 = {
  eq: { f: (x, y) => x === y, tex: m => `P(X = Y) = \\frac{${m}}{${m * m}} = \\frac{1}{${m}} \\approx ${fx(1 / m, 4)}` },
  near: { f: (x, y) => Math.abs(x - y) <= 1, tex: m => `P(|X - Y| \\le 1) = \\frac{${m} + 2 \\cdot ${m - 1}}{${m * m}} = \\frac{${3 * m - 2}}{${m * m}} \\approx ${fx((3 * m - 2) / (m * m), 4)}` },
  xle: { f: (x, y, j) => x <= j, tex: (m, j) => `P(X \\le ${j}) = F_X(${j}) = \\frac{${j}}{${m}} = \\frac{${j * m}}{${m * m}} \\approx ${fx(j / m, 4)}` },
  max: { f: (x, y, j) => Math.max(x, y) <= j, tex: (m, j) => `P(\\max(X, Y) \\le ${j}) = \\left(\\frac{${j}}{${m}}\\right)^2 = \\frac{${j * j}}{${m * m}} \\approx ${fx(j * j / (m * m), 4)}` }
};
const F7 = fig("cv7", w => (w >= 640 ? H(w, 0.46, 320, 400) : H(w, 1.3, 620, 780)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 26, 300), m = S7.m, L = P[0], xs = range(1, m), hl = k => S7.ev === "xle" && k <= S7.j;
  const up = { x: L.x, y: L.y, w: L.w, h: L.h * 0.5 }, dn = { x: L.x, y: L.y + L.h * 0.5, w: L.w, h: L.h * 0.5 };
  const Q1 = new Plot(ctx, c, pbox(up, { l: 46, t: 28, b: 28 }), [0.4, m + 0.6], [0, 1.35 / m]);
  Q1.axes({ xt: xs, yt: [[0, "0"], [1 / m, `1/${m}`]] });
  Q1.bars(xs, xs.map(() => 1 / m), { color: k => hl(k) ? c.ok : c.sig, w: 0.6, alpha: 0.85 });
  txt(ctx, tr("PMF: 모두 1/m", "PMF: each 1/m"), up.x + 46, up.y + 16, { color: c.ink, size: 12, w: "600" });
  const Q2 = new Plot(ctx, c, pbox(dn, { l: 46, t: 28, b: 34 }), [0.4, m + 0.6], [0, 1.12]);
  Q2.axes({ xt: xs, yt: [0, 0.5, 1] });
  txt(ctx, tr("CDF: 1/m씩 오르는 계단", "CDF: a staircase rising by 1/m"), dn.x + 46, dn.y + 16, { color: c.ink, size: 12, w: "600" });
  line(ctx, [[Q2.X(0.4), Q2.Y(0)], [Q2.X(1), Q2.Y(0)]], c.sig, 2);
  Q2.steps(xs, xs.map(k => k / m), { color: "sig" });
  if (S7.ev === "xle") { line(ctx, [[Q2.X(0.4), Q2.Y(S7.j / m)], [Q2.X(S7.j), Q2.Y(S7.j / m)]], c.ok, 1.3, [4, 3]); dot(ctx, Q2.X(S7.j), Q2.Y(S7.j / m), 5, c.ok); }
  const R = P[1], gs = Math.min((R.w - 50) / m, (R.h - 70) / m), gx = R.x + 34 + (R.w - 44 - gs * m) / 2, gy = R.y + 44;
  txt(ctx, tr("두 기기 (X →, Y ↓): 칸마다 1/m²", "two devices (X →, Y ↓): each cell 1/m²"), R.x + 6, R.y + 16, { color: c.ink, size: 12, w: "600" });
  let cnt = 0;
  for (let y = 1; y <= m; y++) for (let x = 1; x <= m; x++) {
    const on = EV7[S7.ev].f(x, y, S7.j), X0 = gx + (x - 1) * gs, Y0 = gy + (y - 1) * gs; if (on) cnt++;
    if (on) alpha(ctx, 0.55, () => { ctx.fillStyle = c.ok; ctx.fillRect(X0 + 1, Y0 + 1, gs - 2, gs - 2); });
    ctx.save(); ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.strokeRect(X0 + 0.5, Y0 + 0.5, gs - 1, gs - 1); ctx.restore();
  }
  xs.forEach(k => { txt(ctx, String(k), gx + (k - 0.5) * gs, gy - 6, { color: c.muted, size: 10.5, align: "center", mono: true }); txt(ctx, String(k), gx - 6, gy + (k - 0.5) * gs + 4, { color: c.muted, size: 10.5, align: "right", mono: true }); });
  txt(ctx, tr(`초록 ${cnt}칸 / ${m * m}칸`, `green: ${cnt} of ${m * m} cells`), gx, gy + m * gs + 18, { color: c.ok, size: 12, w: "700" });
});
function upd7() { setTex("r7", EV7[S7.ev].tex(S7.m, S7.j)); F7.repaint(); }
bindRange("i7m", "o7m", String, v => { S7.m = v; const el = $("i7j"); el.max = v; if (S7.j > v) { S7.j = v; el.value = v; $("o7j").textContent = v; } upd7(); });
bindSeg("i7e", v => { S7.ev = v; upd7(); });
bindRange("i7j", "o7j", String, v => { S7.j = Math.min(v, S7.m); upd7(); });
upd7();

/* ---------- §8 hypergeometric과 binomial: lot 크기에 따른 차이 / hypergeometric against binomial as the lot grows ---------- */
const NS8 = [20, 50, 100, 200, 500, 1000, 2000, 5000];
const S8 = { i: 1, p: 0.1, n: 10 };
function dists8(N) { const K = Math.round(S8.p * N); return { K, Hg: Dist.hypergeom(N, K, S8.n), Bn: Dist.binom(S8.n, K / N) }; }
function gap8(N) { const { Hg, Bn } = dists8(N); let g = 0; for (let k = 0; k <= S8.n; k++) g = Math.max(g, Math.abs(Hg.pmf(k) - Bn.pmf(k))); return g; }
const F8 = fig("cv8", w => (w >= 640 ? H(w, 0.42, 310, 380) : H(w, 1.15, 560, 720)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 26, 300), N = NS8[S8.i], { K, Hg, Bn } = dists8(N), big = k => Math.max(Hg.pmf(k), Bn.pmf(k)) > 1e-3;
  let k0 = 0, k1 = 0; for (let k = 0; k <= S8.n; k++) if (big(k)) k1 = k; for (let k = S8.n; k >= 0; k--) if (big(k)) k0 = k;
  k1 = Math.max(k1, Math.min(S8.n, k0 + 3));
  const xs = range(k0, k1), ymax = Math.max(...xs.map(k => Math.max(Hg.pmf(k), Bn.pmf(k)))) * 1.25;
  const Q = new Plot(ctx, c, pbox(P[0], { l: 50, t: 30, b: 40 }), [k0 - 0.6, k1 + 0.6], [0, ymax]);
  Q.axes({ xt: xs.length <= 16 ? xs : niceTicks(k0, k1, 8), yt: niceTicks(0, ymax, 4), xlabel: tr("sample 속 불량 수 k", "defectives in the sample k") });
  txt(ctx, "P(X = k)", P[0].x + 50, P[0].y + 16, { color: c.ink, size: 12, w: "600" });
  Q.bars(xs, xs.map(k => Hg.pmf(k)), { color: "sig", w: 0.62, alpha: 0.75 });
  xs.forEach(k => dot(ctx, Q.X(k), Q.Y(Bn.pmf(k)), 4.5, c.vio));
  Q.legend([["sig", `HGeom(${N}, ${K}, ${S8.n})`], ["vio", `Bin(${S8.n}, ${fx(K / N, 2)})`]], { w: 150 });
  const gaps = NS8.map(gap8), gm = Math.max(...gaps) * 1.15;
  const R = new Plot(ctx, c, pbox(P[1], { l: 56, t: 30, b: 40 }), [Math.log10(14), Math.log10(7500)], [0, gm]);
  R.axes({ xt: NS8.map(v => [Math.log10(v), String(v)]), yt: niceTicks(0, gm, 4), xlabel: tr("lot 크기 N (log 눈금)", "lot size N (log scale)") });
  txt(ctx, tr("두 PMF의 가장 큰 차이", "largest gap between the two PMFs"), P[1].x + 56, P[1].y + 16, { color: c.ink, size: 12, w: "600" });
  line(ctx, NS8.map((v, i) => [R.X(Math.log10(v)), R.Y(gaps[i])]), c.sig, 1.6);
  NS8.forEach((v, i) => dot(ctx, R.X(Math.log10(v)), R.Y(gaps[i]), i === S8.i ? 6.5 : 3.5, i === S8.i ? c.fa : c.sig));
  R.label(Math.log10(N), gaps[S8.i], fx(gaps[S8.i], 4), { color: "fa", dx: 9, dy: -7, size: 11.5, mono: true, w: "700" });
});
function upd8() {
  const N = NS8[S8.i], { K, Hg, Bn } = dists8(N), g = fx(gap8(N), 4), r = fx((N - S8.n) / (N - 1), 4), q = fx(100 * S8.n / N, 1);
  $("r8").textContent = tr(`N = ${N}, K = ${K}, n = ${S8.n} (n/N = ${q}%): P(X = 0)는 hypergeometric ${fx(Hg.pmf(0), 4)}, binomial ${fx(Bn.pmf(0), 4)}. 가장 큰 차이 ${g}, variance 비 (N − n)/(N − 1) = ${r}`,
    `N = ${N}, K = ${K}, n = ${S8.n} (n/N = ${q}%): P(X = 0) is ${fx(Hg.pmf(0), 4)} (hypergeometric) and ${fx(Bn.pmf(0), 4)} (binomial). Largest gap ${g}; variance ratio (N − n)/(N − 1) = ${r}`);
  F8.repaint();
}
bindRange("i8N", "o8N", v => String(NS8[v]), v => { S8.i = v; upd8(); });
bindSeg("i8p", v => { S8.p = +v; upd8(); });
bindRange("i8n", "o8n", String, v => { S8.n = v; upd8(); });
upd8();
