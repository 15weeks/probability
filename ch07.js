/* 7장 continuous random variable: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 7, continuous random variables: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 (PDF, CDF) = 파랑 (c.sig), simulation·sample = 주황 (c.miss), 구하는 넓이·기울기 = 초록 (c.ok),
   오차·threshold = 빨강 (c.fa), 평균·quantizer 출력 = 보라 (c.vio) / theory blue, simulation orange, the computed area or slope green, errors red, means violet */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const fxT = (v, d) => fx(v, d).replace("−", "-");                // KaTeX 안에서는 ASCII 빼기 / ASCII minus inside KaTeX
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const nfmt = v => v.toLocaleString("en-US");
// 아주 작은 수를 KaTeX로 (유효 숫자 3자리) / small numbers for KaTeX (3 significant digits)
function texSci(v) {
  if (v === 0) return "0";
  if (Math.abs(v) >= 0.01) return fxT(v, 4);
  const e = Math.floor(Math.log10(Math.abs(v))), m = v / Math.pow(10, e);
  return `${m.toFixed(2)} \\times 10^{${e}}`;
}
// 아래가 뾰족한 삼각형 손잡이 / a triangular handle pointing up at (x, y)
function handle(ctx, x, y, col, s = 7) { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + 1.7 * s); ctx.lineTo(x - s, y + 1.7 * s); ctx.closePath(); ctx.fill(); ctx.restore(); }
const blank = xs => xs.map(v => [v, ""]);                         // 눈금선만, 글자 없음 / grid lines without labels
// 범례를 그래프 오른쪽 아래에 (CDF처럼 오른쪽 위가 곡선으로 찰 때) / legend at the bottom right (when a CDF fills the top right)
function legendBR(ctx, c, P, items, w) {
  let y = P.b.t + P.b.h - 17 * items.length - 4; const x = P.b.l + P.b.w - w;
  items.forEach(([cl, s]) => { ctx.save(); ctx.fillStyle = c[cl] || cl; ctx.globalAlpha = 0.85; ctx.fillRect(x, y, 12, 10); ctx.restore(); txt(ctx, s, x + 17, y + 9, { color: c.ink, size: 11.5, halo: c.bg }); y += 17; });
}

/* ---------- 이 장의 distribution / distributions used in this chapter ----------
   pdf, cdf, inv (quantile), mean, var, [lo, hi] (값이 있는 범위 / support), fmax (그림의 높이), draw(R) (sample 하나) */
function triD() {   // uniform (0, 1) 두 개의 합 / sum of two uniforms on (0, 1)
  return { lo: 0, hi: 2, mean: 1, var: 1 / 6, fmax: 1, pdf: x => (x <= 0 || x >= 2 ? 0 : x <= 1 ? x : 2 - x),
    cdf: x => (x <= 0 ? 0 : x <= 1 ? x * x / 2 : x < 2 ? 1 - (2 - x) * (2 - x) / 2 : 1),
    inv: u => (u <= 0.5 ? Math.sqrt(2 * u) : 2 - Math.sqrt(2 * (1 - u))), draw: R => R.u() + R.u() };
}
function expD(lam, hi) {
  return { lo: 0, hi, lam, mean: 1 / lam, var: 1 / (lam * lam), fmax: lam, pdf: x => (x < 0 ? 0 : lam * Math.exp(-lam * x)),
    cdf: x => (x <= 0 ? 0 : 1 - Math.exp(-lam * x)), inv: u => -Math.log(1 - u) / lam, draw: R => R.expo(lam) };
}
function sinD() {   // 무작위 시각에 읽은 amplitude 1의 sine (arcsine) / a unit sine read at a random time (arcsine)
  return { lo: -1, hi: 1, mean: 0, var: 0.5, fmax: 3.2, pdf: x => (Math.abs(x) >= 1 ? 0 : 1 / (Math.PI * Math.sqrt(1 - x * x))),
    cdf: x => (x <= -1 ? 0 : x >= 1 ? 1 : 0.5 + Math.asin(x) / Math.PI), inv: u => Math.sin(Math.PI * (u - 0.5)), draw: R => Math.sin(2 * Math.PI * R.u()) };
}
function uniD(a, b) {
  return { lo: a, hi: b, mean: (a + b) / 2, var: (b - a) * (b - a) / 12, fmax: 1 / (b - a), pdf: x => (x < a || x > b ? 0 : 1 / (b - a)),
    cdf: x => (x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a)), inv: u => a + u * (b - a), draw: R => a + (b - a) * R.u() };
}
const BLK = [0.2, 0.5, 0.3];       // [0,1], [1,2], [2,3]의 높이 / heights on [0,1], [1,2], [2,3]
function blkD() {
  return { lo: 0, hi: 3, mean: 1.6, var: 9.4 / 3 - 2.56, fmax: 0.5, pdf: x => (x < 0 || x >= 3 ? 0 : BLK[Math.floor(x)]),
    cdf: x => { if (x <= 0) return 0; if (x >= 3) return 1; const i = Math.floor(x); let s = 0; for (let j = 0; j < i; j++) s += BLK[j]; return s + BLK[i] * (x - i); },
    inv: u => (u <= 0.2 ? u / 0.2 : u <= 0.7 ? 1 + (u - 0.2) / 0.5 : 2 + (u - 0.7) / 0.3) };
}

/* ---------- §1 density 눈금 histogram: 칸이 좁아진다 (움직임) / density-scale histogram with narrowing bins (animated) ---------- */
const FINE = 2400, DIVS = [4, 5, 6, 8, 10, 12, 15, 16, 20, 24, 25, 30, 32, 40, 48, 50, 60, 75, 80, 96, 100];   // 2400의 약수만 → 칸을 정확히 묶는다 / divisors of 2400, so fine bins merge exactly
const D1 = { tri: triD(), exp: expD(1, 7), sin: sinD() };
const S1 = { d: "tri", R: rng(71) };
function reset1() { Object.assign(S1, { fine: new Uint32Array(FINE), n: 0, rug: [] }); S1.R.reseed(71); }
reset1();
function add1(m) {
  const D = D1[S1.d];
  for (let i = 0; i < m; i++) {
    const x = D.draw(S1.R), j = Math.floor((x - D.lo) / (D.hi - D.lo) * FINE); S1.n++;
    if (j >= 0 && j < FINE) S1.fine[j]++;
    if (i >= m - 50) S1.rug.push(x);
  }
  if (S1.rug.length > 50) S1.rug.splice(0, S1.rug.length - 50);
}
function bins1() { const t = 2 * Math.cbrt(Math.max(1, S1.n)); let m = 4; DIVS.forEach(d => { if (d <= t) m = d; }); return m; }
function dens1(m) {
  const D = D1[S1.d], bw = (D.hi - D.lo) / m, k = FINE / m, out = new Array(m).fill(0);
  if (!S1.n) return out;
  for (let i = 0; i < m; i++) { let s = 0; for (let j = i * k; j < (i + 1) * k; j++) s += S1.fine[j]; out[i] = s / (S1.n * bw); }
  return out;
}
const F1 = fig("cv1", w => H(w, 0.52, 320, 410), (ctx, w, h, c) => {
  const D = D1[S1.d], m = bins1(), dens = dens1(m), pad = (D.hi - D.lo) * 0.04;
  const ymax = S1.d === "sin" ? 3.4 : Math.max(D.fmax, ...dens) * 1.22;
  const P = new Plot(ctx, c, plotBox(w, h, { l: 56, b: 42, t: 48 }), [D.lo - pad, D.hi + pad], [0, ymax]);
  // 맨 위: 최근 sample 50개 / top strip: the latest 50 samples
  line(ctx, [[P.b.l, 22], [P.b.l + P.b.w, 22]], c.line, 1);
  S1.rug.forEach(x => { if (x >= D.lo - pad && x <= D.hi + pad) line(ctx, [[P.X(x), 12], [P.X(x), 22]], c.miss, 1.5); });
  txt(ctx, tr("최근 sample", "latest samples"), 6, 21, { color: c.miss, size: 10.5, halo: c.bg });
  P.axes({ xt: niceTicks(D.lo, D.hi, 8), yt: niceTicks(0, ymax, 4), xlabel: "x", ylabel: tr("density = bin에 든 비율 ÷ bin 폭", "density = fraction in bin ÷ bin width") });
  P.hist(Stat.edges(D.lo, D.hi, m), dens, { color: "miss", alpha: 0.62 });
  P.curve(x => Math.min(D.pdf(x), ymax * 1.5), D.lo + 1e-6, D.hi - 1e-6, { color: "sig", lw: 2.4, n: 500 });
  P.legend([["sig", "PDF f_X(x)"], ["miss", tr(`histogram (N = ${nfmt(S1.n)}, bin ${m}개)`, `histogram (N = ${nfmt(S1.n)}, ${m} bins)`)]], { w: 240 });
});
function read1() {
  const D = D1[S1.d], m = bins1(), bw = (D.hi - D.lo) / m;
  if (!S1.n) { readMix("r1", [tr("아직 sample이 없습니다. '▶ 재생'을 누르세요. PDF 아래 넓이 전체는 ", "No samples yet. Press '▶ Play'. The total area under the PDF is "), { tex: "\\int f_X(x)\\,dx = 1" }]); return; }
  const dens = dens1(m); let g = 0;
  for (let i = 0; i < m; i++) { const a = D.lo + i * bw, e = (D.cdf(a + bw) - D.cdf(a)) / bw; g = Math.max(g, Math.abs(dens[i] - e)); }
  readMix("r1", [tr(`N = ${nfmt(S1.n)}, bin ${m}개 (`, `N = ${nfmt(S1.n)}, ${m} bins (`), { tex: `\\Delta x = ${fxT(bw, 4)}` },
    tr(`): 막대 높이와 그 bin에서 PDF의 평균 높이의 가장 큰 차이 ${fx(g, 3)}`, `): largest gap between a bar and the PDF's average height over its bin: ${fx(g, 3)}`)]);
}
bindSeg("i1d", v => { S1.d = v; reset1(); read1(); F1.repaint(); });
anim({ play: "b1p", once: "b1o", reset: "b1r", target: "cv1",
  step: (dt, once) => { add1(once ? 1000 : Math.min(3000, Math.max(1, Math.round(S1.n * 0.012)))); read1(); return S1.n < 200000; },
  onReset: () => { reset1(); read1(); }, draw: () => F1.repaint() });
