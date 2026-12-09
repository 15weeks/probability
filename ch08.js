/* 8장 Gaussian과 Q-function: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 8, the Gaussian and the Q-function: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation = 주황 (c.miss), 구하는 넓이 = 초록 (c.ok), 오류·꼬리·threshold = 빨강 (c.fa),
   평균·MAP threshold·bound = 보라 (c.vio) / theory blue, simulation orange, the area being computed green, errors, tails and thresholds red,
   means, the MAP threshold and bounds violet.
   이 장에서만 쓰는 도움 함수 (phi, gpdf, lin, sci, leg, strip 등)는 이 파일 안에 둔다 / chapter-only helpers (phi, gpdf, lin, sci, leg, strip …) live in this file */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const SQ2PI = 2.5066282746310002;
const phi = z => Math.exp(-0.5 * z * z) / SQ2PI;                // standard normal PDF φ
const gpdf = (x, m, s) => phi((x - m) / s) / s;                  // N(m, s²) PDF
const lin = d => Math.pow(10, d / 10);                           // dB → 비 / dB → ratio
const ease = u => u * u * (3 - 2 * u);                           // 부드러운 움직임 / smooth step
const tn = (v, d) => fx(v, d).replace(/−/g, "-");                // KaTeX에 넣는 숫자 (ASCII 빼기) / numbers for KaTeX (ASCII minus)
const SUPS = { "-": "⁻", "−": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sup = n => String(n).split("").map(ch => SUPS[ch] ?? ch).join("");
// 3.17×10⁻⁵ 꼴; 0.001 ≤ v < 10이면 보통 소수 / 3.17×10⁻⁵ style; plain decimals for 0.001 ≤ v < 10
function sci(v, sig = 3) {
  if (!(v > 0) || !isFinite(v)) return v === 0 ? "0" : "—";
  if (v >= 1e-3 && v < 10) return String(+v.toPrecision(sig));
  let e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e);
  if (+m.toFixed(sig - 1) >= 10) { m /= 10; e += 1; }
  const ms = String(+m.toFixed(sig - 1));
  return (ms === "1" ? "" : ms + "×") + "10" + sup(e);
}
const pv = v => (v >= 0.01 ? fx(v, 4) : sci(v, 3));               // 확률 쓰기 / write a probability
const logTicks = (a, b, step = 1) => { const t = []; for (let e = b; e >= a; e -= step) t.push([e, e === 0 ? "1" : "10" + sup(e)]); return t; };
// log 축: 눈금 글자를 sans 글꼴로 따로 쓴다 / log axis: tick labels drawn separately in the sans font
function logAxes(P, ctx, c, o, ticks) {
  P.axes({ ...o, yt: ticks.map(([v]) => [v, ""]) });
  ticks.forEach(([v, s]) => txt(ctx, s, P.b.l - 5, P.Y(v) + 4, { color: c.muted, align: "right", size: 10.5 }));
}
// 범례: items = [[색 key, 글, "line" | "dash" | "dot" | "box"], …] / legend items
function leg(ctx, c, items, x, y) {
  alpha(ctx, 0.85, () => { ctx.fillStyle = c.bg; ctx.fillRect(x - 5, y - 14, legW(ctx, items) + 8, items.length * 17 + 4); });   // 옅은 바탕 / light backing
  items.forEach(([k, s, kind], i) => {
    const yy = y + i * 17, colr = c[k] || k;
    if (kind === "line" || kind === "dash") line(ctx, [[x, yy - 4], [x + 18, yy - 4]], colr, 2.4, kind === "dash" ? [5, 3] : null);
    else if (kind === "dot") dot(ctx, x + 9, yy - 4, 4.5, colr);
    else alpha(ctx, 0.7, () => { ctx.fillStyle = colr; ctx.fillRect(x + 2, yy - 9, 14, 10); });
    txt(ctx, s, x + 24, yy, { color: c.ink, size: 11.5, halo: c.bg });
  });
}
const legW = (ctx, items) => 26 + Math.max(...items.map(it => txtW(ctx, it[1], { size: 11.5 })));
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

/* ---------- §1 Gaussian PDF: μ와 σ / the Gaussian PDF: μ and σ ---------- */
const S1 = { mu: 0, s: 1 };
const F1 = fig("cv1", w => H(w, 0.48, 280, 380), (ctx, w, h, c) => {
  const P = new Plot(ctx, c, plotBox(w, h, { l: 46, b: 40, t: 20, r: 14 }), [-8, 8], [0, 1.1]);
  P.axes({ xt: [-8, -6, -4, -2, 0, 2, 4, 6, 8], yt: [0, 0.2, 0.4, 0.6, 0.8, 1], xlabel: "x" });
  const { mu, s } = S1, pk = 1 / (s * SQ2PI), f = x => gpdf(x, mu, s), yi = f(mu + s);
  P.curve(phi, -8, 8, { color: "muted", dash: [5, 4], lw: 1.4, n: 300 });
  P.vline(mu, { color: "vio", dash: [5, 4] });
  P.curve(f, -8, 8, { color: "sig", lw: 2.6, n: 600 });
  // inflection point 사이 2σ 화살표 / the 2σ arrow between the inflection points
  const xm = P.X(mu), xl = P.X(mu - s), xr = P.X(mu + s), ya = P.Y(yi) + 16;
  arrow(ctx, xm, ya, xl + 1, ya, c.vio, 1.6, 7); arrow(ctx, xm, ya, xr - 1, ya, c.vio, 1.6, 7);
  txt(ctx, `2σ = ${fx(2 * s, 2)}`, xm, ya + 16, { color: c.vio, size: 11.5, align: "center", w: "700", halo: c.bg });
  dot(ctx, xl, P.Y(yi), 5, c.vio); dot(ctx, xr, P.Y(yi), 5, c.vio);
  // 꼭대기 / the peak
  dot(ctx, xm, P.Y(pk), 4.5, c.sig);
  const right = mu < 2;
  txt(ctx, `1/(σ√(2π)) = ${fx(pk, 3)}`, xm + (right ? 10 : -10), P.Y(pk) + 4, { color: c.sig, size: 12, w: "700", align: right ? "left" : "right", halo: c.bg });
  txt(ctx, "μ", xm + 5, P.Y(0) - 6, { color: c.vio, size: 13, w: "700", it: true });
  const items = [["sig", "f_X(x)", "line"], ["muted", "N(0, 1)", "dash"], ["vio", "μ, μ ± σ", "dot"]];
  leg(ctx, c, items, mu >= 0 ? P.b.l + 8 : P.b.l + P.b.w - legW(ctx, items) - 4, P.b.t + 12);
});
function upd1() {
  const { mu, s } = S1, pk = 1 / (s * SQ2PI), area = Num.integrate(x => gpdf(x, mu, s), mu - 10 * s, mu + 10 * s, 4000);
  $("r1").textContent = tr(`N(${fx(mu, 1)}, ${fx(s, 2)}²): 꼭대기 높이 1/(σ√(2π)) = ${fx(pk, 4)} · inflection point μ ± σ = ${fx(mu - s, 2)}, ${fx(mu + s, 2)} · 절반 높이에서 잰 폭 2.355σ = ${fx(2.3548 * s, 3)} · 넓이 = ${fx(area, 4)}`,
    `N(${fx(mu, 1)}, ${fx(s, 2)}²): peak height 1/(σ√(2π)) = ${fx(pk, 4)} · inflection points μ ± σ = ${fx(mu - s, 2)}, ${fx(mu + s, 2)} · width at half height 2.355σ = ${fx(2.3548 * s, 3)} · area = ${fx(area, 4)}`);
  F1.repaint();
}
bindRange("i1m", "o1m", v => fx(v, 1), v => { S1.mu = v; upd1(); });
bindRange("i1s", "o1s", v => fx(v, 2), v => { S1.s = v; upd1(); });
upd1();

