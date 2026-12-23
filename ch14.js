/* 14장 sample mean, confidence interval, hypothesis test: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 14, sample mean, confidence intervals and hypothesis tests: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation·측정 = 주황 (c.miss), 구하는 넓이 = 초록 (c.ok), error·tail·threshold = 빨강 (c.fa), 평균·추정값 = 보라 (c.vio)
   7절만: type I (false alarm) = 빨강, type II (miss) = 주황 / section 7 only: type I (false alarm) red, type II (miss) orange
   이 파일 안의 도움 함수 (공용 library가 아님) / helpers defined in this file (not shared): withA, nPdf, H2, sup, sci, nline */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const eqs = v => (Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-9 ? "=" : "≈");  // 넷째 자리에서 정확하면 '=' / '=' when exact at 4 decimals
const eqsT = v => (eqs(v) === "=" ? "=" : "\\approx");                       // TeX용 / for TeX
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const SIDE = w => w >= 624;                                      // panels(w, h, 2, 24, 300)이 나란히 놓는 폭 / width at which two panels sit side by side
const H2 = w => (SIDE(w) ? H(w, 0.42, 280, 360) : H(w, 1.15, 520, 680));
const withA = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const nPdf = (x, m = 0, s = 1) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * 2.5066282746310002);
const SUPC = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
const sup = s => String(s).split("").map(ch => SUPC[ch] || ch).join("");
// 과학 표기 1.2×10⁻⁵ / scientific notation like 1.2×10⁻⁵
function sci(v, d = 2) {
  if (!(v > 0)) return "0";
  let e = Math.floor(Math.log10(v)), m = +(v / 10 ** e).toFixed(d - 1);
  if (m >= 10) { m = +(m / 10).toFixed(d - 1); e++; }
  return `${m.toFixed(d - 1)}×10${sup(e)}`;
}
// 수직선 하나: a..b를 x0..x1에 / one number line: a..b mapped to x0..x1
function nline(ctx, c, x0, x1, y, a, b, ticks, fmt) {
  const X = v => x0 + (v - a) / (b - a) * (x1 - x0);
  line(ctx, [[x0, y], [x1, y]], c.muted, 1.2);
  ticks.forEach(v => { line(ctx, [[X(v), y - 3], [X(v), y + 3]], c.muted, 1); txt(ctx, fmt ? fmt(v) : String(v), X(v), y + 15, { color: c.muted, size: 10, align: "center", mono: true }); });
  return X;
}
const MU = 2.0, SIG = 0.5;                                       // 참 DC offset과 ADC noise (mV) / true DC offset and ADC noise (mV)

/* ---------- §1 sample mean: batch와 평균들의 histogram (움직임) / batches and the histogram of their means (animated) ---------- */
const S1 = { n: 16, R: rng(141), last: [], means: [], s1: 0, s2: 0 };
function batch1() { const xs = []; for (let i = 0; i < S1.n; i++) xs.push(S1.R.norm(MU, SIG)); S1.last = xs; return Stat.mean(xs); }
function add1(k) { for (let i = 0; i < k; i++) { const m = batch1(); S1.means.push(m); S1.s1 += m; S1.s2 += m * m; } }
const F1 = fig("cv1", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), se = SIG / Math.sqrt(S1.n);
  // 왼쪽: 마지막 batch / left: the latest batch
  const b0 = P[0], A = new Plot(ctx, c, { l: b0.x + 50, t: b0.y + 30, w: b0.w - 62, h: b0.h - 74 }, [0.3, S1.n + 0.7], [0.3, 3.7]);
  const xt = S1.n <= 8 ? Array.from({ length: S1.n }, (_, i) => i + 1) : niceTicks(0, S1.n, 4).filter(v => v >= 1);
  A.axes({ xt, yt: [0.5, 1, 1.5, 2, 2.5, 3, 3.5], xlabel: tr("측정 번호 i", "reading number i"), ylabel: tr("측정값 (mV)", "reading (mV)"), title: tr(`마지막 batch: 측정 ${S1.n}개`, `latest batch: ${S1.n} readings`) });
  A.hline(MU, { color: "sig", dash: [6, 4] });
  A.label(S1.n + 0.7, MU, "μ = 2", { color: "sig", dx: -4, dy: 15, align: "right", size: 11.5, w: "700" });
  if (S1.last.length) {
    const m = Stat.mean(S1.last);
    A.pts(S1.last.map((v, i) => [i + 1, v]), { color: "miss", r: S1.n > 32 ? 2.6 : 3.8 });
    A.seg(0.3, m, S1.n + 0.7, m, { color: "vio", lw: 2.4 });
    txt(ctx, tr(`평균 ${fx(m, 3)}`, `mean ${fx(m, 3)}`), A.X(0.3) + 6, A.Y(m) - 7, { color: c.vio, size: 11.5, w: "700", halo: c.bg });
  }
  // 오른쪽: 평균들의 histogram / right: histogram of the means
  const b1 = P[1], ymax = 1.22 / (se * 2.5066282746310002);
  const B = new Plot(ctx, c, { l: b1.x + 50, t: b1.y + 30, w: b1.w - 62, h: b1.h - 74 }, [0.5, 3.5], [0, ymax]);
  B.axes({ xt: [0.5, 1, 1.5, 2, 2.5, 3, 3.5], yt: niceTicks(0, ymax, 4), xlabel: tr("평균 (mV)", "sample mean (mV)"), ylabel: "density (1/mV)" });
  const nb = clamp(Math.round(3 / (se / 2.5)), 12, 240), edges = Stat.edges(0.5, 3.5, nb), bw = 3 / nb;
  if (S1.means.length) { const cnt = Stat.hist(S1.means, edges); B.hist(edges, cnt.map(v => v / (S1.means.length * bw)), { color: "miss", alpha: 0.6 }); }
  B.curve(x => nPdf(x, MU, SIG), 0.5, 3.5, { color: "muted", dash: [5, 4], lw: 1.6 });
  B.curve(x => nPdf(x, MU, se), 0.5, 3.5, { color: "sig", n: 480 });
  B.vline(MU, { color: "sig", dash: [6, 4] });
  B.legend([["sig", tr("이론 N(μ, σ²/n)", "theory N(μ, σ²/n)")], ["miss", tr(`simulation ${S1.means.length}개`, `simulation, ${S1.means.length}`)], ["muted", tr("측정값 하나", "one reading")]], { w: 150 });
});
function read1() {
  const K = S1.means.length, se = SIG / Math.sqrt(S1.n);
  if (!K) { readMix("r1", [tr(`n = ${S1.n}: 아직 쌓인 평균이 없습니다. '▶ 재생'을 누르세요. 이론: `, `n = ${S1.n}: no means piled up yet. Press '▶ Play'. Theory: `), { tex: `\\sigma/\\sqrt n ${eqsT(se)} ${fx(se, 4)}` }, " mV"]); return; }
  const m = S1.s1 / K, sd = Math.sqrt(Math.max(0, (S1.s2 - K * m * m) / Math.max(1, K - 1)));
  readMix("r1", [tr(`n = ${S1.n}, batch ${K}개: `, `n = ${S1.n}, ${K} batches: `), { tex: "\\bar X_n" }, tr(`들의 평균 ${fx(m, 4)} mV (μ = 2), standard deviation ${fx(sd, 4)} mV (이론 `, ` averages ${fx(m, 4)} mV (μ = 2) with standard deviation ${fx(sd, 4)} mV (theory `), { tex: `\\sigma/\\sqrt n ${eqsT(se)} ${fx(se, 4)}` }, ")"]);
}
function reset1() { S1.R.reseed(141); S1.means = []; S1.s1 = S1.s2 = 0; batch1(); read1(); }
anim({ play: "b1p", once: "b1o", reset: "b1r", target: "cv1",
  step: (dt, once) => { add1(once ? 1 : (S1.n <= 16 ? 4 : 2)); read1(); return S1.means.length < 5000; },
  onReset: reset1, draw: () => F1.repaint() });