read1();

/* ---------- §2 넓이와 CDF (손잡이를 끌기) / area and CDF (draggable handles) ---------- */
const D2 = { exp: expD(0.5, 9), uni: uniD(-1, 1), tri: triD() };
const R2 = { exp: [0, 8], uni: [-1.5, 1.5], tri: [-0.3, 2.3] };
const START2 = { exp: [1, 1, 3], uni: [0.5, -0.2, 0.5], tri: [1.5, 0.5, 1.5] };   // [x, a, b]
const S2 = { d: "exp", m: "le", x: 1, a: 1, b: 3, P: null };
const F2 = fig("cv2", w => H(w, 0.72, 430, 540), (ctx, w, h, c) => {
  const D = D2[S2.d], [x0, x1] = R2[S2.d], hTop = Math.round(h * 0.5), ymax = D.fmax * 1.3;
  const P = new Plot(ctx, c, { l: 58, t: 26, w: w - 74, h: hTop - 26 - 34 }, [x0, x1], [0, ymax]);
  P.axes({ xt: blank(niceTicks(x0, x1, 8)), yt: niceTicks(0, ymax, 3), ylabel: "f_X(x)" });
  const lo = S2.m === "le" ? x0 : S2.a, hi = S2.m === "le" ? S2.x : S2.b;
  P.area(D.pdf, lo, hi, { color: "ok", alpha: 0.38, n: 400 });
  P.curve(D.pdf, x0, x1, { color: "sig", lw: 2.4, n: 500 });
  const hs = S2.m === "le" ? [["x", S2.x]] : [["a", S2.a], ["b", S2.b]];
  hs.forEach(([nm, v]) => { P.vline(v, { color: "ok", dash: [5, 4], lw: 1.6 }); handle(ctx, P.X(v), P.b.t + P.b.h + 2, c.ok); txt(ctx, nm, P.X(v), P.b.t + P.b.h + 28, { color: c.ok, size: 12.5, w: "700", align: "center", it: true }); });
  const area = S2.m === "le" ? D.cdf(S2.x) : D.cdf(S2.b) - D.cdf(S2.a);
  txt(ctx, tr(`초록 넓이 = ${fx(area, 4)}`, `green area = ${fx(area, 4)}`), P.b.l + P.b.w, P.b.t + 4, { color: c.ok, size: 12, w: "700", align: "right", halo: c.bg });
  // 아래: CDF / below: the CDF
  const Q = new Plot(ctx, c, { l: 58, t: hTop + 22, w: w - 74, h: h - hTop - 22 - 42 }, [x0, x1], [0, 1.05]);
  Q.axes({ xt: niceTicks(x0, x1, 8), yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "x", ylabel: "F_X(x)" });
  Q.curve(D.cdf, x0, x1, { color: "sig", lw: 2.4, n: 500 });
  const bx = Q.X(x0) + 7;
  if (S2.m === "le") {
    const F = D.cdf(S2.x);
    Q.seg(x0, F, S2.x, F, { color: "ok", lw: 1.4, dash: [4, 3] }); Q.seg(S2.x, 0, S2.x, F, { color: "ok", lw: 1.4, dash: [4, 3] });
    line(ctx, [[bx, Q.Y(0)], [bx, Q.Y(F)]], c.ok, 6); dot(ctx, Q.X(S2.x), Q.Y(F), 6, c.ok);
    txt(ctx, `F(x) = ${fx(F, 4)}`, bx + 8, Q.Y(F) - 10, { color: c.ok, size: 12, w: "700", halo: c.bg });
  } else {
    const Fa = D.cdf(S2.a), Fb = D.cdf(S2.b);
    [[S2.a, Fa], [S2.b, Fb]].forEach(([v, F]) => { Q.seg(x0, F, v, F, { color: "ok", lw: 1.2, dash: [4, 3] }); dot(ctx, Q.X(v), Q.Y(F), 5, c.ok); });
    line(ctx, [[bx, Q.Y(Fa)], [bx, Q.Y(Fb)]], c.ok, 6);
    txt(ctx, `F(b) − F(a) = ${fx(Fb - Fa, 4)}`, bx + 8, (Q.Y(Fa) + Q.Y(Fb)) / 2 + 4, { color: c.ok, size: 12, w: "700", halo: c.bg });
  }
  S2.P = P;
});
function read2() {
  const D = D2[S2.d];
  if (S2.m === "le") readMix("r2", [{ tex: `F_X(${fxT(S2.x, 2)}) = P(X \\le ${fxT(S2.x, 2)}) = ${fxT(D.cdf(S2.x), 4)}` }]);
  else { const Fa = D.cdf(S2.a), Fb = D.cdf(S2.b); readMix("r2", [{ tex: `P(${fxT(S2.a, 2)} < X \\le ${fxT(S2.b, 2)}) = F_X(${fxT(S2.b, 2)}) - F_X(${fxT(S2.a, 2)}) = ${fxT(Fb, 4)} - ${fxT(Fa, 4)} = ${fxT(Fb - Fa, 4)}` }]); }
}
function sync2() {
  const [x0, x1] = R2[S2.d], ea = $("i2a"), eb = $("i2b");
  [ea, eb].forEach(e => { e.min = x0; e.max = x1; });
  ea.disabled = S2.m === "le";
  ea.value = S2.a; eb.value = S2.m === "le" ? S2.x : S2.b;
  $("o2a").textContent = fx(S2.a, 2); $("o2b").textContent = fx(S2.m === "le" ? S2.x : S2.b, 2);
}
function upd2() { sync2(); read2(); F2.repaint(); }
bindSeg("i2d", v => { S2.d = v; [S2.x, S2.a, S2.b] = START2[v]; upd2(); });
bindSeg("i2m", v => { S2.m = v; upd2(); });
bindRange("i2a", "o2a", v => fx(v, 2), v => { S2.a = Math.min(v, S2.b); upd2(); });
bindRange("i2b", "o2b", v => fx(v, 2), v => { if (S2.m === "le") S2.x = v; else S2.b = Math.max(v, S2.a); upd2(); });
dragOn(F2, px => { if (!S2.P) return null; if (S2.m === "le") return "x"; const v = S2.P.ix(px); return Math.abs(v - S2.a) < Math.abs(v - S2.b) ? "a" : "b"; },
  (hd, px) => { const [x0, x1] = R2[S2.d], v = Math.round(clamp(S2.P.ix(px), x0, x1) * 100) / 100;
    if (hd === "x") S2.x = v; else if (hd === "a") S2.a = Math.min(v, S2.b); else S2.b = Math.max(v, S2.a); upd2(); });