/* ---------- §2 표준화: 옮기고 줄이기 (움직임) / standardizing: shift and rescale (animated) ---------- */
const S2 = { mu: 5, s: 2, a: 6, b: 9, t: 0 };
function st2() {   // 지금 곡선의 평균 m과 폭 w, 단계 ph / current mean m, width w and phase ph
  const t = S2.t;
  if (t <= 1) { const u = ease(t); return { m: S2.mu * (1 - u), w: S2.s, ph: t <= 0.001 ? 0 : 1 }; }
  const u = ease(t - 1); return { m: 0, w: S2.s + (1 - S2.s) * u, ph: t >= 1.999 ? 3 : 2 };
}
const F2 = fig("cv2", w => H(w, 0.5, 300, 400), (ctx, w, h, c) => {
  const { mu, s, a, b } = S2, S = st2(), map = x => S.m + (x - mu) * S.w / s;
  const x0 = Math.min(-4.2, mu - 4 * s), x1 = Math.max(4.2, mu + 4 * s), ymax = Math.max(phi(0), 1 / (s * SQ2PI)) * 1.25;
  const P = new Plot(ctx, c, plotBox(w, h, { l: 46, b: 40, t: 34, r: 14 }), [x0, x1], [0, ymax]);
  P.axes({ xt: niceTicks(x0, x1, 8), yt: niceTicks(0, ymax, 4), xlabel: tr("x (끝에서는 z)", "x (z at the end)") });
  const f = x => gpdf(x, S.m, S.w), A = map(a), B = map(b);
  alpha(ctx, 0.55, () => P.curve(x => gpdf(x, mu, s), x0, x1, { color: "sig", dash: [5, 4], lw: 1.4, n: 300 }));
  P.curve(phi, x0, x1, { color: "muted", dash: [2, 3], lw: 1.4, n: 300 });
  P.area(f, A, B, { color: "ok", alpha: 0.45 });
  P.curve(f, x0, x1, { color: "sig", lw: 2.6, n: 500 });
  // 평균과 ± 폭 / the mean and ± one width
  P.vline(S.m, { color: "vio", dash: [5, 4] });
  const yi = P.Y(f(S.m + S.w));
  arrow(ctx, P.X(S.m), yi, P.X(S.m + S.w), yi, c.vio, 1.5, 6); arrow(ctx, P.X(S.m), yi, P.X(S.m - S.w), yi, c.vio, 1.5, 6);
  // 끝점 (초록) / the end points (green)
  [[A, -1], [B, 1]].forEach(([X, side]) => {
    line(ctx, [[P.X(X), P.Y(0)], [P.X(X), P.Y(f(X))]], c.ok, 2);
    txt(ctx, fx(X, 2), P.X(X) + side * 5, P.Y(0) - 6, { color: c.ok, size: 12, w: "700", align: side < 0 ? "right" : "left", halo: c.bg });
  });
  const pz = Num.Phi((b - mu) / s) - Num.Phi((a - mu) / s), xc = (A + B) / 2;
  txt(ctx, `${tr("넓이", "area")} ${fx(pz, 4)}`, P.X(xc), Math.max(P.b.t + 14, P.Y(f(xc)) - 10), { color: c.ok, size: 12.5, w: "700", align: "center", halo: c.bg });
  const T = [tr(`X ~ N(${fx(mu, 1)}, ${fx(s, 1)}²): 처음 곡선, event ${a} < X ≤ ${b}`, `X ~ N(${fx(mu, 1)}, ${fx(s, 1)}²): the starting curve, event ${a} < X ≤ ${b}`),
    tr(`① X − μ: 왼쪽으로 μ = ${fx(mu, 1)}만큼 옮김 (모양 그대로)`, `① X − μ: shift left by μ = ${fx(mu, 1)} (same shape)`),
    tr(`② (X − μ)/σ: 폭 σ = ${fx(s, 1)}을 1로 (높이는 반대로)`, `② (X − μ)/σ: width σ = ${fx(s, 1)} becomes 1 (height the opposite way)`),
    tr("Z = (X − μ)/σ ~ N(0, 1): 초록 넓이는 그대로", "Z = (X − μ)/σ ~ N(0, 1): the green area is unchanged")][S.ph];
  txt(ctx, T, 14, 18, { color: c.ink, size: 12.5, w: "600" });
  leg(ctx, c, [["sig", tr("지금", "now"), "line"], ["sig", tr("처음 X", "start X"), "dash"], ["muted", "N(0, 1)", "dash"], ["ok", "event", "box"]], P.b.l + 8, P.b.t + 12);
});
function read2() {
  const { mu, s, a, b } = S2, za = (a - mu) / s, zb = (b - mu) / s, pa = Num.Phi(za), pb = Num.Phi(zb);
  readMix("r2", [{ tex: `P(${a} < X \\le ${b}) = P\\big(${tn(za, 2)} < Z \\le ${tn(zb, 2)}\\big) = \\Phi(${tn(zb, 2)}) - \\Phi(${tn(za, 2)}) = ${tn(pb, 4)} - ${tn(pa, 4)} = ${tn(pb - pa, 4)}` }]);
}
const setT2 = t => { S2.t = t; $("i2t").value = t; $("o2t").textContent = fx(t, 2); };
bindRange("i2m", "o2m", v => fx(v, 1), v => { S2.mu = v; read2(); F2.repaint(); });
bindRange("i2s", "o2s", v => fx(v, 1), v => { S2.s = v; read2(); F2.repaint(); });
bindRange("i2t", "o2t", v => fx(v, 2), v => { S2.t = v; F2.repaint(); });
anim({ play: "b2p", reset: "b2r", target: "cv2",
  step: dt => { setT2(Math.min(2, S2.t + dt * 0.55)); return S2.t < 2; },
  onReset: () => setT2(0), draw: () => F2.repaint() });
// 끝까지 간 뒤 재생을 누르면 처음부터 / pressing play at the end starts over
$("b2p").addEventListener("click", () => { if (S2.t >= 2) setT2(0); });
read2();

/* §2 유도 띠: 같은 넓이 0.9332 / derivation strip: the same area 0.9332 */
const XR2 = [-4, 12], YR2 = [0, 0.43];
const tag2 = (P, ctx, c, s) => txt(ctx, s, P.b.l + P.b.w, P.b.t + 12, { color: c.sig, size: 11.5, w: "700", align: "right" });
strip("d2a", XR2, YR2, (P, ctx, w, h, c) => {
  const f = x => gpdf(x, 5, 2);
  P.area(f, -4, 8, { color: "ok", alpha: 0.45 }); P.curve(f, -4, 12, { color: "sig", lw: 2.2 }); P.vline(8, { color: "ok", dash: [4, 3] });
  stripAxis(P, ctx, c, [[0, "0"], [5, "5"], [8, "8"]]); tag2(P, ctx, c, "N(5, 2²)");
  P.label(5, 0.06, "0.9332", { color: "ok", size: 12, w: "700", align: "center" });
});
strip("d2b", XR2, YR2, (P, ctx, w, h, c) => {
  const f = x => gpdf(x, 0, 2);
  P.area(f, -4, 3, { color: "ok", alpha: 0.45 }); P.curve(f, -4, 12, { color: "sig", lw: 2.2 }); P.vline(3, { color: "ok", dash: [4, 3] });
  stripAxis(P, ctx, c, [[0, "0"], [3, "3"]]); tag2(P, ctx, c, "N(0, 2²)");
  P.label(0, 0.06, "0.9332", { color: "ok", size: 12, w: "700", align: "center" });
});
strip("d2c", XR2, YR2, (P, ctx, w, h, c) => {
  P.area(phi, -4, 1.5, { color: "ok", alpha: 0.45 }); P.curve(phi, -4, 12, { color: "sig", lw: 2.2 }); P.vline(1.5, { color: "ok", dash: [4, 3] });
  stripAxis(P, ctx, c, [[0, "0"], [1.5, "1.5"]]); tag2(P, ctx, c, "N(0, 1)");
  P.label(0, 0.1, "0.9332", { color: "ok", size: 12, w: "700", align: "center" });
});