bindRange("i1n", "o1n", v => String(v), v => { S1.n = v; reset1(); F1.repaint(); });
reset1(); F1.repaint();

/* ---------- §2 n − 1: 두 variance 추정값의 누적 평균 (움직임) / running averages of two variance estimates (animated) ---------- */
const S2 = { n: 4, R: rng(142), K: 0, sa: 0, sb: 0, path: [], vals: [] };
function draw2(m) {
  for (let j = 0; j < m; j++) {
    const xs = []; for (let i = 0; i < S2.n; i++) xs.push(S2.R.norm(MU, SIG));
    const xb = Stat.mean(xs); let ss = 0; xs.forEach(v => { ss += (v - xb) ** 2; });
    S2.K++; S2.sa += ss / (S2.n - 1); S2.sb += ss / S2.n; S2.vals.push(ss / (S2.n - 1));
    const L = S2.path.length, lk = Math.log10(S2.K);
    if (!L || lk - S2.path[L - 1][0] >= 0.004) S2.path.push([lk, S2.sa / S2.K, S2.sb / S2.K]);
  }
}
const s2pdf = (v, n) => { const k = n - 1, sc = k / (SIG * SIG); return sc * Dist.chi2(k).pdf(v * sc); };   // S² 밀도 / density of S²
const F2 = fig("cv2", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), n = S2.n, v0 = SIG * SIG, v1 = v0 * (n - 1) / n;
  // 왼쪽: 누적 평균 / left: running averages
  const b0 = P[0], A = new Plot(ctx, c, { l: b0.x + 50, t: b0.y + 30, w: b0.w - 62, h: b0.h - 74 }, [0, 4.3], [0, 0.5]);
  A.axes({ xt: [[0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10⁴"]], yt: [0, 0.1, 0.2, 0.3, 0.4, 0.5], xlabel: tr("뽑은 sample 수 (log)", "samples drawn (log)"), ylabel: tr("누적 평균 (mV²)", "running average (mV²)") });
  A.hline(v0, { color: "sig", dash: [6, 4] }); A.hline(v1, { color: "fa", dash: [3, 4] });
  A.label(4.3, v0, "σ² = 0.25", { color: "sig", dx: -4, dy: -6, align: "right", size: 11.5, w: "700" });
  A.label(4.3, v1, `(n−1)σ²/n ${eqs(v1)} ${fx(v1, 4)}`, { color: "fa", dx: -4, dy: 15, align: "right", size: 11.5, w: "700" });
  if (S2.path.length) A.clip(() => {
    line(ctx, S2.path.map(p => [A.X(p[0]), A.Y(p[1])]), c.miss, 2.2);
    line(ctx, S2.path.map(p => [A.X(p[0]), A.Y(p[2])]), c.fa, 2.2);
  });
  A.legend([["miss", tr("S² (n − 1로 나눔)", "S² (divide by n − 1)")], ["fa", tr("S_n² (n으로 나눔)", "S_n² (divide by n)")]], { w: 162 });
  // 오른쪽: S² histogram / right: histogram of S²
  const b1 = P[1], nb = 40, edges = Stat.edges(0, 1, nb), bw = 1 / nb;
  const th = edges.slice(0, nb).map((e, i) => s2pdf(e + bw / 2, n));
  const dens = S2.K ? Stat.hist(S2.vals, edges).map(v => v / (S2.K * bw)) : [];
  const ymax = Math.min(7, 1.15 * Math.max(...th, ...(dens.length ? dens : [0])));
  const B = new Plot(ctx, c, { l: b1.x + 50, t: b1.y + 30, w: b1.w - 62, h: b1.h - 74 }, [0, 1], [0, ymax]);
  B.axes({ xt: [0, 0.25, 0.5, 0.75, 1], yt: niceTicks(0, ymax, 4), xlabel: tr("S² 값 (mV²)", "value of S² (mV²)"), ylabel: "density" });
  if (dens.length) B.hist(edges, dens, { color: "miss", alpha: 0.6 });
  B.curve(v => s2pdf(v, n), 0.004, 1, { color: "sig", n: 400 });
  B.vline(v0, { color: "sig", dash: [6, 4] }); B.vline(v1, { color: "fa", dash: [3, 4] });
  txt(ctx, "σ²", B.X(v0) + 4, B.b.t + 12, { color: c.sig, size: 11.5, w: "700", halo: c.bg });
  txt(ctx, "(n−1)σ²/n", B.X(v1) - 4, B.b.t + 12, { color: c.fa, size: 11.5, w: "700", align: "right", halo: c.bg });
  B.legend([["sig", tr(`이론 (chi-square, df ${n - 1})`, `theory (chi-square, df ${n - 1})`)], ["miss", tr(`simulation ${S2.K}개`, `simulation, ${S2.K}`)]], { w: 176 });
});
function read2() {
  const n = S2.n, th = SIG * SIG * (n - 1) / n;
  if (!S2.K) { $("r2").textContent = tr(`n = ${n}: 아직 sample이 없습니다. '▶ 재생'을 누르세요. 이론: S² 평균 0.25, S_n² 평균 ${fx(th, 4)}`, `n = ${n}: no samples yet. Press '▶ Play'. Theory: mean of S² = 0.25, mean of S_n² = ${fx(th, 4)}`); return; }
  $("r2").textContent = tr(`n = ${n}, sample ${S2.K}개: S² 평균 ${fx(S2.sa / S2.K, 4)} (이론 σ² = 0.25), S_n² 평균 ${fx(S2.sb / S2.K, 4)} (이론 ${fx(th, 4)})`,
    `n = ${n}, ${S2.K} samples: mean of S² ${fx(S2.sa / S2.K, 4)} (theory σ² = 0.25), mean of S_n² ${fx(S2.sb / S2.K, 4)} (theory ${fx(th, 4)})`);
}
function reset2() { S2.R.reseed(142); S2.K = 0; S2.sa = S2.sb = 0; S2.path = []; S2.vals = []; read2(); }
anim({ play: "b2p", once: "b2o", reset: "b2r", target: "cv2",
  step: (dt, once) => { draw2(once ? 100 : 25); read2(); return S2.K < 20000; },
  onReset: reset2, draw: () => F2.repaint() });
bindRange("i2n", "o2n", v => String(v), v => { S2.n = v; reset2(); F2.repaint(); });
reset2(); F2.repaint();

/* ---------- §2 유도 띠: deviation 나누기 / derivation strip: splitting the deviations ---------- */
const ST2 = [2.4, 2.1, 2.9, 2.3, 1.8], STM = 2.3;
fig("d2a", HS, (ctx, w, h, c) => {
  const X = nline(ctx, c, 18, w - 14, h - 30, 1.6, 3.0, [1.6, 2.0, 2.4, 2.8], v => fx(v, 1));
  const yP = h * 0.52;
  line(ctx, [[X(MU), h * 0.24], [X(MU), h - 30]], c.sig, 1.6, [5, 4]); txt(ctx, "μ", X(MU), h * 0.24 - 6, { color: c.sig, size: 13, align: "center", w: "700" });
  line(ctx, [[X(STM), h * 0.24], [X(STM), h - 30]], c.vio, 2); txt(ctx, tr("평균", "mean"), X(STM), h * 0.24 - 6, { color: c.vio, size: 11.5, align: "center", w: "700" });
  ST2.forEach(v => dot(ctx, X(v), yP, 5, c.miss));
  const yU = h * 0.36, yL = h * 0.68;
  arrow(ctx, X(MU), yU, X(STM), yU, c.fa, 2, 7); arrow(ctx, X(STM), yU, X(2.9), yU, c.vio, 2, 7);
  arrow(ctx, X(MU), yL, X(2.9), yL, c.sig, 2, 7);
  txt(ctx, tr("평균 − μ", "mean − μ"), (X(MU) + X(STM)) / 2, yU - 7, { color: c.fa, size: 10.5, align: "center", w: "600" });
  txt(ctx, tr("X_i − 평균", "X_i − mean"), (X(STM) + X(2.9)) / 2, yU - 7, { color: c.vio, size: 10.5, align: "center", w: "600" });
  txt(ctx, "X_i − μ", (X(MU) + X(2.9)) / 2, yL + 15, { color: c.sig, size: 11.5, align: "center", w: "600" });
});
fig("d2b", HS, (ctx, w, h, c) => {
  const x0 = 16, L = w - 40, s = L / 1.11, y1 = h * 0.34, y2 = h * 0.66, bh = 22;
  withA(ctx, 0.75, () => { ctx.fillStyle = c.sig; ctx.fillRect(x0, y1, 1.11 * s, bh); });
  withA(ctx, 0.75, () => { ctx.fillStyle = c.vio; ctx.fillRect(x0, y2, 0.66 * s, bh); ctx.fillStyle = c.fa; ctx.fillRect(x0 + 0.66 * s + 2, y2, 0.45 * s - 2, bh); });
  txt(ctx, "Σ(x − μ)² = 1.11", x0 + 1.11 * s, y1 - 7, { color: c.sig, size: 12, align: "right", w: "700" });
  txt(ctx, "0.66", x0 + 0.33 * s, y2 + bh / 2 + 4, { color: "#fff", size: 12, align: "center", w: "700", mono: true });
  txt(ctx, "0.45", x0 + 0.66 * s + 0.225 * s, y2 + bh / 2 + 4, { color: "#fff", size: 12, align: "center", w: "700", mono: true });
  txt(ctx, tr("평균에서", "from the mean"), x0 + 0.33 * s, y2 + bh + 16, { color: c.vio, size: 11, align: "center", w: "600" });
  txt(ctx, tr("n(평균 − μ)²", "n(mean − μ)²"), x0 + 0.885 * s, y2 + bh + 16, { color: c.fa, size: 11, align: "center", w: "600" });
});
fig("d2c", HS, (ctx, w, h, c) => {
  const n = 5, gap = 6, sq = Math.min(34, (w - 70 - (n - 1) * gap) / n), x0 = (w - n * sq - (n - 1) * gap - 36) / 2, y1 = h * 0.3, y2 = h * 0.62;
  for (let i = 0; i < n; i++) {
    withA(ctx, 0.75, () => { ctx.fillStyle = c.sig; ctx.fillRect(x0 + i * (sq + gap), y1, sq, sq); });
    withA(ctx, 0.75, () => { ctx.fillStyle = i < n - 1 ? c.vio : c.fa; ctx.fillRect(x0 + i * (sq + gap), y2, sq, sq); });
    txt(ctx, "σ²", x0 + i * (sq + gap) + sq / 2, y1 + sq / 2 + 4, { color: "#fff", size: 11.5, align: "center", w: "700" });
    txt(ctx, "σ²", x0 + i * (sq + gap) + sq / 2, y2 + sq / 2 + 4, { color: "#fff", size: 11.5, align: "center", w: "700" });
  }
  txt(ctx, "nσ²", x0 + n * (sq + gap), y1 + sq / 2 + 4, { color: c.sig, size: 12, w: "700" });
  txt(ctx, "(n − 1)σ²", x0 + 2 * (sq + gap) - gap / 2, y2 + sq + 16, { color: c.vio, size: 11.5, align: "center", w: "700" });
  txt(ctx, "−σ²", x0 + 4 * (sq + gap) + sq / 2, y2 + sq + 16, { color: c.fa, size: 11.5, align: "center", w: "700" });
});

/* ---------- §3 z 구간: 가운데 넓이와 mV 축의 구간 / z interval: the middle area and the interval on a mV axis ---------- */
const S3 = { conf: 0.95, n: 10 };
const XB = 2.15;                                                  // ADC 측정 10개의 평균 / mean of the ten ADC readings
const F3 = fig("cv3", w => H(w, 0.5, 320, 400), (ctx, w, h, c) => {
  const z = Num.PhiInv(0.5 + S3.conf / 2), h1 = Math.round(h * 0.58), tail = (1 - S3.conf) / 2;
  const P = new Plot(ctx, c, { l: 50, t: 26, w: w - 70, h: h1 - 62 }, [-4, 4], [0, 0.45]);
  P.axes({ xt: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yt: [0, 0.2, 0.4], xlabel: "z", ylabel: "density" });
  P.area(x => nPdf(x), -z, z, { color: "ok", alpha: 0.35 });
  P.area(x => nPdf(x), -4, -z, { color: "fa", alpha: 0.5 }); P.area(x => nPdf(x), z, 4, { color: "fa", alpha: 0.5 });
  P.curve(x => nPdf(x), -4, 4, { color: "sig" });
  P.vline(-z, { color: "fa", dash: [] }); P.vline(z, { color: "fa", dash: [] });
  P.label(z, 0.41, `z ${eqs(z)} ${fx(z, 4)}`, { color: "fa", dx: 6, size: 12, w: "700" });
  P.label(0, 0.14, `${fx(S3.conf * 100, 1)}%`, { color: "ok", align: "center", size: 13, w: "700" });
  P.label(-3.9, 0.06, fx(tail, 4), { color: "fa", size: 11, w: "600" }); P.label(3.9, 0.06, fx(tail, 4), { color: "fa", size: 11, w: "600", align: "right" });
  // 아래: mV 축의 구간 / below: the interval on a mV axis
  const se = SIG / Math.sqrt(S3.n), m = z * se, lo = XB - m, hi = XB + m;
  const Q2 = new Plot(ctx, c, { l: 50, t: h1 + 28, w: w - 70, h: h - h1 - 70 }, [0.8, 3.5], [0, 1]);
  Q2.axes({ xt: [1, 1.5, 2, 2.5, 3, 3.5], yt: [], xlabel: tr("offset μ의 후보 (mV)", "candidate offset μ (mV)"), grid: false });
  const yy = Q2.Y(0.5), xa = Q2.X(Math.max(0.8, lo)), xb2 = Q2.X(Math.min(3.5, hi));
  withA(ctx, 0.2, () => { ctx.fillStyle = c.vio; ctx.fillRect(xa, yy - 12, xb2 - xa, 24); });
  line(ctx, [[xa, yy], [xb2, yy]], c.vio, 3);
  line(ctx, [[xa, yy - 10], [xa, yy + 10]], c.vio, 2.4); line(ctx, [[xb2, yy - 10], [xb2, yy + 10]], c.vio, 2.4);
  dot(ctx, Q2.X(XB), yy, 5.5, c.vio);
  txt(ctx, fx(lo, 3), xa, yy - 16, { color: c.vio, size: 11.5, align: "center", mono: true, w: "600" });
  txt(ctx, fx(hi, 3), xb2, yy - 16, { color: c.vio, size: 11.5, align: "center", mono: true, w: "600" });
  txt(ctx, tr("평균 2.15", "mean 2.15"), Q2.X(XB), yy + 22, { color: c.vio, size: 11.5, align: "center", w: "700" });
});
function upd3() {
  const z = Num.PhiInv(0.5 + S3.conf / 2), se = SIG / Math.sqrt(S3.n), m = z * se;
  readMix("r3", [`${fx(S3.conf * 100, 1)}%: `, { tex: `z ${eqsT(z)} ${fx(z, 4)},\\ \\ \\text{margin} \\approx ${fx(z, 4)} \\times \\frac{0.5}{\\sqrt{${S3.n}}} ${eqsT(m)} ${fx(m, 4)}` }, ` mV → [${fx(XB - m, 3)}, ${fx(XB + m, 3)}] mV`]);
  F3.repaint();
}
bindSeg("i3c", v => { S3.conf = +v; upd3(); });
bindRange("i3n", "o3n", v => String(v), v => { S3.n = v; upd3(); });
upd3();

/* ---------- §3 유도 띠 / derivation strip ---------- */
fig("d3a", HS, (ctx, w, h, c) => {
  const x0 = 14, x1 = w - 14, yA = h * 0.56, yB = h - 26, top = 40, X = t => x0 + (t + 3) / 6 * (x1 - x0);
  const pts = []; for (let i = 0; i <= 120; i++) { const t = -3 + 6 * i / 120; pts.push([X(t), yA - nPdf(t) / 0.4 * (yA - top)]); }
  withA(ctx, 0.25, () => poly2(ctx, [[X(-3), yA], ...pts, [X(3), yA]], c.vio, null));
  line(ctx, pts, c.vio, 2);
  line(ctx, [[x0, yA], [x1, yA]], c.muted, 1.2); line(ctx, [[x0, yB], [x1, yB]], c.muted, 1.2);
  [[-2, "μ − 2 SE", "−2"], [0, "μ", "0"], [2, "μ + 2 SE", "2"]].forEach(([t, a, b]) => {
    line(ctx, [[X(t), yA + 3], [X(t), yB - 3]], c.line, 1, [3, 3]);
    txt(ctx, a, X(t), yA + 14, { color: c.vio, size: 10.5, align: "center" });
    txt(ctx, b, X(t), yB + 14, { color: c.ink, size: 10.5, align: "center", mono: true });
  });
  txt(ctx, tr("평균", "mean"), x1, yA - 12, { color: c.vio, size: 12, align: "right", w: "700", halo: c.bg }); txt(ctx, "Z", x1, yB - 6, { color: c.ink, size: 12, align: "right", w: "700" });
});
fig("d3b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 12, t: 40, w: w - 24, h: h - 70 }, [-3.6, 3.6], [0, 0.42]);
  P.area(x => nPdf(x), -1.96, 1.96, { color: "ok", alpha: 0.35 });
  P.area(x => nPdf(x), -3.6, -1.96, { color: "fa", alpha: 0.5 }); P.area(x => nPdf(x), 1.96, 3.6, { color: "fa", alpha: 0.5 });
  P.curve(x => nPdf(x), -3.6, 3.6, { color: "sig" });
  line(ctx, [[12, P.Y(0)], [w - 12, P.Y(0)]], c.muted, 1.2);
  [-1.96, 1.96].forEach(v => { P.vline(v, { color: "fa", dash: [] }); txt(ctx, fx(v, 2), P.X(v), P.Y(0) + 15, { color: c.fa, size: 10.5, align: "center", mono: true, w: "600" }); });
  P.label(0, 0.13, "0.95", { color: "ok", align: "center", size: 13, w: "700" });
  P.label(-3.4, 0.07, "0.025", { color: "fa", size: 10.5, w: "600" }); P.label(3.4, 0.07, "0.025", { color: "fa", size: 10.5, w: "600", align: "right" });
});
fig("d3c", HS, (ctx, w, h, c) => {
  const x0 = 16, x1 = w - 14, X = v => x0 + (v - 1.4) / 1.3 * (x1 - x0), m = 1.96 * SIG / Math.sqrt(10);
  // 다른 실험의 구간 몇 개 (주황), 하나는 놓침 (빨강) / a few intervals from other experiments (orange), one misses (red)
  [[2.08, 0], [1.93, 1], [2.36, 2], [2.21, 3]].forEach(([cx, i]) => {
    const y = 48 + i * 13, miss = Math.abs(cx - MU) > m;
    line(ctx, [[X(cx - m), y], [X(cx + m), y]], miss ? c.fa : c.miss, 2.2); dot(ctx, X(cx), y, 2.5, c.vio);
  });
  const y = h * 0.66;
  line(ctx, [[X(MU), 36], [X(MU), h - 26]], c.sig, 1.6, [5, 4]); txt(ctx, "μ", X(MU) - 6, h - 12, { color: c.sig, size: 13, align: "right", w: "700" });
  line(ctx, [[X(XB - m), y], [X(XB + m), y]], c.vio, 3.2);
  line(ctx, [[X(XB - m), y - 9], [X(XB - m), y + 9]], c.vio, 2.2); line(ctx, [[X(XB + m), y - 9], [X(XB + m), y + 9]], c.vio, 2.2);
  dot(ctx, X(XB), y, 5, c.vio);
  txt(ctx, tr("평균 − 1.96 SE", "mean − 1.96 SE"), X(XB - m), y + 24, { color: c.vio, size: 10.5, align: "left", w: "600", halo: c.bg });
  txt(ctx, tr("평균 + 1.96 SE", "mean + 1.96 SE"), X(XB + m), y - 14, { color: c.vio, size: 10.5, align: "right", w: "600", halo: c.bg });
});

/* ---------- §4 t distribution과 critical value / the t distribution and its critical value ---------- */
const TQ = {}; for (let n = 2; n <= 40; n++) TQ[n] = Dist.t(n - 1).q(0.975);
const S4 = { n: 5 };
const F4 = fig("cv4", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), n = S4.n, df = n - 1, tq = TQ[n], T = Dist.t(df);
  // 왼쪽: 두 밀도 / left: the two densities
  const b0 = P[0], A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 30, w: b0.w - 58, h: b0.h - 74 }, [-5, 5], [0, 0.45]);
  A.axes({ xt: [-4, -2, 0, 2, 4], yt: [0, 0.1, 0.2, 0.3, 0.4], xlabel: "t", ylabel: "density", title: `df = ${df}` });
  A.area(T.pdf, -5, -tq, { color: "fa", alpha: 0.5 }); A.area(T.pdf, tq, 5, { color: "fa", alpha: 0.5 });
  A.curve(x => nPdf(x), -5, 5, { color: "muted", dash: [5, 4], lw: 1.6 });
  A.curve(T.pdf, -5, 5, { color: "sig" });
  [-1.96, 1.96].forEach(v => A.vline(v, { color: "sig", dash: [4, 4], lw: 1.2 }));
  [-tq, tq].forEach(v => A.vline(v, { color: "fa", dash: [] }));
  if (tq < 4.6) A.label(tq, 0.4, `±${fx(tq, 4)}`, { color: "fa", dx: 5, size: 11.5, w: "700" });
  else A.label(5, 0.4, `±${fx(tq, 2)} →`, { color: "fa", dx: -2, size: 11.5, w: "700", align: "right" });
  A.label(-1.96, 0.4, "1.96", { color: "sig", dx: -5, size: 11, align: "right" });
  // 오른쪽: n에 따른 t / right: t against n
  const b1 = P[1], B = new Plot(ctx, c, { l: b1.x + 52, t: b1.y + 30, w: b1.w - 66, h: b1.h - 74 }, [1, 41], [1.8, 5]);
  B.axes({ xt: [2, 10, 20, 30, 40], yt: [2, 3, 4, 5], xlabel: tr("측정 수 n", "number of readings n"), ylabel: "t_{0.025, n−1}" });
  B.hline(1.96, { color: "sig", dash: [6, 4] }); B.label(1, 1.96, "z = 1.96", { color: "sig", dx: 6, dy: -6, size: 11.5, w: "700" });
  for (let k = 3; k <= 40; k++) dot(ctx, B.X(k), B.Y(TQ[k]), 2.8, c.sig);
  arrow(ctx, B.X(2), B.Y(4.4), B.X(2), B.Y(5) + 2, c.sig, 1.6, 7); B.label(2, 4.4, "12.71", { color: "sig", dx: 6, dy: 4, size: 11 });
  if (n >= 3) { dot(ctx, B.X(n), B.Y(tq), 6, c.fa); B.label(n, tq, fx(tq, 4), { color: "fa", dx: 8, dy: -6, size: 12, w: "700" }); }
  else dot(ctx, B.X(2), B.Y(5) + 4, 6, c.fa);
});
function upd4() {
  const n = S4.n, df = n - 1, tq = TQ[n], cov = 2 * Dist.t(df).cdf(1.96) - 1;
  readMix("r4", [tr(`n = ${n} (df ${df}): `, `n = ${n} (df ${df}): `), { tex: `t_{0.025,${df}} \\approx ${fx(tq, 4)} \\approx 1.96 \\times ${fx(tq / 1.96, 3)}` },
    tr(`. 1.96을 쓰면 실제 coverage는 ${fx(cov * 100, 2)}%`, `. Using 1.96 instead gives a real coverage of ${fx(cov * 100, 2)}%`)]);
  F4.repaint();
}
bindRange("i4n", "o4n", v => String(v), v => { S4.n = v; upd4(); });
upd4();