upd2();

/* ---------- §3 유도 띠: CDF와 PDF / derivation strip: CDF and PDF ---------- */
const G3 = { pdf: x => (x <= 0 ? 0 : x * Math.exp(-x)), cdf: x => (x <= 0 ? 0 : 1 - Math.exp(-x) * (1 + x)) };   // Gamma(2, 1): 매끈한 예 / a smooth example
const X3 = 1.6, DX3 = 0.4;
fig("d3a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 52, h: h - 72 }, [0, 6], [0, 0.42]);
  P.axes({ xt: blank([0, 2, 4, 6]), yt: [], xlabel: "" });
  P.area(G3.pdf, 0, X3, { color: "sig", alpha: 0.3 });
  P.curve(G3.pdf, 0, 6, { color: "sig", lw: 2.2 });
  P.vline(X3, { color: "ink", dash: [4, 3], lw: 1.2 });
  txt(ctx, "x", P.X(X3), P.b.t + P.b.h + 15, { color: c.ink, size: 12.5, it: true, align: "center" });
  txt(ctx, "F(x)", P.X(X3 * 0.55), P.Y(0.11), { color: c.sig, size: 12.5, w: "700", align: "center", halo: c.bg });
  txt(ctx, "f(t)", P.X(3.4), P.Y(G3.pdf(3.4)) - 8, { color: c.sig, size: 12, w: "600" });
});
fig("d3b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 52, h: h - 72 }, [0, 6], [0, 0.42]);
  P.axes({ xt: blank([0, 2, 4, 6]), yt: [], xlabel: "" });
  P.area(G3.pdf, 0, X3, { color: "sig", alpha: 0.14 });
  P.area(G3.pdf, X3, X3 + DX3, { color: "ok", alpha: 0.65 });
  P.curve(G3.pdf, 0, 6, { color: "sig", lw: 2.2 });
  const yb = P.b.t + P.b.h + 12;
  line(ctx, [[P.X(X3), yb], [P.X(X3 + DX3), yb]], c.ok, 1.4); line(ctx, [[P.X(X3), yb - 4], [P.X(X3), yb + 4]], c.ok, 1.4); line(ctx, [[P.X(X3 + DX3), yb - 4], [P.X(X3 + DX3), yb + 4]], c.ok, 1.4);
  txt(ctx, "Δx", P.X(X3 + DX3) + 6, yb + 4, { color: c.ok, size: 12, w: "700" });
  txt(ctx, "f(x)·Δx", P.X(X3 + DX3) + 8, P.Y(G3.pdf(X3)) - 6, { color: c.ok, size: 12.5, w: "700", halo: c.bg });
});
fig("d3c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 52, h: h - 72 }, [0, 6], [0, 1.08]);
  P.axes({ xt: blank([0, 2, 4, 6]), yt: [0, 1], xlabel: "" });
  P.curve(G3.cdf, 0, 6, { color: "sig", lw: 2.2 });
  const F = G3.cdf(X3), s = G3.pdf(X3), dx = 1.1;
  P.seg(X3 - dx, F - s * dx, X3 + dx, F + s * dx, { color: "ok", lw: 2.4 });
  dot(ctx, P.X(X3), P.Y(F), 5, c.ok);
  txt(ctx, "x", P.X(X3), P.b.t + P.b.h + 15, { color: c.ink, size: 12.5, it: true, align: "center" });
  txt(ctx, tr("기울기 = f(x)", "slope = f(x)"), P.X(X3 + 0.35), P.Y(F) + 22, { color: c.ok, size: 12.5, w: "700", halo: c.bg });
  txt(ctx, "F(x)", P.X(4.6), P.Y(G3.cdf(4.6)) + 18, { color: c.sig, size: 12, w: "600" });
});

/* ---------- §3 CDF의 기울기 = PDF (끌기) / the slope of the CDF is the PDF (draggable) ---------- */
const D3 = { exp: expD(0.5, 9), blk: blkD(), tri: triD() };
const R3 = { exp: [0, 8], blk: [-0.5, 3.5], tri: [-0.3, 2.3] };
const START3 = { exp: 1, blk: 1.5, tri: 0.6 };
const S3 = { d: "exp", x: 1, h: 0.5, P: null };
const F3 = fig("cv3", w => H(w, 0.72, 430, 540), (ctx, w, h, c) => {
  const D = D3[S3.d], [x0, x1] = R3[S3.d], hTop = Math.round(h * 0.52), x = S3.x, dh = S3.h;
  const F = D.cdf(x), F2v = D.cdf(x + dh), sec = (F2v - F) / dh, f = D.pdf(x);
  const P = new Plot(ctx, c, { l: 58, t: 26, w: w - 74, h: hTop - 26 - 30 }, [x0, x1], [0, 1.08]);
  P.axes({ xt: blank(niceTicks(x0, x1, 8)), yt: [0, 0.5, 1], ylabel: "F_X(x)" });
  P.curve(D.cdf, x0, x1, { color: "sig", lw: 2.4, n: 500 });
  const span = (x1 - x0) * 0.16;
  P.clip(() => { P.seg(x - span, F - f * span, x + span, F + f * span, { color: "ok", lw: 2.6 }); P.seg(x, F, x + dh, F2v, { color: "miss", lw: 2.4 }); });
  dot(ctx, P.X(x + dh), P.Y(F2v), 4.5, c.miss); dot(ctx, P.X(x), P.Y(F), 6, c.ok);
  legendBR(ctx, c, P, [["ok", tr(`tangent 기울기 f(x) = ${fx(f, 4)}`, `tangent slope f(x) = ${fx(f, 4)}`)], ["miss", tr(`secant 기울기 = ${fx(sec, 4)}`, `secant slope = ${fx(sec, 4)}`)]], 220);
  handle(ctx, P.X(x), P.b.t + P.b.h + 2, c.ok); txt(ctx, "x", P.X(x), P.b.t + P.b.h + 28, { color: c.ok, size: 12.5, w: "700", it: true, align: "center" });
  // 아래: PDF / below: the PDF
  const ymax = D.fmax * 1.3, Q = new Plot(ctx, c, { l: 58, t: hTop + 22, w: w - 74, h: h - hTop - 22 - 42 }, [x0, x1], [0, ymax]);
  Q.axes({ xt: niceTicks(x0, x1, 8), yt: niceTicks(0, ymax, 3), xlabel: "x", ylabel: "f_X(x)" });
  Q.area(D.pdf, x, x + dh, { color: "miss", alpha: 0.28, n: 200 });
  Q.curve(D.pdf, x0, x1, { color: "sig", lw: 2.4, n: 600 });
  Q.seg(x, sec, x + dh, sec, { color: "miss", lw: 2.2, dash: [5, 3] });
  Q.seg(x, 0, x, f, { color: "ok", lw: 1.6, dash: [4, 3] }); dot(ctx, Q.X(x), Q.Y(f), 6, c.ok);
  txt(ctx, tr("주황 = 구간 [x, x + Δx]의 평균 density", "orange = average density over [x, x + Δx]"), Q.b.l + Q.b.w, Q.b.t + 4, { color: c.miss, size: 11, align: "right", halo: c.bg });
  S3.P = P;
});
function read3() {
  const D = D3[S3.d], x = S3.x, dh = S3.h, sec = (D.cdf(x + dh) - D.cdf(x)) / dh;
  readMix("r3", [{ tex: `\\frac{F(x + \\Delta x) - F(x)}{\\Delta x} = ${fxT(sec, 4)}` }, `  (x = ${fx(x, 2)}, Δx = ${fx(dh, 2)})  →  `, tr("Δx → 0이면 ", "as Δx → 0, "), { tex: `f_X(x) = F_X'(x) = ${fxT(D.pdf(x), 4)}` }]);
}
function sync3() { const [x0, x1] = R3[S3.d], e = $("i3x"); e.min = x0; e.max = x1; e.value = S3.x; $("o3x").textContent = fx(S3.x, 2); }
function upd3() { sync3(); read3(); F3.repaint(); }
bindSeg("i3d", v => { S3.d = v; S3.x = START3[v]; upd3(); });
bindRange("i3x", "o3x", v => fx(v, 2), v => { S3.x = v; upd3(); });
bindRange("i3h", "o3h", v => fx(v, 2), v => { S3.h = v; upd3(); });
dragOn(F3, () => (S3.P ? "x" : null), (hd, px) => { const [x0, x1] = R3[S3.d]; S3.x = Math.round(clamp(S3.P.ix(px), x0, x1) * 100) / 100; upd3(); });
upd3();