/* ---------- §3 Φ와 Q: 넓이와 CDF의 높이 / Φ and Q: areas and CDF heights ---------- */
const S3 = { z: 1, mode: "phi" };
const F3 = fig("cv3", w => (w >= 640 ? H(w, 0.42, 290, 360) : H(w, 1.15, 540, 700)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 26, 300), z = S3.z, az = Math.abs(z), m = S3.mode;
  const b0 = Pn[0], L = new Plot(ctx, c, { l: b0.x + 40, t: b0.y + 30, w: b0.w - 50, h: b0.h - 72 }, [-4, 4], [0, 0.46]);
  L.axes({ xt: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yt: [0, 0.1, 0.2, 0.3, 0.4], xlabel: "z" });
  txt(ctx, tr("PDF φ(z): 넓이 = 확률", "PDF φ(z): area = probability"), b0.x + 6, b0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const sh = (a, b, k) => L.area(phi, a, b, { color: k, alpha: 0.45 });
  let lab, col;
  if (m === "phi") { sh(-4, z, "ok"); lab = `Φ(${fx(z, 2)}) = ${pv(Num.Phi(z))}`; col = c.ok; }
  else if (m === "q") { sh(z, 4, "fa"); lab = `Q(${fx(z, 2)}) = ${pv(Num.Q(z))}`; col = c.fa; }
  else if (m === "in") { sh(-az, az, "ok"); lab = `P(|Z| ≤ ${fx(az, 2)}) = ${pv(1 - 2 * Num.Q(az))}`; col = c.ok; }
  else { sh(-4, -az, "fa"); sh(az, 4, "fa"); lab = `P(|Z| > ${fx(az, 2)}) = ${pv(2 * Num.Q(az))}`; col = c.fa; }
  L.curve(phi, -4, 4, { color: "sig", lw: 2.4 });
  const two = m === "in" || m === "out";
  L.vline(two ? az : z, { color: "fa", dash: [5, 4] }); if (two) L.vline(-az, { color: "fa", dash: [5, 4] });
  txt(ctx, lab, L.b.l + 6, L.b.t + 14, { color: col, size: 12.5, w: "700", halo: c.bg });
  // 오른쪽: CDF / right: the CDF
  const b1 = Pn[1], R = new Plot(ctx, c, { l: b1.x + 44, t: b1.y + 30, w: b1.w - 54, h: b1.h - 72 }, [-4, 4], [0, 1.05]);
  R.axes({ xt: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "z" });
  txt(ctx, tr("CDF Φ(z): 높이 = 같은 확률", "CDF Φ(z): height = the same probability"), b1.x + 6, b1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  R.curve(Num.Phi, -4, 4, { color: "sig", lw: 2.4 });
  R.hline(1, { color: "muted", dash: [3, 3] });
  const bar = (x, y0, y1, k) => alpha(ctx, 0.8, () => line(ctx, [[R.X(x), R.Y(y0)], [R.X(x), R.Y(y1)]], c[k], 5));
  const guide = (x, y, xe) => line(ctx, [[R.X(x), R.Y(y)], [R.X(xe), R.Y(y)]], c.muted, 1, [4, 3]);
  if (m === "phi" || m === "q") {
    const F = Num.Phi(z);
    if (m === "phi") bar(z, 0, F, "ok"); else bar(z, F, 1, "fa");
    guide(-4, F, z); dot(ctx, R.X(z), R.Y(F), 5.5, m === "phi" ? c.ok : c.sig);
  } else {
    const lo = Num.Phi(-az), hi = Num.Phi(az), xe = 3.55;
    guide(-az, lo, xe); guide(az, hi, xe);
    if (m === "in") bar(xe, lo, hi, "ok"); else { bar(xe, 0, lo, "fa"); bar(xe, hi, 1, "fa"); }
    dot(ctx, R.X(-az), R.Y(lo), 5, c.sig); dot(ctx, R.X(az), R.Y(hi), 5, c.sig);
  }
});
function read3() {
  const z = S3.z, az = Math.abs(z), m = S3.mode, Z = fx(z, 2), AZ = fx(az, 2);
  let s;
  if (m === "phi") s = tr(`Φ(${Z}) = ${pv(Num.Phi(z))}: z 왼쪽 넓이이자 CDF의 높이. 오른쪽 나머지 Q(${Z}) = ${pv(Num.Q(z))}`, `Φ(${Z}) = ${pv(Num.Phi(z))}: the area left of z and the height of the CDF. The rest on the right, Q(${Z}) = ${pv(Num.Q(z))}`);
  else if (m === "q") s = tr(`Q(${Z}) = 1 − Φ(${Z}) = ${pv(Num.Q(z))} = Φ(${fx(-z, 2)}) (대칭)`, `Q(${Z}) = 1 − Φ(${Z}) = ${pv(Num.Q(z))} = Φ(${fx(-z, 2)}) (symmetry)`);
  else if (m === "in") s = `P(|Z| ≤ ${AZ}) = 1 − 2Q(${AZ}) = ${pv(1 - 2 * Num.Q(az))}`;
  else s = `P(|Z| > ${AZ}) = 2Q(${AZ}) = ${pv(2 * Num.Q(az))}`;
  const k = [1, 2, 3].find(v => Math.abs(az - v) < 0.005);
  if (k && (m === "in" || m === "out")) s += tr(` ← 68–95–99.7의 ${["", "68", "95", "99.7"][k]}`, ` ← the ${["", "68", "95", "99.7"][k]} of 68–95–99.7`);
  $("r3").textContent = s;
}
bindSeg("i3m", v => { S3.mode = v; read3(); F3.repaint(); });
bindRange("i3z", "o3z", v => fx(v, 2), v => { S3.z = v; $("i3k").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); read3(); F3.repaint(); });
bindSeg("i3k", v => { S3.z = +v; $("i3z").value = v; $("o3z").textContent = fx(+v, 2); read3(); F3.repaint(); });
read3();