/* ---------- §5 구간 100개 (움직임) / 100 intervals (animated) ---------- */
const S5 = { m: "t", n: 5, R: rng(145), list: [], acc: 0, pause: 0, tot: 0, totMiss: 0, prevMiss: null };
function one5() {
  const xs = []; for (let i = 0; i < S5.n; i++) xs.push(S5.R.norm(MU, SIG));
  const n = S5.n, c0 = Stat.mean(xs), s = Stat.sd(xs);
  const half = S5.m === "z" ? 1.96 * SIG / Math.sqrt(n) : (S5.m === "t" ? TQ[n] : 1.96) * s / Math.sqrt(n);
  const miss = Math.abs(c0 - MU) > half;
  S5.list.push({ c: c0, h: half, miss }); S5.tot++; if (miss) S5.totMiss++;
  if (S5.list.length === 100) S5.pause = 1.2;
}
// 다 찬 100개를 비우고 새로 시작 (놓친 수는 기억) / clear a full batch of 100 and start again (remember its misses)
function clear5() { S5.prevMiss = S5.list.filter(v => v.miss).length; S5.list = []; S5.pause = 0; }
function add5() { if (S5.list.length >= 100) { if (S5.pause > 0) return; clear5(); } one5(); }
const theory5 = () => (S5.m === "w" ? 2 * Dist.t(S5.n - 1).cdf(1.96) - 1 : 0.95);
const F5 = fig("cv5", w => H(w, 0.62, 380, 480), (ctx, w, h, c) => {
  const P = new Plot(ctx, c, plotBox(w, h, { l: 50, t: 28, b: 42, r: 16 }), [0.4, 3.6], [100.5, 0.5]);
  P.axes({ xt: [0.5, 1, 1.5, 2, 2.5, 3, 3.5], yt: [1, 25, 50, 75, 100], xlabel: tr("구간 (mV)", "interval (mV)"), ylabel: tr("실험 번호", "experiment") });
  const rowH = P.b.h / 100;
  P.clip(() => S5.list.forEach((v, i) => {
    const y = P.Y(i + 1);
    line(ctx, [[P.X(v.c - v.h), y], [P.X(v.c + v.h), y]], v.miss ? c.fa : c.miss, Math.max(1.2, rowH * 0.6));
    if (rowH >= 3) dot(ctx, P.X(v.c), y, Math.min(2.2, rowH * 0.45), c.vio);
  }));
  P.vline(MU, { color: "sig", dash: [], lw: 2.2 });
  P.label(MU, 0.5, "μ = 2", { color: "sig", dx: 6, dy: -12, size: 12, w: "700" });
  const k = S5.list.filter(v => v.miss).length;
  txt(ctx, tr(`놓침 ${k} / ${S5.list.length}`, `missed ${k} / ${S5.list.length}`), P.b.l + P.b.w, 18, { color: c.fa, size: 12.5, align: "right", w: "700" });
});
function read5() {
  const k = S5.list.filter(v => v.miss).length, th = theory5();
  const name = { z: tr("z (σ를 앎)", "z (σ known)"), t: tr("t (σ를 모름)", "t (σ unknown)"), w: tr("1.96 × s (잘못)", "1.96 × s (wrong)") }[S5.m];
  $("r5").textContent = tr(`${name}, n = ${S5.n}: 이번 batch ${S5.list.length}/100개 중 놓친 구간 ${k}개` + (S5.prevMiss !== null ? ` (바로 전 100개: ${S5.prevMiss}개)` : "") + `\n지금까지 구간 ${S5.tot}개 중 ${fx((1 - S5.totMiss / S5.tot) * 100, 2)}%가 μ를 덮음 (이론 ${fx(th * 100, 2)}%)`,
    `${name}, n = ${S5.n}: this batch ${S5.list.length}/100, missed ${k}` + (S5.prevMiss !== null ? ` (previous 100: ${S5.prevMiss})` : "") + `\nSo far ${fx((1 - S5.totMiss / S5.tot) * 100, 2)}% of ${S5.tot} intervals cover μ (theory ${fx(th * 100, 2)}%)`);
}
function reset5() { S5.R.reseed(145); S5.list = []; S5.tot = 0; S5.totMiss = 0; S5.acc = 0; S5.pause = 0; for (let i = 0; i < 100; i++) one5(); S5.prevMiss = null; S5.pause = 0; read5(); }
anim({ play: "b5p", once: "b5o", reset: "b5r", target: "cv5",
  step: (dt, once) => {
    if (once) { if (S5.list.length >= 100) clear5(); for (let i = 0; i < 10 && S5.list.length < 100; i++) add5(); read5(); return true; }
    if (S5.list.length >= 100) { S5.pause -= dt; if (S5.pause <= 0) { clear5(); read5(); } return true; }
    S5.acc += dt; while (S5.acc > 0.05 && S5.list.length < 100) { S5.acc -= 0.05; add5(); }
    read5(); return S5.tot < 200000;
  }, onReset: reset5, draw: () => F5.repaint() });