/* ---------- §4 유도 띠: SQNR / derivation strip: SQNR ---------- */
fig("d4a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 52, h: h - 72 }, [-0.62, 0.62], [0, 0.3]);
  P.axes({ xt: [[-0.5, "−Δ/2"], [0, "0"], [0.5, "Δ/2"]], yt: [], xlabel: "e" });
  alpha(ctx, 0.22, () => { ctx.fillStyle = c.fa; ctx.fillRect(P.X(-0.5), P.Y(1 / 12), P.X(0.5) - P.X(-0.5), P.Y(0) - P.Y(1 / 12)); });
  P.curve(u => u * u, -0.5, 0.5, { color: "ink", lw: 2 });
  P.hline(1 / 12, { color: "fa", dash: [5, 4], lw: 1.6 });
  txt(ctx, "e²", P.X(0.42), P.Y(0.2), { color: c.ink, size: 12.5, w: "700" });
  txt(ctx, tr("평균 Δ²/12", "mean Δ²/12"), P.X(0), P.Y(1 / 12) - 7, { color: c.fa, size: 12, w: "700", align: "center", halo: c.bg });
});
const QZ = (x, b) => { const D = 2 / Math.pow(2, b); return clamp(D * (Math.floor(x / D) + 0.5), -1 + D / 2, 1 - D / 2); };
fig("d4b", HS, (ctx, w, h, c) => {
  const b = 3, D = 2 / 8, P = new Plot(ctx, c, { l: 40, t: 40, w: w - 86, h: h - 64 }, [0, 1], [-1.12, 1.12]);
  P.axes({ xt: [], yt: [], xlabel: "" });
  for (let k = 0; k < 8; k++) P.hline(-1 + D / 2 + k * D, { color: "line", dash: [2, 3], lw: 1 });
  P.curve(t => Math.sin(2 * Math.PI * t), 0, 1, { color: "sig", lw: 2.2 });
  const pts = []; for (let i = 0; i <= 400; i++) { const t = i / 400 * 0.9999; pts.push([P.X(t), P.Y(QZ(Math.sin(2 * Math.PI * t), b))]); }
  line(ctx, pts, c.vio, 1.8);
  const xr = P.b.l + P.b.w + 10;
  line(ctx, [[xr, P.Y(1)], [xr, P.Y(-1)]], c.ink, 1.3); line(ctx, [[xr - 4, P.Y(1)], [xr + 4, P.Y(1)]], c.ink, 1.3); line(ctx, [[xr - 4, P.Y(-1)], [xr + 4, P.Y(-1)]], c.ink, 1.3);
  txt(ctx, "2A", xr + 6, P.Y(0) - 4, { color: c.ink, size: 12, w: "700" }); txt(ctx, "= 8Δ", xr + 6, P.Y(0) + 12, { color: c.ink, size: 11 });
  txt(ctx, "b = 3", P.b.l + 4, P.b.t + P.b.h + 16, { color: c.vio, size: 11.5, w: "600" });
});
fig("d4c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 54, h: h - 72 }, [0, 17], [0, 110]);
  P.axes({ xt: [0, 4, 8, 12, 16], yt: [0, 50, 100], xlabel: "b (bit)" });
  P.curve(b => 10 * Math.log10(1.5) + b * 10 * Math.log10(4), 0, 17, { color: "sig", lw: 2.2 });
  [[8, "49.93"], [12, "74.01"], [16, "98.09"]].forEach(([b, s]) => { const y = 10 * Math.log10(1.5 * Math.pow(4, b)); dot(ctx, P.X(b), P.Y(y), 4.5, c.sig); txt(ctx, s, P.X(b) - 6, P.Y(y) - 8, { color: c.sig, size: 11, align: "right", w: "600", halo: c.bg }); });
  txt(ctx, "dB", P.b.l + 4, P.b.t + 10, { color: c.muted, size: 11 });
});