/* ---------- §4 깊은 꼬리: log 눈금의 Q, bound, Q⁻¹ / deep tails: Q on a log scale, bounds, Q⁻¹ ---------- */
const S4 = { lp: -6 };
function dur(sec) {   // 초를 읽기 좋은 단위로 / seconds in a readable unit
  const U = LANG === "en" ? [[" μs", 1e-6], [" ms", 1e-3], [" s", 1], [" min", 60], [" h", 3600], [" days", 86400], [" years", 31557600]]
    : [["μs", 1e-6], ["ms", 1e-3], ["초", 1], ["분", 60], ["시간", 3600], ["일", 86400], ["년", 31557600]];
  let k = 0; while (k + 1 < U.length && sec >= U[k + 1][1]) k++;
  const v = sec / U[k][1]; return (v >= 100 ? fx(v, 0) : v >= 10 ? fx(v, 1) : fx(v, 2)) + U[k][0];
}
const F4 = fig("cv4", w => H(w, 0.52, 300, 420), (ctx, w, h, c) => {
  const P = new Plot(ctx, c, plotBox(w, h, { l: 60, b: 40, t: 20, r: 14 }), [0, 7.5], [-12.8, 0.3]);
  logAxes(P, ctx, c, { xt: [0, 1, 2, 3, 4, 5, 6, 7], xlabel: "z", ylabel: tr("꼬리 확률 (log 눈금)", "tail probability (log scale)") }, logTicks(-12, 0, 2));
  const lg = Math.log10;
  P.curve(z => lg(0.5 * Math.exp(-z * z / 2)), 0, 7.5, { color: "muted", dash: [6, 4], lw: 1.6, n: 200 });
  P.curve(z => lg(phi(z) / z), 0.35, 7.5, { color: "vio", dash: [5, 4], lw: 1.8, n: 200 });
  P.curve(z => lg(Num.Q(z)), 0, 7.5, { color: "sig", lw: 2.6, n: 300 });
  for (let k = 1; k <= 7; k++) {
    const q = Num.Q(k); dot(ctx, P.X(k), P.Y(lg(q)), 3.5, c.sig);
    if (k >= 2) txt(ctx, sci(q, 3), P.X(k) - 6, P.Y(lg(q)) + 15, { color: c.sig, size: 10.5, align: "right", halo: c.bg });
  }
  const p = Math.pow(10, S4.lp), z = Num.QInv(p);
  P.hline(S4.lp, { color: "fa", dash: [5, 4] }); P.vline(z, { color: "fa", dash: [5, 4] }); dot(ctx, P.X(z), P.Y(S4.lp), 6, c.fa);
  const rt = z < 5.2;
  txt(ctx, `z = Q⁻¹(p) = ${fx(z, 3)}`, P.X(z) + (rt ? 9 : -9), P.Y(S4.lp) - 9, { color: c.fa, size: 12.5, w: "700", align: rt ? "left" : "right", halo: c.bg });
  const items = [["sig", "Q(z)", "line"], ["vio", tr("φ(z)/z (위 bound)", "φ(z)/z (upper bound)"), "dash"], ["muted", "½ exp(−z²/2)", "dash"], ["fa", tr("목표 p와 그 z", "target p and its z"), "dash"]];
  leg(ctx, c, items, P.b.l + P.b.w - legW(ctx, items) - 4, P.b.t + 14);
});
function read4() {
  const p = Math.pow(10, S4.lp), z = Num.QInv(p), sec = 1 / (p * 1e6);
  $("r4").textContent = tr(`p = ${sci(p, 3)} → z = Q⁻¹(p) = ${fx(z, 3)} · φ(z)/z = ${sci(phi(z) / z, 3)}, ½ exp(−z²/2) = ${sci(0.5 * Math.exp(-z * z / 2), 3)} · comparator (σ = 1 mV, 1초에 10⁶번 sample): threshold ${fx(z, 2)} mV → 평균 ${dur(sec)}에 한 번 잘못된 trigger`,
    `p = ${sci(p, 3)} → z = Q⁻¹(p) = ${fx(z, 3)} · φ(z)/z = ${sci(phi(z) / z, 3)}, ½ exp(−z²/2) = ${sci(0.5 * Math.exp(-z * z / 2), 3)} · comparator (σ = 1 mV, 10⁶ samples per second): threshold ${fx(z, 2)} mV → one false trigger every ${dur(sec)} on average`);
}
bindRange("i4p", "o4p", v => sci(Math.pow(10, v), 3), v => { S4.lp = v; read4(); F4.repaint(); });
read4();

/* §4 유도 띠: Q(z) ≤ φ(z)/z (z = 1.5) / derivation strip: Q(z) ≤ φ(z)/z (z = 1.5) */
const Z4 = 1.5, XR4 = [-1, 4.2], YR4 = [0, 0.42], up4 = t => (t / Z4) * phi(t);
strip("d4a", XR4, YR4, (P, ctx, w, h, c) => {
  P.area(phi, Z4, 4.2, { color: "fa", alpha: 0.5 }); P.curve(phi, -1, 4.2, { color: "sig", lw: 2.2 }); P.vline(Z4, { color: "fa", dash: [4, 3] });
  stripAxis(P, ctx, c, [[0, "0"], [Z4, "z"]]);
  P.label(2.35, 0.1, "Q(z) = 0.0668", { color: "fa", size: 11.5, w: "700", align: "left" });
});
strip("d4b", XR4, YR4, (P, ctx, w, h, c) => {
  P.area(phi, Z4, 4.2, { color: "fa", alpha: 0.5 }); P.curve(phi, -1, 4.2, { color: "sig", lw: 2.2 });
  P.curve(up4, Z4, 4.2, { color: "vio", dash: [5, 3], lw: 2.2 }); P.vline(Z4, { color: "fa", dash: [4, 3] });
  stripAxis(P, ctx, c, [[0, "0"], [Z4, "z"]]);
  P.label(2.35, 0.1, tr("× t/z ≥ 1", "× t/z ≥ 1"), { color: "vio", size: 12, w: "700", align: "left" });
});
strip("d4c", XR4, YR4, (P, ctx, w, h, c) => {
  P.area(up4, Z4, 4.2, { color: "vio", alpha: 0.28 }); P.area(phi, Z4, 4.2, { color: "fa", alpha: 0.5 });
  P.curve(phi, -1, 4.2, { color: "sig", lw: 2.2 }); P.curve(up4, Z4, 4.2, { color: "vio", dash: [5, 3], lw: 2.2 });
  stripAxis(P, ctx, c, [[0, "0"], [Z4, "z"]]);
  P.label(2.35, 0.16, "φ(z)/z = 0.0863", { color: "vio", size: 11.5, w: "700", align: "left" });
  P.label(2.35, 0.1, "Q(z) = 0.0668", { color: "fa", size: 11.5, w: "700", align: "left" });
});