bindSeg("i5m", v => { S5.m = v; reset5(); F5.repaint(); });
bindRange("i5n", "o5n", v => String(v), v => { S5.n = v; reset5(); F5.repaint(); });
reset5(); F5.repaint();

/* ---------- §6 측정 횟수: margin과 목표 (log–log) / number of readings: margin and target (log–log) ---------- */
const S6 = { s: 0.5, e: 0.1, conf: 0.95 };
const F6 = fig("cv6", w => H(w, 0.45, 290, 360), (ctx, w, h, c) => {
  const z = Num.PhiInv(0.5 + S6.conf / 2), nreq = (z * S6.s / S6.e) ** 2, nn = Math.max(1, Math.ceil(nreq - 1e-9));
  const P = new Plot(ctx, c, plotBox(w, h, { l: 56, t: 26, b: 42, r: 20 }), [0, 5], [-2.5, 1]);
  P.axes({ xt: [[0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10⁴"], [5, "10⁵"]], yt: [[-2, "0.01"], [-1, "0.1"], [0, "1"], [1, "10"]],
    xlabel: tr("측정 수 n (log)", "number of readings n (log)"), ylabel: tr("margin E (mV, log)", "margin E (mV, log)") });
  P.curve(lx => Math.log10(z * S6.s / Math.sqrt(10 ** lx)), 0, 5, { color: "sig", lw: 2.4 });
  P.hline(Math.log10(S6.e), { color: "fa", dash: [], lw: 2 });
  P.label(0.05, Math.log10(S6.e), `E = ${fx(S6.e, 2)} mV`, { color: "fa", dy: -7, size: 12, w: "700" });
  P.label(0.25, Math.log10(z * S6.s / Math.sqrt(10 ** 0.25)), "zσ/√n", { color: "sig", dx: 8, dy: -6, size: 12, w: "700" });
  const lx = Math.log10(Math.max(1, nreq));
  if (lx <= 5) {
    P.vline(lx, { color: "ok", dash: [4, 4] }); dot(ctx, P.X(lx), P.Y(Math.log10(S6.e)), 6.5, c.ok);
    P.label(lx, -2.5, `n = ${nn}`, { color: "ok", dx: 7, dy: -9, size: 12.5, w: "700" });
  } else P.label(5, -2.4, tr(`n = ${nn} (그림 밖)`, `n = ${nn} (off the chart)`), { color: "ok", dx: -4, align: "right", size: 12, w: "700" });
});
function upd6() {
  const z = Num.PhiInv(0.5 + S6.conf / 2), nreq = (z * S6.s / S6.e) ** 2, nn = Math.max(1, Math.ceil(nreq - 1e-9));
  readMix("r6", [`σ = ${fx(S6.s, 2)} mV, E = ${fx(S6.e, 2)} mV, ${fx(S6.conf * 100, 0)}%: `, { tex: `n = \\Big(\\frac{${fx(z, 4)} \\times ${fx(S6.s, 2)}}{${fx(S6.e, 2)}}\\Big)^2 \\approx ${fx(nreq, 2)}` }, tr(` → ${nn}번`, ` → ${nn} readings`)]);
  F6.repaint();
}
bindRange("i6s", "o6s", v => fx(v, 2), v => { S6.s = v; upd6(); });
bindRange("i6e", "o6e", v => fx(v, 2), v => { S6.e = v; upd6(); });
bindSeg("i6c", v => { S6.conf = +v; upd6(); });
upd6();

/* ---------- §6 BER 시험기 (움직임) / a BER tester (animated) ---------- */
const S6b = { p: 1e-4, R: rng(146), N: 0, k: 0, path: [], hit: null };
const F6B = fig("cv6b", w => H(w, 0.45, 290, 360), (ctx, w, h, c) => {
  const P = new Plot(ctx, c, plotBox(w, h, { l: 60, t: 26, b: 42, r: 20 }), [2, 9], [-8, -1]);
  const xt = [2, 3, 4, 5, 6, 7, 8, 9].map(v => [v, "10" + sup(v)]), yt = [-8, -7, -6, -5, -4, -3, -2, -1].map(v => [v, "10" + sup(v)]);
  P.axes({ xt, yt, xlabel: tr("보낸 bit 수 N (log)", "bits sent N (log)"), ylabel: "BER (log)" });
  P.curve(lx => Math.log10(2.9957 / 10 ** lx), 2, 9, { color: "fa", dash: [6, 4], lw: 1.8 });
  P.label(2.3, Math.log10(2.9957 / 10 ** 2.3), "3/N", { color: "fa", dx: 6, dy: -4, size: 12, w: "700" });
  const lp = Math.log10(S6b.p);
  P.hline(lp, { color: "sig", dash: [], lw: 2 }); P.label(9, lp, tr("참 BER", "true BER"), { color: "sig", dx: -4, dy: -7, align: "right", size: 12, w: "700" });
  // error가 10개 이상일 때부터 띠를 그린다 (그 전에는 normal 근사가 맞지 않는다) / draw the band from 10 errors on (before that the normal approximation fails)
  const pts = S6b.path.filter(q => q[1] >= 1), band = pts.filter(q => q[1] >= 10);
  if (band.length) {
    const up = [], dn = [];
    band.forEach(([lx, k]) => { const N = 10 ** lx, ph = k / N, se = Math.sqrt(ph * (1 - ph) / N); up.push([P.X(lx), P.Y(Math.log10(ph + 1.96 * se))]); dn.push([P.X(lx), P.Y(Math.log10(Math.max(1e-9, ph - 1.96 * se)))]); });
    P.clip(() => withA(ctx, 0.22, () => poly2(ctx, up.concat(dn.reverse()), c.miss, null)));
  }
  if (pts.length) P.clip(() => line(ctx, pts.map(([lx, k]) => [P.X(lx), P.Y(Math.log10(k / 10 ** lx))]), c.miss, 2.2));
  if (S6b.hit) { dot(ctx, P.X(S6b.hit[0]), P.Y(Math.log10(S6b.hit[1])), 6.5, c.ok); P.label(S6b.hit[0], Math.log10(S6b.hit[1]), "k = 100", { color: "ok", dx: 8, dy: 18, size: 12, w: "700" }); }
});
function read6b() {
  const N = S6b.N, k = S6b.k;
  if (!N) { $("r6b").textContent = tr(`참 BER ${sci(S6b.p, 1)}: 아직 보낸 bit가 없습니다. '▶ 재생'을 누르세요.`, `True BER ${sci(S6b.p, 1)}: no bits sent yet. Press '▶ Play'.`); return; }
  if (!k) { $("r6b").textContent = tr(`N = ${sci(N)} bit, error 0개: 95% confidence로 BER < 3/N ≈ ${sci(2.9957 / N)}`, `N = ${sci(N)} bits, 0 errors: with 95% confidence BER < 3/N ≈ ${sci(2.9957 / N)}`); return; }
  const ph = k / N, se = Math.sqrt(ph * (1 - ph) / N);
  $("r6b").textContent = tr(`N = ${sci(N)} bit, error k = ${k}: 추정 BER ${sci(ph, 3)}, 95% 구간 [${sci(Math.max(0, ph - 1.96 * se), 3)}, ${sci(ph + 1.96 * se, 3)}] (±${fx(196 * se / ph, 1)}%)`,
    `N = ${sci(N)} bits, k = ${k} errors: BER estimate ${sci(ph, 3)}, 95% interval [${sci(Math.max(0, ph - 1.96 * se), 3)}, ${sci(ph + 1.96 * se, 3)}] (±${fx(196 * se / ph, 1)}%)`);
}
function reset6b() { S6b.R.reseed(146); S6b.N = 0; S6b.k = 0; S6b.path = []; S6b.hit = null; read6b(); }
anim({ play: "b6p", reset: "b6r", target: "cv6b",
  step: () => {
    const N0 = S6b.N, N1 = N0 ? Math.min(1e9, N0 * 1.035) : 100;
    S6b.k += S6b.R.poisson(S6b.p * (N1 - N0)); S6b.N = N1; S6b.path.push([Math.log10(N1), S6b.k]);
    if (!S6b.hit && S6b.k >= 100) S6b.hit = [Math.log10(N1), S6b.k / N1];
    read6b(); return S6b.N < 1e9;
  }, onReset: reset6b, draw: () => F6B.repaint() });
bindSeg("i6p", v => { S6b.p = +v; reset6b(); F6B.repaint(); });
reset6b(); F6B.repaint();

/* ---------- §7 0/1 판정: 두 bell, threshold, error 두 종류 / 0/1 decision: two bells, the threshold, two kinds of error ---------- */
const A7 = 3, SG7 = 1;                                          // 신호 A와 noise σ (mV) / signal A and noise σ (mV)
const S7 = { p0: 0.5, g: 1.5, P: null };
const gMAP = p0 => A7 / 2 + SG7 * SG7 / A7 * Math.log(p0 / (1 - p0));
const al7 = g => Num.Q(g / SG7), be7 = g => Num.Phi((g - A7) / SG7);
const pe7 = (g, p0) => p0 * al7(g) + (1 - p0) * be7(g);
const F7 = fig("cv7", w => H(w, 0.62, 380, 480), (ctx, w, h, c) => {
  const p0 = S7.p0, p1 = 1 - p0, g = S7.g, gm = gMAP(p0), h1 = Math.round(h * 0.56), ymax = 0.4 * Math.max(p0, p1) * 1.18;
  const f0 = y => p0 * nPdf(y, 0, SG7), f1 = y => p1 * nPdf(y, A7, SG7);
  const P = new Plot(ctx, c, { l: 54, t: 28, w: w - 74, h: h1 - 64 }, [-2.5, 6], [0, ymax]);
  P.axes({ xt: [-2, -1, 0, 1, 2, 3, 4, 5, 6], yt: niceTicks(0, ymax, 3), xlabel: tr("받은 값 y (mV)", "received value y (mV)"), ylabel: "prior × likelihood" });
  P.area(f0, g, 6, { color: "fa", alpha: 0.5 }); P.area(f1, -2.5, g, { color: "miss", alpha: 0.55 });
  P.curve(f0, -2.5, 6, { color: "sig", n: 360 }); P.curve(f1, -2.5, 6, { color: "sig", dash: [7, 4], n: 360 });
  P.vline(g, { color: "fa", dash: [], lw: 2.4 });
  P.label(g, ymax, `γ = ${fx(g, 2)}`, { color: "fa", dx: 6, dy: 12, size: 12, w: "700" });
  P.label(-0.2, f0(0), "H₀: π₀f₀", { color: "sig", dx: -4, dy: -6, align: "right", size: 12, w: "700" });
  P.label(A7 + 0.3, Math.max(f1(A7), ymax * 0.12), "H₁: π₁f₁", { color: "sig", dx: 4, dy: -6, size: 12, w: "700" });
  S7.P = P;
  // 아래: 전체 error 확률 / below: the total error probability
  const Q = new Plot(ctx, c, { l: 54, t: h1 + 26, w: w - 74, h: h - h1 - 70 }, [-2.5, 6], [0, 0.25]);
  Q.axes({ xt: [-2, -1, 0, 1, 2, 3, 4, 5, 6], yt: [0, 0.1, 0.2], xlabel: tr("threshold γ (mV)", "threshold γ (mV)"), ylabel: "P_e(γ)" });
  Q.curve(x => p0 * al7(x), -2.5, 6, { color: "fa", dash: [4, 4], lw: 1.5 }); Q.curve(x => p1 * be7(x), -2.5, 6, { color: "miss", dash: [4, 4], lw: 1.5 });
  Q.curve(x => pe7(x, p0), -2.5, 6, { color: "sig", lw: 2.4 });
  Q.legend([["fa", tr("π₀α (0인데 1로)", "π₀α (0 called 1)")], ["miss", tr("π₁β (1인데 0으로)", "π₁β (1 called 0)")]], { w: 118 });
  // ML과 MAP threshold를 곡선 위에 / the ML and MAP thresholds on the curve
  const same = Math.abs(gm - 1.5) < 1e-6, lab = { color: c.vio, size: 11, w: "700", halo: c.bg }, yML = Q.Y(pe7(1.5, p0));
  dot(ctx, Q.X(1.5), yML, 5, c.vio);
  if (same) txt(ctx, "ML = MAP", Q.X(1.5) + 8, yML + 17, { ...lab, align: "left" });
  else {
    txt(ctx, "ML", Q.X(1.5) - 8, yML + 17, { ...lab, align: "right" });
    if (gm <= 6) { const yM = Q.Y(pe7(gm, p0)); dot(ctx, Q.X(gm), yM, 5, c.vio); txt(ctx, "MAP", Q.X(gm) + 8, pe7(gm, p0) < 0.04 ? yM - 8 : yM + 17, { ...lab, align: "left" }); }
  }
  if (g >= -2.5 && g <= 6) dot(ctx, Q.X(g), Q.Y(Math.min(0.25, pe7(g, p0))), 6.5, c.fa);
});
function upd7() {
  const p0 = S7.p0, p1 = 1 - p0, g = S7.g, a = al7(g), b = be7(g), gm = gMAP(p0);
  readMix("r7", [`γ = ${fx(g, 2)} mV: `, { tex: `\\alpha ${eqsT(a)} ${fx(a, 4)},\\ \\beta ${eqsT(b)} ${fx(b, 4)},\\ P_e = ${fx(p0, 2)}\\,\\alpha + ${fx(p1, 2)}\\,\\beta ${eqsT(pe7(g, p0))} ${fx(pe7(g, p0), 4)}` },
    tr(` · MAP threshold ${fx(gm, 4)} mV에서 최소 ${fx(pe7(gm, p0), 4)}, ML threshold 1.5 mV에서 ${fx(pe7(1.5, p0), 4)}`, ` · minimum ${fx(pe7(gm, p0), 4)} at the MAP threshold ${fx(gm, 4)} mV; ${fx(pe7(1.5, p0), 4)} at the ML threshold 1.5 mV`)]);
  F7.repaint();
}
const setG7 = v => { S7.g = clamp(v, -1, 5); $("i7g").value = S7.g; $("o7g").textContent = fx(S7.g, 2); upd7(); };
bindRange("i7g", "o7g", v => fx(v, 2), v => { S7.g = v; upd7(); });
bindSeg("i7p", v => { S7.p0 = +v; upd7(); });
$("b7ml").addEventListener("click", () => setG7(1.5));
$("b7map").addEventListener("click", () => setG7(gMAP(S7.p0)));
dragOn(F7, (x, y) => (S7.P && y >= S7.P.b.t - 10 && y <= S7.P.b.t + S7.P.b.h + 4 ? 1 : null), (k, x) => setG7(Math.round(S7.P.ix(x) * 100) / 100));
upd7();

/* ---------- §7 유도 띠 (π₀ = 0.9) / derivation strip (π₀ = 0.9) ---------- */
const P07 = 0.9, GM7 = gMAP(P07);
fig("d7a", HS, (ctx, w, h, c) => {
  const f0 = y => P07 * nPdf(y, 0, SG7), f1 = y => (1 - P07) * nPdf(y, A7, SG7);
  const P = new Plot(ctx, c, { l: 12, t: 40, w: w - 24, h: h - 70 }, [-2.5, 5.5], [0, 0.38]);
  withA(ctx, 0.16, () => { ctx.fillStyle = c.ok; ctx.fillRect(P.X(GM7), P.b.t, P.X(5.5) - P.X(GM7), P.b.h); });
  P.area(f1, GM7, 5.5, { color: "ok", alpha: 0.45 });
  P.curve(f0, -2.5, 5.5, { color: "sig" }); P.curve(f1, -2.5, 5.5, { color: "sig", dash: [6, 4] });
  line(ctx, [[12, P.Y(0)], [w - 12, P.Y(0)]], c.muted, 1.2);
  P.vline(GM7, { color: "fa", dash: [] });
  P.label(0, f0(0), "π₀f₀", { color: "sig", dx: 8, dy: 4, size: 11.5, w: "700" });
  P.label(A7, f1(A7), "π₁f₁", { color: "sig", dx: 6, dy: -6, size: 11.5, w: "700" });
  P.label(5.4, 0.3, tr("'1'로 판정", "decide '1'"), { color: "ok", align: "right", size: 11.5, w: "700" });
  txt(ctx, fx(GM7, 2), P.X(GM7), P.Y(0) + 15, { color: c.fa, size: 10.5, align: "center", mono: true, w: "600" });
});
fig("d7b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 44, t: 40, w: w - 58, h: h - 72 }, [0, 4], [-2, 2]);
  P.axes({ xt: [0, 1, 2, 3, 4], yt: [[-2, "0.01"], [-1, "0.1"], [0, "1"], [1, "10"], [2, "100"]], xlabel: "y (mV)", grid: true });
  P.curve(y => (A7 * y - A7 * A7 / 2) / Math.LN10, 0, 4, { color: "sig", lw: 2.4 });
  P.hline(Math.log10(P07 / (1 - P07)), { color: "fa", dash: [6, 4] });
  P.label(0.1, Math.log10(9), "π₀/π₁ = 9", { color: "fa", dy: -6, size: 11, w: "700" });
  dot(ctx, P.X(GM7), P.Y(Math.log10(9)), 5.5, c.fa);
  P.label(3.3, 0.2, "Λ(y)", { color: "sig", size: 12, w: "700" });
});
fig("d7c", HS, (ctx, w, h, c) => {
  const y = h * 0.55, X = nline(ctx, c, 18, w - 16, y, -0.3, 3.4, [0, 1.5, 3], v => fx(v, 1));
  dot(ctx, X(0), y, 5, c.sig); dot(ctx, X(3), y, 5, c.sig);
  txt(ctx, "H₀", X(0), y - 12, { color: c.sig, size: 12, align: "center", w: "700" }); txt(ctx, "H₁: A", X(3), y - 12, { color: c.sig, size: 12, align: "center", w: "700" });
  line(ctx, [[X(1.5), y - 22], [X(1.5), y + 6]], c.vio, 2); txt(ctx, "A/2 (ML)", X(1.5), y + 32, { color: c.vio, size: 11, align: "center", w: "700" });
  line(ctx, [[X(GM7), y - 22], [X(GM7), y + 6]], c.fa, 2.4); txt(ctx, "MAP", X(GM7), y - 28, { color: c.fa, size: 11, align: "center", w: "700" });
  arrow(ctx, X(1.5), y - 44, X(GM7), y - 44, c.fa, 2, 7); txt(ctx, "+0.7324", (X(1.5) + X(GM7)) / 2, y - 50, { color: c.fa, size: 11, align: "center", w: "700", mono: true });
  txt(ctx, fx(GM7, 4), X(GM7), y + 48, { color: c.fa, size: 11, align: "center", mono: true, w: "600" });
});

/* ---------- §8 p-value: tail 넓이와 p-value histogram (움직임) / tail area and the histogram of p-values (animated) ---------- */
const SE8 = 0.1;                                                 // 0.5/√25 mV
const S8 = { xb: 0.21, d: 0, R: rng(148), cnt: new Array(20).fill(0), K: 0, rej: 0 };
const pCdf8 = (u, d) => { if (u <= 0) return 0; if (u >= 1) return 1; const cc = Num.QInv(u / 2), dd = d / SE8; return Num.Q(cc - dd) + Num.Q(cc + dd); };
const power8 = d => Num.Q(1.96 - d / SE8) + Num.Q(1.96 + d / SE8);
const F8 = fig("cv8", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), z = S8.xb / SE8, az = Math.abs(z), p = 2 * Num.Q(az);
  // 왼쪽: H₀ 아래의 z와 양쪽 tail / left: z under H₀ with both tails
  const b0 = P[0], A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 30, w: b0.w - 58, h: b0.h - 74 }, [-4.2, 4.2], [0, 0.45]);
  A.axes({ xt: [-4, -2, 0, 2, 4], yt: [0, 0.2, 0.4], xlabel: tr("z (H₀ 아래)", "z (under H₀)"), ylabel: "density" });
  A.area(x => nPdf(x), az, 4.2, { color: "fa", alpha: 0.5 }); A.area(x => nPdf(x), -4.2, -az, { color: "fa", alpha: 0.5 });
  A.curve(x => nPdf(x), -4.2, 4.2, { color: "sig" });
  [-1.96, 1.96].forEach(v => A.vline(v, { color: "fa", dash: [3, 4], lw: 1.2 }));
  A.vline(clamp(z, -4.2, 4.2), { color: "vio", dash: [], lw: 2.4 });
  txt(ctx, `z = ${z.toFixed(2).replace("-", "−")}`, A.X(clamp(z, -4.2, 4.2)) + (z >= 0 ? -6 : 6), A.Y(0.43), { color: c.vio, align: z >= 0 ? "right" : "left", size: 12, w: "700", halo: c.bg });
  A.label(4.2, 0.3, `p ${eqs(p)} ${fx(p, 4)}`, { color: "fa", dx: -2, align: "right", size: 12.5, w: "700" });
  A.label(-1.96, 0.43, "±1.96", { color: "fa", dx: -4, align: "right", size: 10.5 });
  // 오른쪽: p-value histogram / right: histogram of p-values
  const b1 = P[1], edges = Stat.edges(0, 1, 20), th = edges.slice(0, 20).map((e, i) => (pCdf8(edges[i + 1], S8.d) - pCdf8(e, S8.d)) / 0.05);
  const dens = S8.K ? S8.cnt.map(v => v / (S8.K * 0.05)) : [];
  const ymax = Math.max(1.6, 1.15 * Math.max(...th, ...(dens.length ? dens : [0])));
  const B = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 30, w: b1.w - 58, h: b1.h - 74 }, [0, 1], [0, ymax]);
  B.axes({ xt: [0, 0.25, 0.5, 0.75, 1], yt: niceTicks(0, ymax, 4), xlabel: "p-value", ylabel: "density" });
  if (dens.length) B.hist(edges, dens, { color: "miss", alpha: 0.6 });
  th.forEach((v, i) => dot(ctx, B.X(edges[i] + 0.025), B.Y(Math.min(v, ymax)), 3.5, c.sig));
  ctx.save(); ctx.strokeStyle = c.fa; ctx.lineWidth = 1.6; ctx.strokeRect(B.X(0), B.b.t, B.X(0.05) - B.X(0), B.b.h); ctx.restore();
  B.legend([["sig", tr("이론", "theory")], ["miss", tr(`simulation ${S8.K}번`, `simulation, ${S8.K} runs`)]], { w: 150 });
});
function read8() {
  const z = S8.xb / SE8, p = 2 * Num.Q(Math.abs(z));
  const sim = S8.K ? tr(`simulation ${S8.K}번 (참 offset ${fx(S8.d, 1)} mV): p < 0.05인 비율 ${fx(S8.rej / S8.K, 4)} (이론 ${fx(power8(S8.d), 4)})`, `Simulation, ${S8.K} runs (true offset ${fx(S8.d, 1)} mV): fraction with p < 0.05 is ${fx(S8.rej / S8.K, 4)} (theory ${fx(power8(S8.d), 4)})`)
    : tr(`'▶ 재생'으로 p-value histogram을 쌓아 보세요 (참 offset ${fx(S8.d, 1)} mV, 이론상 p < 0.05인 비율 ${fx(power8(S8.d), 4)}).`, `Press '▶ Play' to pile up a p-value histogram (true offset ${fx(S8.d, 1)} mV; in theory p < 0.05 with probability ${fx(power8(S8.d), 4)}).`);
  readMix("r8", [{ tex: `\\bar x = ${fx(S8.xb, 2)}` }, " mV → ", { tex: `z = ${z.toFixed(2)},\\ p = 2Q(|z|) ${eqsT(p)} ${fx(p, 4)}` }, p < 0.05 ? tr(" < 0.05: H₀를 버립니다", " < 0.05: reject H₀") : tr(" ≥ 0.05: H₀를 버리지 못합니다", " ≥ 0.05: H₀ is not rejected"), { br: true }, sim]);
}
function reset8() { S8.R.reseed(148); S8.cnt.fill(0); S8.K = 0; S8.rej = 0; read8(); }
anim({ play: "b8p", reset: "b8r", target: "cv8",
  step: () => {
    for (let i = 0; i < 20; i++) { const zz = S8.R.norm(S8.d / SE8, 1), pv = 2 * Num.Q(Math.abs(zz)); S8.cnt[Math.min(19, Math.floor(pv / 0.05))]++; S8.K++; if (pv < 0.05) S8.rej++; }
    read8(); return S8.K < 20000;
  }, onReset: reset8, draw: () => F8.repaint() });
bindRange("i8x", "o8x", v => fx(v, 2), v => { S8.xb = v; read8(); F8.repaint(); });
bindSeg("i8h", v => { S8.d = +v; reset8(); F8.repaint(); });
reset8(); F8.repaint();