/* ---------- §4 quantization 오차 (움직임) / quantization error (animated) ---------- */
const S4 = { b: 3, inp: "sin", R: rng(74) };
const NB4 = 24;
function reset4() { Object.assign(S4, { n: 0, se: 0, sx: 0, hist: new Array(NB4).fill(0), recent: [] }); S4.R.reseed(74); }
reset4();
const sig4 = t => (S4.inp === "sin" ? Math.sin(2 * Math.PI * t) : -1 + 2 * t);    // t ∈ [0, 1): 한 주기 / one period
function add4(m) {
  const D = 2 / Math.pow(2, S4.b);
  for (let i = 0; i < m; i++) {
    const t = S4.R.u(), x = sig4(t), e = QZ(x, S4.b) - x;
    S4.n++; S4.se += e * e; S4.sx += x * x; S4.hist[clamp(Math.floor((e / D + 0.5) * NB4), 0, NB4 - 1)]++;
    if (i >= m - 40) S4.recent.push([t, e]);
  }
  if (S4.recent.length > 40) S4.recent.splice(0, S4.recent.length - 40);
}
const F4 = fig("cv4", w => (w >= 640 ? H(w, 0.5, 340, 420) : H(w, 1.35, 620, 740)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 26, 300), b = S4.b, D = 2 / Math.pow(2, b), p0 = Pn[0], hs = Math.round(p0.h * 0.55);
  const A = new Plot(ctx, c, { l: p0.x + 52, t: p0.y + 24, w: p0.w - 62, h: hs - 24 - 10 }, [0, 1], [-1.15, 1.15]);
  A.axes({ xt: blank([0, 0.25, 0.5, 0.75, 1]), yt: [-1, 0, 1], ylabel: tr("입력 x (파랑), 출력 Q(x) (보라)", "input x (blue), output Q(x) (violet)") });
  if (b <= 4) for (let k = 0; k < Math.pow(2, b); k++) A.hline(-1 + D / 2 + k * D, { color: "line", dash: [2, 3], lw: 1 });
  A.curve(sig4, 0, 0.9999, { color: "sig", lw: 2, n: 400 });
  const pts = []; for (let i = 0; i <= 900; i++) { const t = i / 900 * 0.9999; pts.push([A.X(t), A.Y(QZ(sig4(t), b))]); }
  A.clip(() => line(ctx, pts, c.vio, 2));
  const E = new Plot(ctx, c, { l: p0.x + 52, t: p0.y + hs + 22, w: p0.w - 62, h: p0.h - hs - 22 - 40 }, [0, 1], [-0.8 * D, 0.8 * D]);
  E.axes({ xt: [0, 0.25, 0.5, 0.75, 1], yt: [[-D / 2, "−Δ/2"], [0, "0"], [D / 2, "Δ/2"]], xlabel: tr("시간 (한 주기 = 1)", "time (one period = 1)"), ylabel: "e = Q(x) − x" });
  E.hline(D / 2, { color: "fa", dash: [4, 3], lw: 1.2 }); E.hline(-D / 2, { color: "fa", dash: [4, 3], lw: 1.2 });
  E.curve(t => QZ(sig4(t), b) - sig4(t), 0, 0.9999, { color: "fa", lw: 1.5, n: 1400 });
  S4.recent.forEach(([t, e]) => dot(ctx, E.X(t), E.Y(e), 3.2, c.miss));
  // 오른쪽: e/Δ의 histogram / right: histogram of e/Δ
  const p1 = Pn[1], dens = S4.hist.map(v => (S4.n ? v * NB4 / S4.n : 0)), ymax = Math.max(1.6, ...dens) * 1.1;
  const P = new Plot(ctx, c, { l: p1.x + 52, t: p1.y + 24, w: p1.w - 64, h: p1.h - 24 - 40 }, [-0.62, 0.62], [0, ymax]);
  P.axes({ xt: [[-0.5, "−0.5"], [0, "0"], [0.5, "0.5"]], yt: niceTicks(0, ymax, 4), xlabel: "e / Δ", ylabel: "density" });
  P.hist(Stat.edges(-0.5, 0.5, NB4), dens, { color: "miss", alpha: 0.65 });
  P.seg(-0.5, 0, -0.5, 1, { color: "sig", lw: 2 }); P.seg(-0.5, 1, 0.5, 1, { color: "sig", lw: 2.4 }); P.seg(0.5, 1, 0.5, 0, { color: "sig", lw: 2 });
  P.legend([["sig", tr("uniform (높이 1)", "uniform (height 1)")], ["miss", tr(`simulation (${nfmt(S4.n)}개)`, `simulation (${nfmt(S4.n)} samples)`)]], { w: 175 });
});
function read4() {
  const b = S4.b, D = 2 / Math.pow(2, b), th = 10 * Math.log10(1.5 * Math.pow(4, b));
  const parts = [{ tex: `b = ${b}:\\ \\Delta = 2/2^{${b}} = ${fxT(D, 4)}` }, tr(" (범위 ±1), ", " (range ±1), "), { tex: `\\Delta^2/12 = ${texSci(D * D / 12)}` }, { br: true }];
  if (S4.n) {
    const v = S4.se / S4.n, s = 10 * Math.log10(S4.sx / S4.se);
    parts.push(tr(`${nfmt(S4.n)}개: 오차 variance ${fx(v / (D * D / 12), 3)} × Δ²/12, SQNR simulation ${fx(s, 2)} dB, 식 `, `${nfmt(S4.n)} samples: error variance ${fx(v / (D * D / 12), 3)} × Δ²/12, SQNR simulation ${fx(s, 2)} dB, formula `), { tex: `10\\log_{10}(1.5 \\cdot 4^{${b}}) = ${fxT(th, 2)}` }, " dB");
  } else parts.push(tr("SQNR 식 ", "SQNR formula "), { tex: `10\\log_{10}(1.5 \\cdot 4^{${b}}) = ${fxT(th, 2)}` }, tr(" dB. '▶ 재생'으로 오차를 모으세요.", " dB. Press '▶ Play' to collect errors."));
  readMix("r4", parts);
}
bindRange("i4b", "o4b", v => String(v), v => { S4.b = v; reset4(); read4(); F4.repaint(); });
bindSeg("i4i", v => { S4.inp = v; reset4(); read4(); F4.repaint(); });
anim({ play: "b4p", once: "b4o", reset: "b4r", target: "cv4",
  step: (dt, once) => { add4(once ? 2000 : 12); read4(); return S4.n < 200000; },
  onReset: () => { reset4(); read4(); }, draw: () => F4.repaint() });
read4();

/* ---------- §5 survival과 memoryless / survival and memorylessness ---------- */
const LIFE = {
  exp: { S: t => Math.exp(-0.2 * t), f: t => 0.2 * Math.exp(-0.2 * t) },
  wear: { S: t => Math.exp(-0.6 * t) * (1 + 0.6 * t + 0.18 * t * t), f: t => 0.6 * 0.18 * t * t * Math.exp(-0.6 * t) }   // Erlang(3, 0.6): 평균 5년 / mean 5 years
};
const S5 = { d: "exp", s: 5 };
const F5 = fig("cv5", w => H(w, 0.62, 400, 480), (ctx, w, h, c) => {
  const L = LIFE[S5.d], s = S5.s, hTop = Math.round(h * 0.66), T = 20;
  const P = new Plot(ctx, c, { l: 58, t: 26, w: w - 74, h: hTop - 26 - 34 }, [0, T], [0, 1.06]);
  P.axes({ xt: [0, 5, 10, 15, 20], yt: [0, 0.25, 0.5, 0.75, 1], ylabel: tr("버틸 확률", "probability of lasting") });
  alpha(ctx, 0.5, () => { ctx.fillStyle = c.wash; ctx.fillRect(P.X(s), P.b.t, P.X(T) - P.X(s), P.b.h); });
  P.curve(L.S, 0, T, { color: "sig", lw: 2.4 });
  P.curve(u => L.S(u) / L.S(s), s, T, { color: "ok", lw: 3.2 });
  P.curve(u => L.S(u - s), s, T, { color: "sig", lw: 1.8, dash: [6, 5] });
  P.vline(s, { color: "ink", dash: [4, 3], lw: 1.3 }); txt(ctx, "s", P.X(s) - 4, P.b.t + 12, { color: c.ink, size: 12.5, it: true, w: "700", align: "right" });
  const cnd = L.S(s + 1) / L.S(s), nw = L.S(1);
  if (s + 1 <= T) { dot(ctx, P.X(s + 1), P.Y(cnd), 5.5, c.ok); dot(ctx, P.X(s + 1), P.Y(nw), 5, null, c.sig); }
  P.legend([["sig", tr("S(t): 새 부품의 survival", "S(t): survival of a new unit")], ["ok", "P(T > s + u | T > s)"], ["sig", tr("파란 점선: s에서 출발한 새 부품", "blue dashed: a new unit started at s")]], { w: 250 });
  txt(ctx, tr("년", "years"), P.b.l + P.b.w, P.b.t + P.b.h + 28, { color: c.muted, size: 11, align: "right" });
  // 아래: hazard rate
  const Q = new Plot(ctx, c, { l: 58, t: hTop + 18, w: w - 74, h: h - hTop - 18 - 40 }, [0, T], [0, 0.7]);
  Q.axes({ xt: [0, 5, 10, 15, 20], yt: [0, 0.2, 0.4, 0.6], xlabel: tr("t (년)", "t (years)"), ylabel: tr("hazard rate h(t) (1/년)", "hazard rate h(t) (per year)") });
  Q.curve(t => L.f(t) / L.S(t), 0, T, { color: "sig", lw: 2.2, n: 300 });
  dot(ctx, Q.X(s), Q.Y(L.f(s) / L.S(s)), 5, c.ink);
});
function read5() {
  const L = LIFE[S5.d], s = S5.s, cnd = L.S(s + 1) / L.S(s), nw = L.S(1), hz = L.f(s) / L.S(s), h0 = L.f(0.0001) / L.S(0.0001);
  readMix("r5", [{ tex: `P(T > s + 1 \\mid T > s) = \\frac{S(${fxT(s + 1, 1)})}{S(${fxT(s, 1)})} = ${fxT(cnd, 4)}` }, tr("   새 부품: ", "   new unit: "), { tex: `P(T > 1) = ${fxT(nw, 4)}` }, { br: true },
    tr(`hazard rate: 나이 s = ${fx(s, 1)}년에서 ${fx(hz, 4)}/년 (새 부품 ${fx(h0, 4)}/년) → ${Math.abs(hz - h0) < 1e-6 ? "나이와 상관없이 일정: memoryless" : "나이와 함께 오름: aging"}`,
      `hazard rate: ${fx(hz, 4)} per year at age s = ${fx(s, 1)} (new unit ${fx(h0, 4)}) → ${Math.abs(hz - h0) < 1e-6 ? "constant with age: memoryless" : "rising with age: aging"}`)]);
}
bindSeg("i5d", v => { S5.d = v; read5(); F5.repaint(); });
bindRange("i5s", "o5s", v => fx(v, 1), v => { S5.s = v; read5(); F5.repaint(); });
read5();