/* ---------- §5 작은 kick의 합 → 종 (움직임) / sums of small kicks become a bell (animated) ---------- */
const S5 = { kind: "expo", n: 3, R: rng(5), N: 0, over2: 0, cnt: null, path: [] };
const R3 = Math.sqrt(3);
function reset5() { S5.cnt = new Float64Array(S5.kind === "coin" ? S5.n + 1 : 40); S5.N = 0; S5.over2 = 0; S5.path = []; }
function kick5() {
  const R = S5.R;
  if (S5.kind === "coin") return R.u() < 0.5 ? -1 : 1;
  if (S5.kind === "unif") return (2 * R.u() - 1) * R3;
  return -Math.log(1 - R.u()) - 1;                                // Exp(1) − 1: 평균 0, variance 1 / mean 0, variance 1
}
function sample5(keep) {
  const rn = Math.sqrt(S5.n), path = keep ? [0] : null; let sum = 0;
  for (let i = 0; i < S5.n; i++) { sum += kick5(); if (keep) path.push(sum / rn); }
  const v = sum / rn;
  if (S5.kind === "coin") S5.cnt[Math.round((sum + S5.n) / 2)]++;
  else { const i = Math.floor((v + 4) / 0.2); if (i >= 0 && i < 40) S5.cnt[i]++; }
  S5.N++; if (Math.abs(v) > 2) S5.over2++;
  if (keep) S5.path = path;
}
function hist5() {   // 막대 위치·높이 (density)와 φ와의 가장 큰 차이 / bar positions, heights (density) and the largest gap from φ
  const out = { xs: [], ds: [], w: 0.2, gap: 0 };
  if (S5.kind === "coin") {
    const d = 2 / Math.sqrt(S5.n); out.w = d;
    for (let k = 0; k <= S5.n; k++) { const x = (2 * k - S5.n) / Math.sqrt(S5.n), dd = S5.N ? S5.cnt[k] / (S5.N * d) : 0; out.xs.push(x); out.ds.push(dd); if (S5.N) out.gap = Math.max(out.gap, Math.abs(dd - phi(x))); }
  } else {
    for (let i = 0; i < 40; i++) { const x = -4 + 0.2 * i + 0.1, dd = S5.N ? S5.cnt[i] / (S5.N * 0.2) : 0; out.xs.push(x); out.ds.push(dd); if (S5.N) out.gap = Math.max(out.gap, Math.abs(dd - phi(x))); }
  }
  return out;
}
const F5 = fig("cv5", w => (w >= 640 ? H(w, 0.46, 300, 390) : H(w, 1.45, 600, 740)), (ctx, w, h, c) => {
  const wide = w >= 640; let bk, bp, bh;
  if (wide) { const lw = Math.round(w * 0.34); bk = { x: 0, y: 0, w: lw, h: h * 0.5 }; bp = { x: 0, y: h * 0.5, w: lw, h: h * 0.5 }; bh = { x: lw + 18, y: 0, w: w - lw - 18, h }; }
  else { bk = { x: 0, y: 0, w, h: h * 0.24 }; bp = { x: 0, y: h * 0.24, w, h: h * 0.25 }; bh = { x: 0, y: h * 0.49, w, h: h * 0.51 }; }
  // kick 하나 / one kick
  const K = new Plot(ctx, c, { l: bk.x + 34, t: bk.y + 26, w: bk.w - 44, h: bk.h - 48 }, [-3, 4], [0, 1.12]);
  K.axes({ xt: [-3, -2, -1, 0, 1, 2, 3, 4], yt: [0, 0.5, 1] });
  txt(ctx, tr("kick 하나 (평균 0, variance 1)", "one kick (mean 0, variance 1)"), bk.x + 6, bk.y + 15, { color: c.ink, size: 12, w: "600" });
  if (S5.kind === "coin") K.stems([-1, 1], [0.5, 0.5], { color: "sig", r: 4.5, lw: 2.4 });
  else if (S5.kind === "unif") { const u = x => (Math.abs(x) <= R3 ? 1 / (2 * R3) : 0); K.area(u, -R3, R3, { color: "sig", alpha: 0.22 }); poly2(ctx, [[K.X(-R3), K.Y(0)], [K.X(-R3), K.Y(u(0))], [K.X(R3), K.Y(u(0))], [K.X(R3), K.Y(0)]], null, c.sig, 2.2); }
  else { const e = x => (x >= -1 ? Math.exp(-(x + 1)) : 0); K.area(e, -1, 4, { color: "sig", alpha: 0.22 }); K.curve(e, -1, 4, { color: "sig", lw: 2.2 }); line(ctx, [[K.X(-1), K.Y(0)], [K.X(-1), K.Y(1)]], c.sig, 2.2); }
  // 마지막 sample의 길 / the path of the latest sample
  const n = S5.n, Pp = new Plot(ctx, c, { l: bp.x + 34, t: bp.y + 26, w: bp.w - 44, h: bp.h - 62 }, [0, Math.max(1, n)], [-3.6, 3.6]);
  Pp.axes({ xt: niceTicks(0, Math.max(1, n), 4).filter(v => Number.isInteger(v)), yt: [-3, 0, 3], xlabel: tr("kick 번호", "kick number") });
  txt(ctx, tr("마지막 sample의 길 (÷√n)", "path of the latest sample (÷√n)"), bp.x + 6, bp.y + 15, { color: c.ink, size: 12, w: "600" });
  Pp.hline(0, { color: "muted", dash: [3, 3], lw: 1 });
  if (S5.path.length) {
    const pts = S5.path.map((v, i) => [Pp.X(i), Pp.Y(clamp(v, -3.6, 3.6))]);
    line(ctx, pts, c.miss, 1.8); const last = pts[pts.length - 1]; dot(ctx, last[0], last[1], 4.5, c.miss);
    txt(ctx, fx(S5.path[S5.path.length - 1], 2), last[0] - 6, last[1] - 8, { color: c.miss, size: 11.5, w: "700", align: "right", halo: c.bg });
  }
  // histogram
  const Hs = hist5(), ymax = Math.max(0.5, Math.max(...Hs.ds) * 1.1);
  const P = new Plot(ctx, c, { l: bh.x + 42, t: bh.y + 26, w: bh.w - 52, h: bh.h - 64 }, [-4, 4], [0, ymax]);
  P.axes({ xt: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yt: niceTicks(0, ymax, 4), xlabel: "S_n" });
  txt(ctx, tr(`kick ${n}개의 합 S_n: histogram`, `S_n, the sum of ${n} kicks: histogram`), bh.x + 6, bh.y + 15, { color: c.ink, size: 12.5, w: "600" });
  if (S5.N) {
    if (S5.kind === "coin") P.bars(Hs.xs, Hs.ds, { color: "miss", w: Hs.w * 0.86, alpha: 0.65 });
    else P.hist(Stat.edges(-4, 4, 40), Hs.ds, { color: "miss", alpha: 0.65 });
  }
  P.curve(phi, -4, 4, { color: "sig", lw: 2.4 });
  const items = [["miss", `simulation (${S5.N.toLocaleString()})`, "box"], ["sig", "N(0, 1)", "line"]];
  leg(ctx, c, items, P.b.l + P.b.w - legW(ctx, items) - 4, P.b.t + 12);
});
function read5() {
  if (!S5.N) { $("r5").textContent = tr(`n = ${S5.n}. 아직 sample이 없습니다. '▶ 재생'을 누르세요.`, `n = ${S5.n}. No samples yet. Press '▶ Play'.`); return; }
  const g = hist5().gap, pr = fx(S5.over2 / S5.N, 4);
  $("r5").textContent = tr(`kick ${S5.n}개의 합 ${S5.N.toLocaleString()}개: P(|S_n| > 2) simulation ${pr} (Gaussian 2Q(2) = 0.0455) · histogram과 φ의 가장 큰 차이 ${fx(g, 3)}`,
    `${S5.N.toLocaleString()} sums of ${S5.n} kicks: P(|S_n| > 2) simulated ${pr} (Gaussian 2Q(2) = 0.0455) · largest gap between histogram and φ ${fx(g, 3)}`);
}
bindSeg("i5k", v => { S5.kind = v; reset5(); read5(); F5.repaint(); });
bindRange("i5n", "o5n", v => String(v), v => { S5.n = v; reset5(); read5(); F5.repaint(); });
anim({ play: "b5p", once: "b5o", reset: "b5r", target: "cv5",
  step: (dt, once) => { const m = once ? 1000 : 150; for (let i = 0; i < m; i++) sample5(i === m - 1); read5(); return S5.N < 60000; },
  onReset: () => { S5.R.reseed(5); reset5(); read5(); }, draw: () => F5.repaint() });
reset5(); read5();

/* ---------- §6 BPSK 판정: 두 종, threshold, 오류 넓이 (simulation) / BPSK detection: two bells, threshold, error areas (simulation) ---------- */
const NMAX6 = 60000;
const S6 = { db: 3, tau: 0, R: rng(6), r: new Float32Array(NMAX6), b: new Uint8Array(NMAX6), n: 0 };
const sig6 = () => Math.sqrt(1 / (2 * lin(S6.db)));                // E_b = 1
function send6(m) {
  const s = sig6();
  for (let i = 0; i < m && S6.n < NMAX6; i++) { const bit = S6.R.u() < 0.5 ? 1 : 0; S6.b[S6.n] = bit; S6.r[S6.n] = (bit ? 1 : -1) + s * S6.R.norm(); S6.n++; }
}
function stat6() {   // bit별 histogram과 오류 수 (지금 τ 기준) / per-bit histograms and error counts (for the current τ)
  const NB = 70, lo = -3.5, bw = 0.1, h0 = new Float64Array(NB), h1 = new Float64Array(NB); let n0 = 0, n1 = 0, e0 = 0, e1 = 0;
  for (let i = 0; i < S6.n; i++) {
    const r = S6.r[i], k = Math.floor((r - lo) / bw), ok = k >= 0 && k < NB;
    if (S6.b[i]) { n1++; if (r <= S6.tau) e1++; if (ok) h1[k]++; } else { n0++; if (r > S6.tau) e0++; if (ok) h0[k]++; }
  }
  return { h0, h1, n0, n1, e0, e1, bw, edges: Stat.edges(lo, lo + NB * bw, NB) };
}
const F6 = fig("cv6", w => H(w, 0.5, 310, 410), (ctx, w, h, c) => {
  const s = sig6(), pk = 1 / (s * SQ2PI), ymax = pk * 1.32, t = S6.tau, T = stat6();
  const P = new Plot(ctx, c, plotBox(w, h, { l: 46, b: 40, t: 40, r: 14 }), [-3.5, 3.5], [0, ymax]);
  P.axes({ xt: [[-3, "−3"], [-2, "−2"], [-1, "−√E_b"], [0, "0"], [1, "√E_b"], [2, "2"], [3, "3"]], yt: niceTicks(0, ymax, 4), xlabel: tr("받은 값 r (E_b = 1)", "received value r (E_b = 1)") });
  const f0 = x => gpdf(x, -1, s), f1 = x => gpdf(x, 1, s);
  if (T.n0) P.hist(T.edges, Array.from(T.h0, v => v / (T.n0 * T.bw)), { color: "miss", alpha: 0.42 });
  if (T.n1) P.hist(T.edges, Array.from(T.h1, v => v / (T.n1 * T.bw)), { color: "miss", alpha: 0.42 });
  P.area(f0, t, 3.5, { color: "fa", alpha: 0.5 }); P.area(f1, -3.5, t, { color: "fa", alpha: 0.5 });
  P.curve(f0, -3.5, 3.5, { color: "sig", lw: 2.2, dash: [6, 4], n: 400 }); P.curve(f1, -3.5, 3.5, { color: "sig", lw: 2.4, n: 400 });
  P.vline(t, { color: "fa", dash: null, lw: 2.2 });
  txt(ctx, tr("← 0으로 판정", "← decide 0"), P.X(t) - 8, P.b.t - 10, { color: c.fa, size: 12, w: "600", align: "right" });
  txt(ctx, tr("1로 판정 →", "decide 1 →"), P.X(t) + 8, P.b.t - 10, { color: c.fa, size: 12, w: "600" });
  txt(ctx, `τ = ${fx(t, 2)}`, P.X(t) + 6, P.b.t + 14, { color: c.fa, size: 11.5, w: "700", halo: c.bg });
  P.label(-1, pk, tr("0을 보냄", "0 sent"), { color: "sig", dy: -8, align: "center", size: 12, w: "700" });
  P.label(1, pk, tr("1을 보냄", "1 sent"), { color: "sig", dy: -8, align: "center", size: 12, w: "700" });
  leg(ctx, c, [["sig", "f(r | bit)", "line"], ["miss", "simulation", "box"], ["fa", tr("오류 넓이", "error area"), "box"]], P.b.l + 8, P.b.t + 12);
});
function read6() {
  const s = sig6(), t = S6.tau, pe0 = Num.Q((1 + t) / s), pe1 = Num.Q((1 - t) / s), pb = (pe0 + pe1) / 2, T = stat6(), e = T.e0 + T.e1;
  const sim = S6.n ? tr(` · simulation: bit ${S6.n.toLocaleString()}개, 오류 ${e}개 → ${pv(e / S6.n)}`, ` · simulation: ${S6.n.toLocaleString()} bits, ${e} errors → ${pv(e / S6.n)}`)
    : tr(" · '▶ 재생'으로 bit를 보내 보세요.", " · Press '▶ Play' to send bits.");
  $("r6").textContent = tr(`E_b/N_0 = ${fx(S6.db, 1)} dB → σ = ${fx(s, 4)} · P(오류 | 0) = ${pv(pe0)}, P(오류 | 1) = ${pv(pe1)}, P_b = ${pv(pb)} (τ = 0이면 Q(√(2 E_b/N_0)) = ${pv(Num.Q(1 / s))})`,
    `E_b/N_0 = ${fx(S6.db, 1)} dB → σ = ${fx(s, 4)} · P(error | 0) = ${pv(pe0)}, P(error | 1) = ${pv(pe1)}, P_b = ${pv(pb)} (at τ = 0, Q(√(2 E_b/N_0)) = ${pv(Num.Q(1 / s))})`) + sim;
}
bindRange("i6e", "o6e", v => fx(v, 1), v => { S6.db = v; S6.n = 0; read6(); F6.repaint(); });
bindRange("i6t", "o6t", v => fx(v, 2), v => { S6.tau = v; read6(); F6.repaint(); });
anim({ play: "b6p", reset: "b6r", target: "cv6",
  step: () => { send6(300); read6(); return S6.n < NMAX6; },
  onReset: () => { S6.R.reseed(6); S6.n = 0; read6(); }, draw: () => F6.repaint() });
read6();

/* §6 유도 띠 (3 dB, σ = 0.5006) / derivation strip (3 dB, σ = 0.5006) */
const SG6 = Math.sqrt(1 / (2 * lin(3)));
strip("d6a", [-1.6, 3], [0, 0.9], (P, ctx, w, h, c) => {
  const f1 = x => gpdf(x, 1, SG6);
  P.area(f1, -1.6, 0, { color: "fa", alpha: 0.55 }); P.curve(f1, -1.6, 3, { color: "sig", lw: 2.2 }); P.vline(0, { color: "fa", dash: null, lw: 2 });
  stripAxis(P, ctx, c, [[0, "0"], [1, "√E_b"]]);
  P.label(-0.15, 0.12, tr("오류", "error"), { color: "fa", size: 12, w: "700", align: "right" });
  txt(ctx, tr("1을 보냄", "1 sent"), P.X(1), P.Y(gpdf(1, 1, SG6)) - 6, { color: c.sig, size: 11.5, w: "700", align: "center" });
});
strip("d6b", [-3, 3.6], [0, 0.45], (P, ctx, w, h, c) => {
  P.area(phi, 1 / SG6, 3.6, { color: "fa", alpha: 0.55 }); P.curve(phi, -3, 3.6, { color: "sig", lw: 2.2 }); P.vline(1 / SG6, { color: "fa", dash: [4, 3] });
  stripAxis(P, ctx, c, [[0, "0"], [1 / SG6, "1.998"]]);
  P.label(2.15, 0.07, "0.0229", { color: "fa", size: 12, w: "700", align: "left" });
  txt(ctx, "N(0, 1)", P.b.l + P.b.w, P.b.t + 12, { color: c.sig, size: 11.5, w: "700", align: "right" });
});
strip("d6c", [-2.6, 2.6], [0, 0.9], (P, ctx, w, h, c) => {
  const f0 = x => gpdf(x, -1, SG6), f1 = x => gpdf(x, 1, SG6);
  P.area(f0, 0, 2.6, { color: "fa", alpha: 0.55 }); P.area(f1, -2.6, 0, { color: "fa", alpha: 0.55 });
  P.curve(f0, -2.6, 2.6, { color: "sig", lw: 2.2, dash: [5, 3] }); P.curve(f1, -2.6, 2.6, { color: "sig", lw: 2.2 }); P.vline(0, { color: "fa", dash: null, lw: 2 });
  stripAxis(P, ctx, c, [[-1, "−√E_b"], [0, "0"], [1, "√E_b"]]);
  txt(ctx, "P_b = 0.0229", P.b.l + P.b.w, P.b.t + 12, { color: c.fa, size: 11.5, w: "700", align: "right" });
});