/* ---------- §6 balance point: fulcrum 위의 PDF 판자 / balance point: the PDF sheet on a fulcrum ---------- */
const D6 = { uni: uniD(2, 6), exp: expD(0.2, 30), tri: triD(), blk: blkD() };
const R6 = { uni: [0, 8], exp: [0, 25], tri: [-0.5, 2.5], blk: [-0.5, 3.5] };
const START6 = { uni: 2.5, exp: 2, tri: 0.6, blk: 1 };
const S6 = { d: "uni", c: 2.5, P: null };
const F6 = fig("cv6", w => H(w, 0.46, 320, 380), (ctx, w, h, c) => {
  const D = D6[S6.d], [x0, x1] = R6[S6.d], mu = D.mean, sd = Math.sqrt(D.var);
  const P = new Plot(ctx, c, { l: 40, t: 24, w: w - 64, h: h - 24 - 44 }, [x0, x1], [0, 1]);
  P.axes({ xt: niceTicks(x0, x1, 8), yt: [], xlabel: "x", grid: false });
  const yAx = P.Y(0), apex = yAx - 50, sc = Math.min(120, P.b.h - 90) / D.fmax;   // density 1 → sc px (가장 높은 곳이 약 120 px) / tallest part about 120 px
  // 평균 ± σ 띠와 평균 표시 (기울지 않음) / mean ± σ band and the mean mark (not tilted)
  alpha(ctx, 0.2, () => { ctx.fillStyle = c.vio; ctx.fillRect(P.X(Math.max(x0, mu - sd)), yAx - 7, P.X(Math.min(x1, mu + sd)) - P.X(Math.max(x0, mu - sd)), 7); });
  ctx.save(); ctx.fillStyle = c.vio; ctx.beginPath(); ctx.moveTo(P.X(mu), yAx + 18); ctx.lineTo(P.X(mu) + 6, yAx + 28); ctx.lineTo(P.X(mu) - 6, yAx + 28); ctx.closePath(); ctx.fill(); ctx.restore();
  txt(ctx, "E[X]", P.X(mu), yAx + 40, { color: c.vio, size: 11.5, w: "700", align: "center", halo: c.bg });
  // 판자: PDF 모양, fulcrum 둘레로 조금 돌린다 / the sheet: the PDF shape, turned a little about the fulcrum
  const th = clamp(0.5 * (mu - S6.c) / (x1 - x0), -0.055, 0.055), px = P.X(S6.c);
  const a = clamp(Math.min(D.lo, S6.c), x0, x1), b = clamp(Math.max(D.hi, S6.c), x0, x1);
  ctx.save(); ctx.translate(px, apex); ctx.rotate(th);
  const pts = []; for (let i = 0; i <= 400; i++) { const x = a + (b - a) * i / 400; pts.push([P.X(x) - px, -D.pdf(x) * sc]); }
  pts.push([P.X(b) - px, 0], [P.X(a) - px, 0]);
  poly2(ctx, pts, c.sigwash, c.sig, 2);
  line(ctx, [[P.X(a) - px, 0], [P.X(b) - px, 0]], c.ink, 2.6);
  ctx.restore();
  // fulcrum
  ctx.save(); ctx.fillStyle = c.ink; ctx.beginPath(); ctx.moveTo(px, apex + 1); ctx.lineTo(px + 13, yAx); ctx.lineTo(px - 13, yAx); ctx.closePath(); ctx.fill(); ctx.restore();
  txt(ctx, "c", px + 16, yAx - 6, { color: c.ink, size: 12.5, w: "700", it: true, halo: c.bg });
  const st = Math.abs(mu - S6.c) < 0.005 * (x1 - x0) ? tr("수평 (균형)", "level (balanced)") : mu > S6.c ? tr("오른쪽으로 기울어짐", "tips to the right") : tr("왼쪽으로 기울어짐", "tips to the left");
  txt(ctx, st, P.b.l + P.b.w, P.b.t + 6, { color: c.ink, size: 12.5, w: "700", align: "right" });
  S6.P = P;
});
function read6() {
  const D = D6[S6.d], mu = D.mean, v = D.var, m2 = v + mu * mu, tq = mu - S6.c;
  readMix("r6", [{ tex: `E[X] = ${fxT(mu, 4)},\\ \\ E[X^2] = ${fxT(m2, 4)},\\ \\ \\mathrm{Var}(X) = ${fxT(v, 4)},\\ \\ \\sigma = ${fxT(Math.sqrt(v), 4)}` }, { br: true },
    tr(`fulcrum c = ${fx(S6.c, 2)}: torque `, `fulcrum c = ${fx(S6.c, 2)}: torque `), { tex: `\\int (x - c) f_X(x)\\,dx = \\mu - c = ${fxT(tq, 3)}` }]);
}
function sync6() { const [x0, x1] = R6[S6.d], e = $("i6c"); e.min = x0; e.max = x1; e.value = S6.c; $("o6c").textContent = fx(S6.c, 2); }
function upd6() { sync6(); read6(); F6.repaint(); }
bindSeg("i6d", v => { S6.d = v; S6.c = START6[v]; upd6(); });
bindRange("i6c", "o6c", v => fx(v, 2), v => { S6.c = v; upd6(); });
dragOn(F6, () => (S6.P ? "c" : null), (hd, px) => { const [x0, x1] = R6[S6.d]; S6.c = Math.round(clamp(S6.P.ix(px), x0, x1) * 100) / 100; upd6(); });
upd6();