/* ---------- §7 BER 곡선과 Monte Carlo 점 (움직임) / the BER curve with Monte Carlo points (animated) ---------- */
const DB7 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const S7 = { R: rng(7), pts: DB7.map(() => ({ bits: 0, errs: 0 })), j: 0, lg: -6, both: false };
const pbB = d => Num.Q(Math.sqrt(2 * lin(d))), pbO = d => Num.Q(Math.sqrt(lin(d))), OOK_DB = 10 * Math.log10(2);
function run7(budget) {   // 지금 점에서 bit를 보내고 오류 100개 (또는 bit 400만 개)이면 다음 점 / send bits at the current point; next point after 100 errors (or 4 million bits)
  while (budget > 0 && S7.j < DB7.length) {
    const p = S7.pts[S7.j], s = Math.sqrt(1 / (2 * lin(DB7[S7.j]))), R = S7.R, m = Math.min(budget, 20000);
    let i = 0;
    for (; i < m; i++) { const bit = R.u() < 0.5, r = (bit ? 1 : -1) + s * R.norm(); if ((r > 0) !== bit && ++p.errs >= 100) { i++; break; } }
    p.bits += i; budget -= i;
    if (p.errs >= 100 || p.bits >= 4e6) S7.j++;
  }
  return S7.j < DB7.length;
}
const F7 = fig("cv7", w => H(w, 0.52, 310, 420), (ctx, w, h, c) => {
  const P = new Plot(ctx, c, plotBox(w, h, { l: 58, b: 40, t: 20, r: 14 }), [-2, 14], [-9.6, 0.2]);
  logAxes(P, ctx, c, { xt: [-2, 0, 2, 4, 6, 8, 10, 12, 14], xlabel: "E_b/N_0 (dB)", ylabel: "BER" }, logTicks(-9, 0, 1));
  const L10 = Math.log10;
  if (S7.both) P.curve(d => L10(pbO(d)), -2, 14, { color: "sig", dash: [6, 4], lw: 2, n: 300 });
  P.curve(d => L10(pbB(d)), -2, 14, { color: "sig", lw: 2.6, n: 300 });
  const pt = Math.pow(10, S7.lg), z = Num.QInv(pt), need = 10 * L10(z * z / 2);
  P.hline(S7.lg, { color: "fa", dash: [5, 4] }); P.vline(need, { color: "fa", dash: [5, 4] }); dot(ctx, P.X(need), P.Y(S7.lg), 5, c.fa);
  txt(ctx, `${fx(need, 2)} dB`, P.X(need) + 5, P.b.t + P.b.h - 8, { color: c.fa, size: 11.5, w: "700", halo: c.bg });
  if (S7.both) {
    const nO = need + OOK_DB; P.vline(nO, { color: "fa", dash: [2, 3] }); dot(ctx, P.X(nO), P.Y(S7.lg), 5, c.fa);
    txt(ctx, `OOK ${fx(nO, 2)} dB`, P.X(nO) + 5, P.b.t + P.b.h - 24, { color: c.fa, size: 11.5, w: "700", halo: c.bg });
  }
  S7.pts.forEach((p, i) => {
    if (!p.bits || !p.errs) return;
    const est = p.errs / p.bits, lo = Math.max(p.errs - 2 * Math.sqrt(p.errs), 0.5) / p.bits, hi = (p.errs + 2 * Math.sqrt(p.errs)) / p.bits, x = P.X(DB7[i]);
    line(ctx, [[x, P.Y(L10(lo))], [x, P.Y(L10(hi))]], c.miss, 2);
    dot(ctx, x, P.Y(L10(est)), 5, i < S7.j ? c.miss : c.bg, c.miss);
  });
  const items = [["sig", "BPSK: Q(√(2 E_b/N_0))", "line"]];
  if (S7.both) items.push(["sig", "OOK: Q(√(E_b/N_0))", "dash"]);
  items.push(["miss", tr("Monte Carlo (점마다 오류 100개)", "Monte Carlo (100 errors per point)"), "dot"], ["fa", tr("목표 BER", "target BER"), "dash"]);
  leg(ctx, c, items, P.b.l + 12, P.b.t + P.b.h - 10 - (items.length - 1) * 17);   // 왼쪽 아래는 늘 빈 곳 / the lower left is always empty
});
function read7() {
  const pt = Math.pow(10, S7.lg), z = Num.QInv(pt), need = 10 * Math.log10(z * z / 2), tot = S7.pts.reduce((a, p) => a + p.bits, 0);
  let s = tr(`목표 BER ${sci(pt, 3)}: BPSK는 E_b/N_0 = ${fx(need, 2)} dB` + (S7.both ? `, OOK는 ${fx(need + OOK_DB, 2)} dB` : ""),
    `target BER ${sci(pt, 3)}: BPSK needs E_b/N_0 = ${fx(need, 2)} dB` + (S7.both ? `, OOK ${fx(need + OOK_DB, 2)} dB` : ""));
  if (tot) {
    const i = S7.j < DB7.length && S7.pts[S7.j].bits ? S7.j : S7.j - 1, p = S7.pts[i];
    s += tr(` · simulation 점 ${S7.j}/10개 완료, 지금까지 bit ${tot.toLocaleString()}개 · ${DB7[i]} dB: 오류 ${p.errs}개 / bit ${p.bits.toLocaleString()}개 = ${sci(p.errs / p.bits, 3)} (이론 ${sci(pbB(DB7[i]), 3)})`,
      ` · simulation: ${S7.j} of 10 points done, ${tot.toLocaleString()} bits so far · ${DB7[i]} dB: ${p.errs} errors in ${p.bits.toLocaleString()} bits = ${sci(p.errs / p.bits, 3)} (theory ${sci(pbB(DB7[i]), 3)})`);
  } else s += tr(" · '▶ 재생'으로 Monte Carlo 점을 찍어 보세요.", " · Press '▶ Play' to add Monte Carlo points.");
  $("r7").textContent = s;
}
const reset7 = () => { S7.R.reseed(7); S7.pts.forEach(p => { p.bits = 0; p.errs = 0; }); S7.j = 0; };
bindSeg("i7m", v => { S7.both = v === "both"; read7(); F7.repaint(); });
bindRange("i7g", "o7g", v => sci(Math.pow(10, v), 3), v => { S7.lg = v; read7(); F7.repaint(); });
anim({ play: "b7p", reset: "b7r", target: "cv7",
  step: () => { const more = run7(60000); read7(); return more; },
  onReset: () => { reset7(); read7(); }, draw: () => F7.repaint() });
// 다 찍은 뒤 재생을 누르면 처음부터 / pressing play after the last point starts over
$("b7p").addEventListener("click", () => { if (S7.j >= DB7.length) { reset7(); read7(); } });
read7();