/* ---------- §7 유도 띠: inverse transform / derivation strip ---------- */
fig("d7a", HS, (ctx, w, h, c) => {
  const x = w / 2, y0 = h - 26, y1 = 44, R = rng(17);
  line(ctx, [[x, y0], [x, y1]], c.ink, 1.6);
  [[0, y0], [1, y1]].forEach(([v, y]) => { line(ctx, [[x - 5, y], [x + 5, y]], c.ink, 1.4); txt(ctx, String(v), x - 10, y + 4, { color: c.muted, size: 11, align: "right", mono: true }); });
  for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15; dot(ctx, x + 10 + R.u() * 26, y0 + (y1 - y0) * u, 4, c.miss); }
  txt(ctx, "U", x + 50, (y0 + y1) / 2 + 4, { color: c.miss, size: 13, w: "700", it: true });
});
fig("d7b", HS, (ctx, w, h, c) => {
  const D = expD(1, 4), P = new Plot(ctx, c, { l: 40, t: 40, w: w - 52, h: h - 72 }, [0, 4], [0, 1.06]);
  P.axes({ xt: blank([0, 1, 2, 3, 4]), yt: [0, 1], xlabel: "" });
  P.curve(D.cdf, 0, 4, { color: "sig", lw: 2.2 });
  const x = 1.2, F = D.cdf(x);
  P.seg(x, 0, x, F, { color: "muted", lw: 1.2, dash: [4, 3] }); P.seg(0, F, x, F, { color: "muted", lw: 1.2, dash: [4, 3] });
  line(ctx, [[P.X(0), P.Y(0)], [P.X(0), P.Y(F)]], c.ok, 5); line(ctx, [[P.X(0), P.Y(0)], [P.X(x), P.Y(0)]], c.miss, 5);
  txt(ctx, "U ≤ F(x)", P.X(0) + 8, P.Y(F * 0.5), { color: c.ok, size: 12, w: "700", halo: c.bg });
  txt(ctx, "x", P.X(x), P.b.t + P.b.h + 15, { color: c.miss, size: 12.5, it: true, w: "700", align: "center" });
  txt(ctx, "F(x)", P.X(x) + 6, P.Y(F) - 6, { color: c.sig, size: 12 });
});
fig("d7c", HS, (ctx, w, h, c) => {
  const D = expD(1, 4), P = new Plot(ctx, c, { l: 40, t: 40, w: w - 52, h: h - 72 }, [0, 4], [0, 1.06]);
  P.axes({ xt: blank([0, 1, 2, 3, 4]), yt: [0, 1], xlabel: "" });
  const n = 16, xs = range(1, n).map(i => D.inv((i - 0.5) / n)).filter(v => v <= 4);
  P.steps(xs, xs.map((_, i) => (i + 1) / n), { color: "miss", lw: 1.8 });
  P.curve(D.cdf, 0, 4, { color: "sig", lw: 2.2 });
  txt(ctx, tr("만든 sample의 누적 비율", "cumulative fraction of the sample"), P.b.l + P.b.w, P.b.t + P.b.h - 8, { color: c.miss, size: 10.5, align: "right" });
});

/* ---------- §7 inverse transform (움직임: 점이 CDF를 거쳐 떨어진다) / inverse transform (animated: points pass through the CDF) ---------- */
const D7 = { exp: expD(1, 5), tri: triD(), sin: sinD() };
const R7 = { exp: [0, 5], tri: [0, 2], sin: [-1, 1] };
const S7 = { d: "exp", R: rng(77) };
const NB7 = 40;
function reset7() { Object.assign(S7, { fly: [], bins: new Array(NB7).fill(0), n: 0, sum: 0, last: null, play: 0, acc: 0 }); S7.R.reseed(77); }
reset7();
function land7(x) { const [x0, x1] = R7[S7.d], b = Math.floor((x - x0) / (x1 - x0) * NB7); S7.n++; S7.sum += x; if (b >= 0 && b < NB7) S7.bins[b]++; }
function spawn7() { const u = S7.R.u(), x = D7[S7.d].inv(u); S7.fly.push({ u, x, p: 0 }); S7.last = [u, x]; }
const F7 = fig("cv7", w => H(w, 0.78, 460, 580), (ctx, w, h, c) => {
  const D = D7[S7.d], [x0, x1] = R7[S7.d], hTop = Math.round(h * 0.5), pad = (x1 - x0) * 0.03;
  const P = new Plot(ctx, c, { l: 64, t: 26, w: w - 80, h: hTop - 26 - 26 }, [x0 - pad, x1 + pad], [0, 1.04]);
  P.axes({ xt: blank(niceTicks(x0, x1, 8)), yt: [0, 0.25, 0.5, 0.75, 1], ylabel: tr("U = F(x)", "U = F(x)") });
  P.curve(D.cdf, x0 - pad, x1 + pad, { color: "sig", lw: 2.4, n: 500 });
  const dens = S7.bins.map(v => (S7.n ? v / (S7.n * (x1 - x0) / NB7) : 0)), base7 = S7.d === "sin" ? 2.2 : D.fmax * 1.15;
  const ymax = Math.max(base7, Math.min(Math.max(...dens), base7 * 1.6)) * 1.12;   // sample이 적을 때 눈금이 튀지 않게 / keep the scale steady while samples are few
  const Q = new Plot(ctx, c, { l: 64, t: hTop + 14, w: w - 80, h: h - hTop - 14 - 42 }, [x0 - pad, x1 + pad], [0, ymax]);
  Q.axes({ xt: niceTicks(x0, x1, 8), yt: niceTicks(0, ymax, 4), xlabel: "x = F⁻¹(U)", ylabel: "density" });
  Q.hist(Stat.edges(x0, x1, NB7), dens, { color: "miss", alpha: 0.6 });
  Q.curve(x => Math.min(D.pdf(x), ymax * 1.4), x0 + 1e-6, x1 - 1e-6, { color: "sig", lw: 2.4, n: 500 });
  Q.legend([["sig", "PDF f_X(x)"], ["miss", tr(`만든 sample (${nfmt(S7.n)}개)`, `generated (${nfmt(S7.n)})`)]], { w: 190 });
  // 날아가는 점 / flying points
  const yLand = Q.b.t + Q.b.h - 4;
  S7.fly.forEach(d => {
    const xs = P.X(clamp(d.x, x0 - pad, x1 + pad)), yu = P.Y(d.u); let X, Y;
    if (d.p < 0.42) { X = P.b.l + (xs - P.b.l) * (d.p / 0.42); Y = yu; } else { X = xs; Y = yu + (yLand - yu) * Math.min(1, (d.p - 0.42) / 0.58); }
    if (d.p >= 0.42) line(ctx, [[xs, yu], [X, Y]], c.miss, 1, [2, 3]);
    alpha(ctx, 0.95, () => dot(ctx, X, Y, 4, c.miss));
  });
  if (S7.last) { const [u, x] = S7.last; if (x >= x0 && x <= x1) { line(ctx, [[P.b.l, P.Y(u)], [P.X(x), P.Y(u)]], c.ok, 1.2, [3, 3]); dot(ctx, P.b.l, P.Y(u), 4, c.ok); } }
});
function read7() {
  const D = D7[S7.d];
  const parts = [];
  if (S7.last) parts.push(tr("마지막 점: ", "last point: "), { tex: `U = ${fxT(S7.last[0], 3)} \\;\\to\\; x = F^{-1}(U) = ${fxT(S7.last[1], 3)}` }, { br: true });
  parts.push(S7.n ? tr(`만든 sample ${nfmt(S7.n)}개: 평균 ${fx(S7.sum / S7.n, 3)} (이론 ${fx(D.mean, 3)})`, `${nfmt(S7.n)} generated: mean ${fx(S7.sum / S7.n, 3)} (theory ${fx(D.mean, 3)})`)
    : tr(`'▶ 재생'을 누르세요. 이론 평균 ${fx(D.mean, 3)}`, `Press '▶ Play'. Theoretical mean ${fx(D.mean, 3)}`));
  readMix("r7", parts);
}
bindSeg("i7d", v => { S7.d = v; reset7(); read7(); F7.repaint(); });
anim({ play: "b7p", once: "b7o", reset: "b7r", target: "cv7",
  step: (dt, once) => {
    if (once) { for (let i = 0; i < 1000; i++) { const u = S7.R.u(); land7(D7[S7.d].inv(u)); } read7(); return true; }
    S7.play += dt; S7.acc += dt;
    while (S7.acc > 0.11) { S7.acc -= 0.11; spawn7(); }
    S7.fly.forEach(d => { d.p += dt / 1.1; });
    S7.fly = S7.fly.filter(d => { if (d.p >= 1) { land7(d.x); return false; } return true; });
    if (S7.play > 4) { const k = Math.min(80, Math.floor((S7.play - 4) * 8)); for (let i = 0; i < k; i++) land7(D7[S7.d].inv(S7.R.u())); }
    read7(); return S7.n < 200000;
  },
  onReset: () => { reset7(); read7(); }, draw: () => F7.repaint() });
read7();