/* ---------- §8 prior가 다르면: MAP threshold / unequal priors: the MAP threshold ---------- */
const S8 = { p1: 0.8, db: 3, tau: 0 };
function g8() {   // A = √E_b = 1
  const s2 = 1 / (2 * lin(S8.db)), s = Math.sqrt(s2), p1 = S8.p1, p0 = 1 - p1, ts = s2 / 2 * Math.log(p0 / p1);
  return { s2, s, p0, p1, ts, pe: t => p0 * Num.Q((1 + t) / s) + p1 * Num.Q((1 - t) / s) };
}
const F8 = fig("cv8", w => (w >= 700 ? H(w, 0.42, 300, 380) : H(w, 1.1, 560, 720)), (ctx, w, h, c) => {
  const G = g8(), Pn = panels(w, h, 2, 26, 330), t = S8.tau, ts = clamp(G.ts, -3, 3);
  // 왼쪽: prior를 곱한 종 / left: the prior-weighted bells
  const b0 = Pn[0], ymax = Math.max(G.p0, G.p1) / (G.s * SQ2PI) * 1.3;
  const L = new Plot(ctx, c, { l: b0.x + 44, t: b0.y + 30, w: b0.w - 54, h: b0.h - 72 }, [-3, 3], [0, ymax]);
  L.axes({ xt: [[-3, "−3"], [-2, "−2"], [-1, "−A"], [0, "0"], [1, "A"], [2, "2"], [3, "3"]], yt: niceTicks(0, ymax, 4), xlabel: "r" });
  txt(ctx, tr("prior를 곱한 두 종", "the two prior-weighted bells"), b0.x + 6, b0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const g0 = x => G.p0 * gpdf(x, -1, G.s), g1 = x => G.p1 * gpdf(x, 1, G.s);
  L.area(g0, t, 3, { color: "fa", alpha: 0.5 }); L.area(g1, -3, t, { color: "fa", alpha: 0.5 });
  L.curve(g0, -3, 3, { color: "sig", lw: 2.2, dash: [6, 4], n: 400 }); L.curve(g1, -3, 3, { color: "sig", lw: 2.4, n: 400 });
  L.vline(0, { color: "muted", dash: [2, 3] }); L.vline(ts, { color: "vio", dash: [6, 4], lw: 2 }); L.vline(t, { color: "fa", dash: null, lw: 2 });
  L.label(-1, G.p0 / (G.s * SQ2PI), "p₀ f(r | 0)", { color: "sig", dy: -8, align: "center", size: 12, w: "700" });
  L.label(1, G.p1 / (G.s * SQ2PI), "p₁ f(r | 1)", { color: "sig", dy: -8, align: "center", size: 12, w: "700" });
  txt(ctx, `τ* = ${fx(G.ts, 3)}`, L.X(ts) + (ts < 1.2 ? 5 : -5), L.b.t + 14, { color: c.vio, size: 11.5, w: "700", align: ts < 1.2 ? "left" : "right", halo: c.bg });
  // 오른쪽: P_e(τ) / right: P_e(τ)
  const b1 = Pn[1], ym = Math.min(1, Math.max(G.pe(0), G.pe(t), G.pe(G.ts)) * 1.6);
  const R = new Plot(ctx, c, { l: b1.x + 54, t: b1.y + 30, w: b1.w - 64, h: b1.h - 72 }, [-1.5, 1.5], [0, ym]);
  R.axes({ xt: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], yt: niceTicks(0, ym, 4), xlabel: "τ" });
  txt(ctx, tr("평균 error rate P_e(τ)", "average error rate P_e(τ)"), b1.x + 6, b1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  R.curve(G.pe, -1.5, 1.5, { color: "sig", lw: 2.4, n: 300 });
  const tsc = clamp(G.ts, -1.5, 1.5);
  dot(ctx, R.X(0), R.Y(G.pe(0)), 4, c.muted);
  dot(ctx, R.X(tsc), R.Y(G.pe(tsc)), 6, c.vio);
  dot(ctx, R.X(t), R.Y(Math.min(G.pe(t), ym)), 5, c.fa);
  leg(ctx, c, [["vio", tr("최소: τ*", "minimum: τ*"), "dot"], ["fa", tr("지금 τ", "current τ"), "dot"], ["muted", "ML (τ = 0)", "dot"]], R.b.l + R.b.w - 110, R.b.t + 12);
});
function read8() {
  const G = g8();
  $("r8").textContent = tr(`σ² = ${fx(G.s2, 4)} · τ* = (σ²/2)·ln(p_0/p_1) = ${fx(G.ts, 3)} · P_e(τ = ${fx(S8.tau, 2)}) = ${pv(G.pe(S8.tau))} · P_e(τ*) = ${pv(G.pe(G.ts))} · τ = 0 (ML)이면 ${pv(G.pe(0))}`,
    `σ² = ${fx(G.s2, 4)} · τ* = (σ²/2)·ln(p_0/p_1) = ${fx(G.ts, 3)} · P_e(τ = ${fx(S8.tau, 2)}) = ${pv(G.pe(S8.tau))} · P_e(τ*) = ${pv(G.pe(G.ts))} · with τ = 0 (ML): ${pv(G.pe(0))}`);
}
const upd8 = () => { read8(); F8.repaint(); };
bindRange("i8p", "o8p", v => fx(v, 2), v => { S8.p1 = v; upd8(); });
bindRange("i8e", "o8e", v => fx(v, 1), v => { S8.db = v; upd8(); });
bindRange("i8t", "o8t", v => fx(v, 2), v => { S8.tau = v; upd8(); });
$("b8m").addEventListener("click", () => { const t = clamp(Math.round(g8().ts * 100) / 100, -1.5, 1.5); S8.tau = t; $("i8t").value = t; $("o8t").textContent = fx(t, 2); upd8(); });
upd8();

/* §8 유도 띠 (p₁ = 0.8, 3 dB) / derivation strip (p₁ = 0.8, 3 dB) */
const SG8 = SG6, TS8 = SG8 * SG8 / 2 * Math.log(0.25), K8 = 2 / (SG8 * SG8);
strip("d8a", [-2.6, 2.6], [0, 0.78], (P, ctx, w, h, c) => {
  const g0 = x => 0.2 * gpdf(x, -1, SG8), g1 = x => 0.8 * gpdf(x, 1, SG8);
  P.curve(g0, -2.6, 2.6, { color: "sig", lw: 2.2, dash: [5, 3] }); P.curve(g1, -2.6, 2.6, { color: "sig", lw: 2.2 });
  P.vline(TS8, { color: "vio", dash: [5, 3], lw: 2 }); dot(ctx, P.X(TS8), P.Y(g1(TS8)), 4.5, c.vio);
  stripAxis(P, ctx, c, [[-1, "−A"], [0, "0"], [1, "A"]]);
  P.label(-1, g0(-1), "p₀f(r|0)", { color: "sig", dy: -6, align: "center", size: 11, w: "700" });
  P.label(1.25, g1(1), "p₁f(r|1)", { color: "sig", dy: -2, align: "left", size: 11, w: "700" });
});
strip("d8b", [-0.8, 0.4], [0, 3], (P, ctx, w, h, c) => {
  P.curve(r => Math.exp(K8 * r), -0.8, 0.4, { color: "sig", lw: 2.2 });
  P.hline(0.25, { color: "fa", dash: [5, 3] }); dot(ctx, P.X(TS8), P.Y(0.25), 4.5, c.vio);
  stripAxis(P, ctx, c, [[-0.5, "−0.5"], [TS8, "τ*"], [0, "0"]]);
  P.label(0.38, 0.25, "p₀/p₁ = 0.25", { color: "fa", dy: -6, align: "right", size: 11, w: "700" });
  P.label(0.04, 2.4, "f(r|1)/f(r|0)", { color: "sig", align: "right", size: 11, w: "700" });
});
strip("d8c", [-0.8, 0.4], [-6.5, 3.5], (P, ctx, w, h, c) => {
  P.hline(0, { color: "muted", dash: [2, 3], lw: 1 });
  P.curve(r => K8 * r, -0.8, 0.4, { color: "sig", lw: 2.2 });
  P.hline(Math.log(0.25), { color: "fa", dash: [5, 3] }); dot(ctx, P.X(TS8), P.Y(Math.log(0.25)), 4.5, c.vio);
  P.vline(TS8, { color: "vio", dash: [5, 3] });
  stripAxis(P, ctx, c, [[TS8, "τ* = −0.174"], [0.3, "0.3"]]);
  P.label(0.38, Math.log(0.25), "ln(p₀/p₁) = −1.386", { color: "fa", dy: 14, align: "right", size: 11, w: "700" });
  P.label(-0.5, -5.6, "2Ar/σ²", { color: "sig", align: "left", size: 11, w: "700" });
});