/* ---------- §8 직렬·병렬 system의 수명 (움직임) / lifetimes of series and parallel systems (animated) ---------- */
const S8 = { mode: "ser", n: 3, mu: 5, R: rng(78) };
const NB8 = 50;
const Hn = n => range(1, n).reduce((s, j) => s + 1 / j, 0);
const xmax8 = () => (S8.mode === "ser" ? 6 * S8.mu / S8.n : S8.mu * (Hn(S8.n) + 3.5));
const sysT = T => (S8.mode === "ser" ? Math.min(...T) : Math.max(...T));
function pdf8(t) {
  const l = 1 / S8.mu, n = S8.n;
  if (t < 0) return 0;
  return S8.mode === "ser" ? n * l * Math.exp(-n * l * t) : n * Math.pow(1 - Math.exp(-l * t), n - 1) * l * Math.exp(-l * t);
}
function newSys8() { S8.cur = range(1, S8.n).map(() => S8.R.expo(1 / S8.mu)); S8.tc = 0; S8.hold = 0; }
function reset8() { Object.assign(S8, { bins: new Array(NB8).fill(0), cnt: 0, sum: 0, play: 0 }); S8.R.reseed(78); newSys8(); }
function rec8(t) { S8.cnt++; S8.sum += t; const b = Math.floor(t / xmax8() * NB8); if (b < NB8) S8.bins[b]++; }
function bulk8(m) { for (let i = 0; i < m; i++) rec8(sysT(range(1, S8.n).map(() => S8.R.expo(1 / S8.mu)))); }
reset8();
const F8 = fig("cv8", w => H(w, 0.7, 440, 540), (ctx, w, h, c) => {
  const xr = xmax8(), n = S8.n, rowH = 20, top = 30, gH = n * rowH;
  const G = new Plot(ctx, c, { l: 64, t: top, w: w - 80, h: gH }, [0, xr], [0, n]);
  txt(ctx, tr("이번 system: 부품의 수명 막대 (회색 = system이 멈춘 뒤)", "this system: unit lifetime bars (grey = after the system stopped)"), 12, 16, { color: c.ink, size: 12, w: "600" });
  const ts = sysT(S8.cur);
  S8.cur.forEach((T, i) => {
    const y = top + i * rowH + rowH / 2, e1 = Math.min(S8.tc, T, ts, xr), e2 = Math.min(S8.tc, T, xr);
    txt(ctx, tr(`부품 ${i + 1}`, `unit ${i + 1}`), 10, y + 4, { color: c.muted, size: 11 });
    line(ctx, [[G.X(0), y], [G.X(xr), y]], c.line, 1);
    if (e1 > 0) alpha(ctx, 0.75, () => { ctx.fillStyle = c.miss; ctx.fillRect(G.X(0), y - 6, G.X(e1) - G.X(0), 12); });
    if (e2 > e1) alpha(ctx, 0.35, () => { ctx.fillStyle = c.muted; ctx.fillRect(G.X(e1), y - 6, G.X(e2) - G.X(e1), 12); });
    if (S8.tc >= T && T <= xr) { const x = G.X(T), cx = T <= ts ? c.fa : c.muted; line(ctx, [[x - 5, y - 5], [x + 5, y + 5]], cx, 2.4); line(ctx, [[x - 5, y + 5], [x + 5, y - 5]], cx, 2.4); }
  });
  if (S8.tc >= ts && ts <= xr) { const x = G.X(ts); line(ctx, [[x, top - 4], [x, top + gH + 4]], c.fa, 2); txt(ctx, tr(`system 멈춤 ${fx(ts, 2)}년`, `system stops at ${fx(ts, 2)} y`), Math.min(x + 6, w - 130), top + gH + 16, { color: c.fa, size: 11.5, w: "700", halo: c.bg }); }
  if (S8.tc > 0 && S8.tc <= xr) line(ctx, [[G.X(S8.tc), top - 4], [G.X(S8.tc), top + gH + 4]], c.muted, 1, [3, 3]);
  // 아래: system 수명 histogram / below: histogram of system lifetimes
  const bw = xr / NB8, dens = S8.bins.map(v => (S8.cnt ? v / (S8.cnt * bw) : 0));
  let pk = 0; for (let i = 0; i <= 200; i++) pk = Math.max(pk, pdf8(xr * i / 200));
  const ymax = Math.max(pk, Math.min(Math.max(...dens), pk * 1.6)) * 1.18, t2 = top + gH + 40;   // sample이 적을 때 눈금이 튀지 않게 / steady scale while samples are few
  const P = new Plot(ctx, c, { l: 64, t: t2, w: w - 80, h: h - t2 - 42 }, [0, xr], [0, ymax]);
  P.axes({ xt: niceTicks(0, xr, 7), yt: niceTicks(0, ymax, 3), xlabel: tr("system 수명 (년)", "system lifetime (years)"), ylabel: "density" });
  P.hist(Stat.edges(0, xr, NB8), dens, { color: "miss", alpha: 0.6 });
  P.curve(pdf8, 0, xr, { color: "sig", lw: 2.4, n: 300 });
  const mean = S8.mode === "ser" ? S8.mu / n : S8.mu * Hn(n);
  P.vline(mean, { color: "vio", dash: [2, 3], lw: 1.8 }); P.label(mean, ymax * 0.9, tr(" 평균", " mean"), { color: "vio", size: 11.5, w: "600" });
  P.legend([["sig", tr("이론 PDF (CDF를 미분해 얻음)", "theory PDF (differentiated CDF)")], ["miss", tr(`simulation (${nfmt(S8.cnt)}개)`, `simulation (${nfmt(S8.cnt)})`)]], { w: 205 });
});
function read8() {
  const n = S8.n, mu = S8.mu, sim = S8.cnt ? tr(` · simulation ${nfmt(S8.cnt)}개 평균 ${fx(S8.sum / S8.cnt, 3)}년`, ` · simulation (${nfmt(S8.cnt)}) mean ${fx(S8.sum / S8.cnt, 3)} years`) : "";
  if (S8.mode === "ser") readMix("r8", [tr(`직렬 n = ${n}: 평균 수명 μ/n = ${fx(mu / n, 4)}년`, `series, n = ${n}: mean life μ/n = ${fx(mu / n, 4)} years`), sim, { br: true }, tr("1년 버틸 확률 ", "lasting a year: "), { tex: `e^{-n/\\mu} = e^{-${fxT(n / mu, 2)}} = ${fxT(Math.exp(-n / mu), 4)}` }]);
  else readMix("r8", [tr(`병렬 n = ${n}: 평균 수명 μ(1 + 1/2 + ⋯ + 1/n) = ${fx(mu * Hn(n), 4)}년`, `parallel, n = ${n}: mean life μ(1 + 1/2 + ⋯ + 1/n) = ${fx(mu * Hn(n), 4)} years`), sim, { br: true }, tr("5년 버틸 확률 ", "lasting 5 years: "), { tex: `1 - (1 - e^{-1})^{${n}} = ${fxT(1 - Math.pow(1 - Math.exp(-1), n), 4)}` }]);
}
bindSeg("i8m", v => { S8.mode = v; reset8(); read8(); F8.repaint(); });
bindRange("i8n", "o8n", v => String(v), v => { S8.n = v; reset8(); read8(); F8.repaint(); });
anim({ play: "b8p", once: "b8o", reset: "b8r", target: "cv8",
  step: (dt, once) => {
    if (once) { bulk8(500); read8(); return true; }
    S8.play += dt; const ts = sysT(S8.cur), tEnd = Math.min(Math.max(...S8.cur), xmax8());
    if (S8.tc < tEnd) S8.tc = Math.min(tEnd, S8.tc + dt * xmax8() / 4);
    else { S8.hold += dt; if (S8.hold > 0.7) { rec8(ts); newSys8(); } }
    if (S8.play > 4) bulk8(Math.min(200, Math.floor((S8.play - 4) * 12)));
    read8(); return S8.cnt < 100000;
  },
  onReset: () => { reset8(); read8(); }, draw: () => F8.repaint() });
read8();
