/* 15장 random process 입문: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 15, introduction to random processes: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation·측정 = 주황 (c.miss), 구하는 넓이 = 초록 (c.ok), 고른 시각·음수·LSB = 빨강 (c.fa), 평균·시간 평균·고른 값 = 보라 (c.vio)
   이 파일 안의 도움 함수 (공용 library가 아님) / helpers defined in this file (not shared): withA, H2, sup, sci, sig4, fft, pgram, makeEns, telAt, grid4 */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const SIDE = w => w >= 624;                                      // panels(w, h, 2, 24, 300)이 나란히 놓는 폭 / width at which two panels sit side by side
const H2 = w => (SIDE(w) ? H(w, 0.42, 280, 360) : H(w, 1.15, 520, 680));
const withA = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const SUPC = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
const sup = s => String(s).split("").map(ch => SUPC[ch] || ch).join("");
// 과학 표기 1.6016×10⁻¹⁷ / scientific notation like 1.6016×10⁻¹⁷
function sci(v, d = 3) {
  if (!(v > 0)) return "0";
  let e = Math.floor(Math.log10(v)), m = +(v / 10 ** e).toFixed(d - 1);
  if (m >= 10) { m = +(m / 10).toFixed(d - 1); e++; }
  return `${m.toFixed(d - 1)}×10${sup(e)}`;
}
const sig4 = v => String(+v.toPrecision(4));
const eqs = v => (Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-9 ? "=" : "≈");  // 넷째 자리에서 정확하면 '=' / '=' when exact at 4 decimals                    // 유효숫자 4자리 / four significant digits
// 2×2 그림 칸 (좁으면 세로로 4개) / a 2×2 grid of panels (4 stacked when narrow)
function grid4(w, h) {
  if (SIDE(w)) { const cw = (w - 24) / 2, ch = (h - 14) / 2; return [[0, 0], [cw + 24, 0], [0, ch + 14], [cw + 24, ch + 14]].map(([x, y]) => ({ x, y, w: cw, h: ch })); }
  return [0, 1, 2, 3].map(i => ({ x: 0, y: i * h / 4, w, h: h / 4 }));
}
// 제자리 radix-2 FFT (길이 2^k) / in-place radix-2 FFT (length 2^k)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
// periodogram: 양쪽 PSD 추정 |X_k|²·dt/N (k = 0 … N/2) / two-sided PSD estimate |X_k|²·dt/N (k = 0 … N/2)
function pgram(x, dt) {
  const n = x.length, re = Float64Array.from(x), im = new Float64Array(n); fft(re, im);
  const out = new Float64Array(n / 2 + 1); for (let k = 0; k <= n / 2; k++) out[k] = (re[k] * re[k] + im[k] * im[k]) * dt / n;
  return out;
}
const F0 = 1, LAM = 2, TMAX = 4;                                 // f₀ = 1 kHz (시간 단위 ms), λ = 2번/ms / f₀ = 1 kHz (time in ms), λ = 2 per ms
// ensemble 하나: random phase와 telegraph (처음 부호 + 부호가 바뀌는 시각) / one ensemble: random phases and telegraphs (initial sign + switching times)
function makeEns(R, M, T, lam) {
  const th = new Float64Array(M), sg = new Int8Array(M), fl = [];
  for (let i = 0; i < M; i++) {
    th[i] = 2 * Math.PI * R.u(); sg[i] = R.u() < 0.5 ? 1 : -1;
    const f = []; let t = R.expo(lam); while (t < T) { f.push(t); t += R.expo(lam); } fl.push(f);
  }
  return { th, sg, fl };
}
const telAt = (s0, f, t) => { let k = 0; while (k < f.length && f[k] <= t) k++; return k % 2 ? -s0 : s0; };
const phAt = (th, t) => Math.cos(2 * Math.PI * F0 * t + th);

/* ---------- §1 ensemble: 파형 6개와 시각 t₁의 histogram (움직임) / six waveforms and the histogram at t₁ (animated) ---------- */
const M1 = 2000;
const S1 = { kind: "phase", t1: 1.3, seed: 151, E: null, P: null };
const ens1 = () => { S1.E = makeEns(rng(S1.seed), M1, TMAX + 0.01, LAM); };
const x1 = (i, t) => (S1.kind === "phase" ? phAt(S1.E.th[i], t) : telAt(S1.E.sg[i], S1.E.fl[i], t));
const F1 = fig("cv1", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), b0 = P[0], amp = 0.36;
  const A = new Plot(ctx, c, { l: b0.x + 36, t: b0.y + 28, w: b0.w - 48, h: b0.h - 68 }, [0, TMAX], [0, 6]);
  A.axes({ xt: [0, 1, 2, 3, 4], yt: [], xlabel: tr("시간 t (ms)", "time t (ms)"), title: tr("sample function 6개", "6 sample functions") });
  S1.P = A;
  A.clip(() => {
    for (let i = 0; i < 6; i++) {
      const yc = 5.5 - i, pts = [];
      line(ctx, [[A.X(0), A.Y(yc)], [A.X(TMAX), A.Y(yc)]], c.line, 1);
      if (S1.kind === "phase") { for (let k = 0; k <= 320; k++) { const t = TMAX * k / 320; pts.push([A.X(t), A.Y(yc + amp * x1(i, t))]); } }
      else { let s = S1.E.sg[i]; pts.push([A.X(0), A.Y(yc + amp * s)]); S1.E.fl[i].forEach(tf => { pts.push([A.X(tf), A.Y(yc + amp * s)]); s = -s; pts.push([A.X(tf), A.Y(yc + amp * s)]); }); pts.push([A.X(TMAX), A.Y(yc + amp * s)]); }
      line(ctx, pts, c.miss, 1.6);
    }
  });
  for (let i = 0; i < 6; i++) txt(ctx, "ω" + "₁₂₃₄₅₆"[i], b0.x + 4, A.Y(5.5 - i) + 4, { color: c.muted, size: 12 });
  line(ctx, [[A.X(S1.t1), A.b.t], [A.X(S1.t1), A.b.t + A.b.h]], c.fa, 2.2);
  for (let i = 0; i < 6; i++) dot(ctx, A.X(S1.t1), A.Y(5.5 - i + amp * x1(i, S1.t1)), 5, c.miss, c.bg);
  txt(ctx, "t₁", A.X(S1.t1) + 5, A.b.t + 13, { color: c.fa, size: 12, w: "700" });
  // 오른쪽: ensemble 2000개의 X(t₁) / right: X(t₁) over 2000 members
  const b1 = P[1], vals = new Float64Array(M1); for (let i = 0; i < M1; i++) vals[i] = x1(i, S1.t1);
  if (S1.kind === "phase") {
    const B = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 28, w: b1.w - 58, h: b1.h - 68 }, [-1.15, 1.15], [0, 2.4]);
    B.axes({ xt: [-1, -0.5, 0, 0.5, 1], yt: [0, 0.5, 1, 1.5, 2], xlabel: tr("X(t₁) 값 (V)", "value of X(t₁) (V)"), ylabel: "density" });
    const edges = Stat.edges(-1, 1, 40); B.hist(edges, Stat.hist(Array.from(vals), edges).map(v => v / (M1 * 0.05)), { color: "miss", alpha: 0.6 });
    B.curve(x => 1 / (Math.PI * Math.sqrt(1 - x * x)), -0.999, 0.999, { color: "sig", n: 400 });
    B.legend([["sig", tr("이론 (arcsine)", "theory (arcsine)")], ["miss", tr(`ensemble ${M1}개`, `ensemble of ${M1}`)]], { w: 150 });
  } else {
    const B = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 28, w: b1.w - 58, h: b1.h - 68 }, [-1.8, 1.8], [0, 0.8]);
    B.axes({ xt: [-1, 0, 1], yt: [0, 0.25, 0.5, 0.75], xlabel: tr("X(t₁) 값", "value of X(t₁)"), ylabel: tr("비율", "fraction") });
    const up = vals.reduce((a, v) => a + (v > 0 ? 1 : 0), 0) / M1;
    B.bars([-1, 1], [1 - up, up], { color: "miss", w: 0.45, alpha: 0.7 });
    [-1, 1].forEach(x => dot(ctx, B.X(x), B.Y(0.5), 5.5, c.sig));
    B.legend([["sig", tr("이론 1/2", "theory 1/2")], ["miss", tr(`ensemble ${M1}개`, `ensemble of ${M1}`)]], { w: 150 });
  }
});
function read1() {
  let s = 0, s2 = 0; for (let i = 0; i < M1; i++) { const v = x1(i, S1.t1); s += v; s2 += v * v; }
  const m = s / M1, va = s2 / M1 - m * m, th = S1.kind === "phase" ? "0, 0.5" : "0, 1";
  $("r1").textContent = tr(`t₁ = ${S1.t1.toFixed(2)} ms: ensemble ${M1}개의 X(t₁) 평균 ${fx(m, 3)}, variance ${fx(va, 3)} (이론 ${th})`,
    `t₁ = ${S1.t1.toFixed(2)} ms: over ${M1} ensemble members, X(t₁) has mean ${fx(m, 3)} and variance ${fx(va, 3)} (theory ${th})`);
}
const setT1 = v => { S1.t1 = clamp(Math.round(v * 100) / 100, 0, TMAX); $("i1t").value = S1.t1; $("o1t").textContent = S1.t1.toFixed(2); read1(); F1.repaint(); };
bindSeg("i1p", v => { S1.kind = v; read1(); F1.repaint(); });
bindRange("i1t", "o1t", v => v.toFixed(2), v => { S1.t1 = v; read1(); F1.repaint(); });
$("b1n").addEventListener("click", () => { S1.seed++; ens1(); read1(); F1.repaint(); });
dragOn(F1, (x, y) => (S1.P && x >= S1.P.b.l - 6 && x <= S1.P.b.l + S1.P.b.w + 6 && y >= S1.P.b.t && y <= S1.P.b.t + S1.P.b.h ? 1 : null), (k, x) => setT1(S1.P.ix(x)));
anim({ play: "b1p", target: "cv1", step: dt => { let t = S1.t1 + dt * 0.5; if (t > TMAX) t -= TMAX; S1.t1 = t; $("i1t").value = t; $("o1t").textContent = t.toFixed(2); read1(); return true; }, draw: () => F1.repaint() });
ens1(); read1(); F1.repaint();

/* ---------- §2 autocorrelation: ensemble 평균과 시간 평균 (움직임) / ensemble vs time averages (animated) ---------- */
const T02 = 0.5, M2 = 2000, NT = 41, DTAU = 0.05;               // t₀ = 0.5 ms, τ 격자 0 … 2 ms / τ grid 0 … 2 ms
const S2 = { kind: "tele", tau: 0.25, M: 20, E: null, prod: null, jit: null, long: null, ta: null };
const x2 = (i, t) => (S2.kind === "phase" ? phAt(S2.E.th[i], t) : telAt(S2.E.sg[i], S2.E.fl[i], t));
const R2 = tau => (S2.kind === "phase" ? 0.5 * Math.cos(2 * Math.PI * F0 * tau) : Math.exp(-2 * LAM * Math.abs(tau)));
function prep2() {
  const R = rng(152); S2.E = makeEns(R, M2, T02 + 2.1, LAM);
  S2.prod = Array.from({ length: NT }, () => new Float64Array(M2));
  for (let i = 0; i < M2; i++) { const a = x2(i, T02); for (let k = 0; k < NT; k++) S2.prod[k][i] = a * x2(i, T02 + k * DTAU); }
  S2.jit = Float64Array.from({ length: 2 * M2 }, () => (R.u() - 0.5) * 0.24);
  // 파형 하나를 1 s (0.01 ms 간격) / one waveform for 1 s (steps of 0.01 ms)
  const N = 100000, dt = 0.01, xs = new Float64Array(N + 205);
  if (S2.kind === "phase") { const th = 2 * Math.PI * R.u(); for (let n = 0; n < xs.length; n++) xs[n] = phAt(th, n * dt); }
  else { let s = R.u() < 0.5 ? 1 : -1, tn = R.expo(LAM); for (let n = 0; n < xs.length; n++) { const t = n * dt; while (tn <= t) { s = -s; tn += R.expo(LAM); } xs[n] = s; } }
  S2.long = xs; S2.ta = new Float64Array(NT);
  for (let k = 0; k < NT; k++) S2.ta[k] = timeAvg2(k * DTAU);
}
function timeAvg2(tau) { const xs = S2.long, N = 100000, lag = Math.round(tau / 0.01); let s = 0; for (let n = 0; n < N; n++) s += xs[n] * xs[n + lag]; return s / N; }
function ensAvg2(tau) { let s = 0; for (let i = 0; i < S2.M; i++) s += x2(i, T02) * x2(i, T02 + tau); return s / S2.M; }
const F2 = fig("cv2", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), b0 = P[0], tele = S2.kind === "tele";
  const A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 28, w: b0.w - 58, h: b0.h - 68 }, [-1.5, 1.5], [-1.5, 1.5]);
  A.axes({ xt: [-1, 0, 1], yt: [-1, 0, 1], xlabel: "X(t₀)", ylabel: "X(t₀ + τ)", title: `τ = ${S2.tau.toFixed(2)} ms` });
  line(ctx, [[A.X(-1.5), A.Y(-1.5)], [A.X(1.5), A.Y(1.5)]], c.muted, 1, [4, 4]);
  A.clip(() => withA(ctx, 0.55, () => { for (let i = 0; i < S2.M; i++) { const a = x2(i, T02), b = x2(i, T02 + S2.tau); dot(ctx, A.X(a + (tele ? S2.jit[2 * i] : 0)), A.Y(b + (tele ? S2.jit[2 * i + 1] : 0)), 2.4, c.miss); } }));
  const b1 = P[1], B = new Plot(ctx, c, { l: b1.x + 48, t: b1.y + 28, w: b1.w - 60, h: b1.h - 68 }, [0, 2], [-0.65, 1.1]);
  B.axes({ xt: [0, 0.5, 1, 1.5, 2], yt: [-0.5, 0, 0.5, 1], xlabel: "τ (ms)", ylabel: "R_X(τ)" });
  B.hline(0, { color: "muted", dash: [], lw: 1 });
  B.curve(R2, 0, 2, { color: "sig", n: 300 });
  B.clip(() => line(ctx, Array.from(S2.ta, (v, k) => [B.X(k * DTAU), B.Y(v)]), c.vio, 2));
  for (let k = 0; k < NT; k++) { let s = 0; for (let i = 0; i < S2.M; i++) s += S2.prod[k][i]; dot(ctx, B.X(k * DTAU), B.Y(s / S2.M), 3.4, c.miss); }
  B.vline(S2.tau, { color: "ink", dash: [3, 4], lw: 1.2 });
  B.legend([["sig", tr("이론", "theory")], ["miss", tr(`ensemble ${S2.M}개`, `ensemble of ${S2.M}`)], ["vio", tr("시간 평균 (1 s)", "time average (1 s)")]], { w: 160 });
});
function read2() {
  $("r2").textContent = tr(`τ = ${S2.tau.toFixed(2)} ms: 이론 R ${eqs(R2(S2.tau))} ${fx(R2(S2.tau), 4)} · ensemble ${S2.M}개 평균 ${fx(ensAvg2(S2.tau), 4)} · 파형 하나 (1 s)의 시간 평균 ${fx(timeAvg2(S2.tau), 4)}`,
    `τ = ${S2.tau.toFixed(2)} ms: theory R ${eqs(R2(S2.tau))} ${fx(R2(S2.tau), 4)} · ensemble average over ${S2.M}: ${fx(ensAvg2(S2.tau), 4)} · time average of one waveform (1 s): ${fx(timeAvg2(S2.tau), 4)}`);
}
bindSeg("i2p", v => { S2.kind = v; prep2(); read2(); F2.repaint(); });
bindRange("i2u", "o2u", v => v.toFixed(2), v => { S2.tau = v; read2(); F2.repaint(); });
anim({ play: "b2p", reset: "b2r", target: "cv2", step: () => { S2.M = Math.min(M2, S2.M + 8); read2(); return S2.M < M2; },
  onReset: () => { S2.M = 20; read2(); }, draw: () => F2.repaint() });
prep2(); read2(); F2.repaint();

/* ---------- §3 유도 띠: random-phase sinusoid의 R / derivation strip: R of the random-phase sinusoid ---------- */
fig("d3a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 80 }, [0, 2], [-1.25, 1.25]), th = 0.6, t1 = 0.3, t2 = 0.7;
  line(ctx, [[P.X(0), P.Y(0)], [P.X(2), P.Y(0)]], c.muted, 1.1);
  P.curve(t => Math.cos(2 * Math.PI * t + th), 0, 2, { color: "miss", lw: 2 });
  [[t1, "t"], [t2, "t + τ"]].forEach(([t, s]) => { line(ctx, [[P.X(t), P.Y(-1.2)], [P.X(t), P.Y(1.2)]], c.muted, 1, [3, 3]); dot(ctx, P.X(t), P.Y(Math.cos(2 * Math.PI * t + th)), 5, c.miss, c.bg); txt(ctx, s, P.X(t), h - 16, { color: c.ink, size: 11.5, align: "center", it: true }); });
  arrow(ctx, P.X(t1), h - 32, P.X(t2), h - 32, c.vio, 1.6, 7); txt(ctx, "τ", (P.X(t1) + P.X(t2)) / 2, h - 36, { color: c.vio, size: 12, align: "center", w: "700" });
});
fig("d3b", HS, (ctx, w, h, c) => {
  const tau = 0.15, t = 0.3, cst = 0.5 * Math.cos(2 * Math.PI * tau);
  const P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 76 }, [0, 2 * Math.PI], [-0.75, 1.05]);
  line(ctx, [[P.X(0), P.Y(0)], [P.X(2 * Math.PI), P.Y(0)]], c.muted, 1.1);
  P.curve(T => 0.5 * Math.cos(2 * Math.PI * (2 * t + tau) + 2 * T), 0, 2 * Math.PI, { color: "miss", lw: 1.8, dash: [5, 3] });
  P.curve(T => Math.cos(2 * Math.PI * t + T) * Math.cos(2 * Math.PI * (t + tau) + T), 0, 2 * Math.PI, { color: "sig", lw: 2 });
  P.hline(cst, { color: "vio", dash: [], lw: 2.4 });
  txt(ctx, tr("평균", "mean"), P.X(2 * Math.PI) - 2, P.Y(cst) - 6, { color: c.vio, size: 11.5, align: "right", w: "700", halo: c.bg });
  txt(ctx, "Θ: 0 → 2π", P.X(Math.PI), h - 12, { color: c.muted, size: 11, align: "center" });
});
fig("d3c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 76 }, [0, 2], [-0.6, 0.62]);
  line(ctx, [[P.X(0), P.Y(0)], [P.X(2), P.Y(0)]], c.muted, 1.1);
  [[c.sig, null, 3.2], [c.vio, [7, 5], 2.2], [c.miss, [2, 4], 2.2]].forEach(([cl, d, lw]) => P.clip(() => { const pts = []; for (let i = 0; i <= 200; i++) { const tau = 2 * i / 200; pts.push([P.X(tau), P.Y(0.5 * Math.cos(2 * Math.PI * tau))]); } line(ctx, pts, cl, lw, d); }));
  txt(ctx, tr("t = 0, 0.3, 0.7 ms: 같은 곡선", "t = 0, 0.3, 0.7 ms: one curve"), w / 2, h - 12, { color: c.ink, size: 11, align: "center", w: "600" });
  txt(ctx, "τ →", P.X(2) - 2, P.Y(0) - 6, { color: c.muted, size: 11, align: "right" });
});

/* ---------- §3 WSS: 파형과 평균 ± sd 띠, R(t₁, t₂) 색 지도 / waveforms with the mean ± sd band, colour map of R(t₁, t₂) ---------- */
const S3 = { kind: "phase", pick: [1.0, 1.5], Q: null, waves: null };
function waves3() {
  const R = rng(153), out = [];
  for (let i = 0; i < 30; i++) {
    if (S3.kind === "phase") { const th = 2 * Math.PI * R.u(); out.push(t => Math.cos(2 * Math.PI * t + th)); }
    else if (S3.kind === "amp") { const a = R.norm(0, 1); out.push(t => a * Math.cos(2 * Math.PI * t)); }
    else { const st = [0]; for (let k = 0; k < 40; k++) st.push(st[k] + (R.u() < 0.5 ? 0.25 : -0.25)); out.push(t => { const u = clamp(t / 0.1, 0, 40), k = Math.min(39, Math.floor(u)); return st[k] + (st[k + 1] - st[k]) * (u - k); }); }
  }
  S3.waves = out;
}
const R3 = (t1, t2) => (S3.kind === "phase" ? 0.5 * Math.cos(2 * Math.PI * (t2 - t1)) : S3.kind === "amp" ? Math.cos(2 * Math.PI * t1) * Math.cos(2 * Math.PI * t2) : 0.625 * Math.min(t1, t2));
const SD3 = t => (S3.kind === "phase" ? Math.SQRT1_2 : S3.kind === "amp" ? Math.abs(Math.cos(2 * Math.PI * t)) : Math.sqrt(0.625 * t));
const F3 = fig("cv3", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), b0 = P[0], yr = { phase: 1.8, amp: 3, walk: 4 }[S3.kind];
  const A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 28, w: b0.w - 58, h: b0.h - 68 }, [0, TMAX], [-yr, yr]);
  A.axes({ xt: [0, 1, 2, 3, 4], yt: niceTicks(-yr, yr, 4), xlabel: tr("시간 t (ms)", "time t (ms)"), ylabel: "X(t) (V)" });
  const up = [], dn = []; for (let i = 0; i <= 200; i++) { const t = TMAX * i / 200; up.push([A.X(t), A.Y(SD3(t))]); dn.push([A.X(t), A.Y(-SD3(t))]); }
  A.clip(() => {
    withA(ctx, 0.16, () => poly2(ctx, up.concat(dn.slice().reverse()), c.sig, null));
    withA(ctx, 0.4, () => S3.waves.forEach(f => { const pts = []; for (let i = 0; i <= 160; i++) { const t = TMAX * i / 160; pts.push([A.X(t), A.Y(f(t))]); } line(ctx, pts, c.miss, 1.2); }));
    line(ctx, up, c.sig, 2); line(ctx, dn, c.sig, 2);
  });
  A.hline(0, { color: "sig", dash: [6, 4], lw: 1.4 });
  txt(ctx, tr("평균 ± standard deviation (이론)", "mean ± standard deviation (theory)"), A.b.l + A.b.w, A.b.t - 8, { color: c.sig, size: 11.5, align: "right", w: "600" });
  // 오른쪽: R(t₁, t₂) 지도 / right: map of R(t₁, t₂)
  const b1 = P[1], side = Math.min(b1.w - 64, b1.h - 72), l = b1.x + 52 + (b1.w - 64 - side) / 2;
  const Q = new Plot(ctx, c, { l, t: b1.y + 30, w: side, h: side }, [0, TMAX], [0, TMAX]); S3.Q = Q;
  const n = 60, cs = side / n, vmax = { phase: 0.5, amp: 1, walk: 2.5 }[S3.kind];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const t1 = TMAX * (i + 0.5) / n, t2 = TMAX * (j + 0.5) / n, v = R3(t1, t2) / vmax;
    withA(ctx, Math.min(1, Math.abs(v)) * 0.85, () => { ctx.fillStyle = v >= 0 ? c.sig : c.fa; ctx.fillRect(l + i * cs, Q.b.t + side - (j + 1) * cs, cs + 0.6, cs + 0.6); });
  }
  Q.axes({ xt: [0, 1, 2, 3, 4], yt: [0, 1, 2, 3, 4], xlabel: "t₁ (ms)", ylabel: "t₂ (ms)", grid: false });
  line(ctx, [[Q.X(0), Q.Y(0)], [Q.X(TMAX), Q.Y(TMAX)]], c.muted, 1, [4, 4]);
  const [p1, p2] = S3.pick; dot(ctx, Q.X(p1), Q.Y(p2), 6, null, c.ink); dot(ctx, Q.X(p1), Q.Y(p2), 2, c.ink);
  txt(ctx, tr("파랑 R > 0 · 빨강 R < 0", "blue R > 0 · red R < 0"), Q.b.l + Q.b.w, Q.b.t - 8, { color: c.muted, size: 11, align: "right" });
});
function upd3() {
  const [t1, t2] = S3.pick, note = { phase: tr("값이 τ에만 의존합니다: WSS", "the value depends only on τ: WSS"), amp: tr("같은 τ라도 t₁에 따라 값이 다릅니다: WSS가 아님", "the same τ gives different values for different t₁: not WSS"), walk: tr("대각선을 따라 커집니다: WSS가 아님", "it grows along the diagonal: not WSS") }[S3.kind];
  readMix("r3", [`(t₁, t₂) = (${t1.toFixed(2)}, ${t2.toFixed(2)}) ms: `, { tex: `R_X(t_1, t_2) = ${fx(R3(t1, t2), 4)}` }, `, τ = t₂ − t₁ = ${fx(t2 - t1, 2)} ms. ` + note]);
  F3.repaint();
}
bindSeg("i3p", v => { S3.kind = v; waves3(); upd3(); });
dragOn(F3, (x, y) => (S3.Q && x >= S3.Q.b.l && x <= S3.Q.b.l + S3.Q.b.w && y >= S3.Q.b.t && y <= S3.Q.b.t + S3.Q.b.h ? 1 : null),
  (k, x, y) => { S3.pick = [clamp(S3.Q.ix(x), 0, TMAX), clamp(S3.Q.iy(y), 0, TMAX)]; upd3(); });
waves3(); upd3();

/* ---------- §4 유도 띠: exponential의 Fourier transform / derivation strip: Fourier transform of the exponential ---------- */
const A4 = 4;                                                    // a = 2λ = 4/ms (λ = 2번/ms / λ = 2 per ms)
fig("d4a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 76 }, [-1.5, 1.5], [0, 1.1]);
  P.area(t => Math.exp(-A4 * t), 0, 1.5, { color: "ok", alpha: 0.45 }); P.area(t => Math.exp(A4 * t), -1.5, 0, { color: "miss", alpha: 0.45 });
  P.curve(t => Math.exp(-A4 * Math.abs(t)), -1.5, 1.5, { color: "sig", n: 300 });
  line(ctx, [[P.X(-1.5), P.Y(0)], [P.X(1.5), P.Y(0)]], c.muted, 1.1);
  txt(ctx, "τ < 0", P.X(-0.75), P.Y(0) + 16, { color: c.miss, size: 11, align: "center", w: "700" }); txt(ctx, "τ ≥ 0", P.X(0.75), P.Y(0) + 16, { color: c.ok, size: 11, align: "center", w: "700" });
});
fig("d4b", HS, (ctx, w, h, c) => {
  const den = f => A4 * A4 + (2 * Math.PI * f) ** 2, P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 76 }, [-2, 2], [-0.16, 0.27]);
  line(ctx, [[P.X(-2), P.Y(0)], [P.X(2), P.Y(0)]], c.muted, 1.1);
  P.curve(f => A4 / den(f), -2, 2, { color: "ink", lw: 2.2, n: 300 });
  P.curve(f => -2 * Math.PI * f / den(f), -2, 2, { color: "ok", dash: [6, 4], lw: 1.8, n: 300 });
  P.curve(f => 2 * Math.PI * f / den(f), -2, 2, { color: "miss", dash: [6, 4], lw: 1.8, n: 300 });
  txt(ctx, tr("real part (둘이 같음)", "real part (equal)"), P.X(0.35), P.Y(0.2), { color: c.ink, size: 10.5, w: "600", halo: c.bg });
  txt(ctx, "imaginary part", P.X(2) - 2, h - 12, { color: c.muted, size: 10.5, align: "right" });
});
fig("d4c", HS, (ctx, w, h, c) => {
  const S = f => 2 * A4 / (A4 * A4 + (2 * Math.PI * f) ** 2), fh = A4 / (2 * Math.PI), P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 76 }, [-2.5, 2.5], [0, 0.6]);
  P.area(S, -2.5, 2.5, { color: "ok", alpha: 0.35 }); P.curve(S, -2.5, 2.5, { color: "sig", n: 300 });
  line(ctx, [[P.X(-2.5), P.Y(0)], [P.X(2.5), P.Y(0)]], c.muted, 1.1);
  line(ctx, [[P.X(-fh), P.Y(0.25)], [P.X(fh), P.Y(0.25)]], c.fa, 1.6); txt(ctx, "a/2π", P.X(fh) + 4, P.Y(0.25) + 4, { color: c.fa, size: 11, w: "700" });
  txt(ctx, "2P/a", P.X(0) + 6, P.Y(0.5) + 2, { color: c.sig, size: 11, w: "700" });
});

/* ---------- §4 PSD: R(τ)와 S(f), simulation한 periodogram / R(τ) and S(f) with a simulated periodogram ---------- */
const S4 = { kind: "tele", lam: 2, est: [] };
function est4() {
  const R = rng(154), N = 1024, dt = 0.02, nseg = 40, ps = (1 - Math.exp(-2 * S4.lam * dt)) / 2, acc = new Float64Array(N / 2 + 1);
  let s = R.u() < 0.5 ? 1 : -1;
  for (let g = 0; g < nseg; g++) { const x = new Float64Array(N); for (let n = 0; n < N; n++) { if (R.u() < ps) s = -s; x[n] = s; } const pg = pgram(x, dt); for (let k = 0; k <= N / 2; k++) acc[k] += pg[k] / nseg; }
  const df = 1 / (N * dt); S4.est = [];
  for (let k = 1; k + 1 <= N / 2 && (k + 0.5) * df <= 5; k += 2) S4.est.push([(k + 0.5) * df, (acc[k] + acc[k + 1]) / 2]);
}
const S4f = f => { const a = 2 * S4.lam; return 2 * a / (a * a + (2 * Math.PI * f) ** 2); };
const F4 = fig("cv4", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), b0 = P[0], tele = S4.kind === "tele";
  const A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 28, w: b0.w - 58, h: b0.h - 68 }, [-2, 2], [-0.6, 1.1]);
  A.axes({ xt: [-2, -1, 0, 1, 2], yt: [-0.5, 0, 0.5, 1], xlabel: "τ (ms)", ylabel: "R_X(τ) (V²)" });
  A.hline(0, { color: "muted", dash: [], lw: 1 });
  A.curve(t => (tele ? Math.exp(-2 * S4.lam * Math.abs(t)) : 0.5 * Math.cos(2 * Math.PI * t)), -2, 2, { color: "sig", n: 400 });
  const b1 = P[1], B = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 28, w: b1.w - 58, h: b1.h - 68 }, [-5, 5], [0, 1.1]);
  B.axes({ xt: [-4, -2, 0, 2, 4], yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "f (kHz)", ylabel: "S_X(f) (V²/kHz)" });
  if (tele) {
    B.area(S4f, -5, 5, { color: "ok", alpha: 0.3, n: 400 }); B.curve(S4f, -5, 5, { color: "sig", n: 400 });
    S4.est.forEach(([f, v]) => { dot(ctx, B.X(f), B.Y(v), 2.8, c.miss); dot(ctx, B.X(-f), B.Y(v), 2.8, c.miss); });
    const fh = 2 * S4.lam / (2 * Math.PI); [-fh, fh].forEach(f => B.vline(f, { color: "fa", dash: [3, 4], lw: 1.2 }));
    B.label(fh, Math.min(1.05, S4f(0) / 2), ` a/2π = ${fx(fh, 3)} kHz`, { color: "fa", dx: 4, dy: -4, size: 11, w: "700" });
    B.legend([["sig", tr("이론 (Lorentzian)", "theory (Lorentzian)")], ["miss", tr("simulation 40조각", "simulation, 40 pieces")]], { w: 150 });
  } else {
    [-1, 1].forEach(f => { arrow(ctx, B.X(f), B.Y(0), B.X(f), B.Y(0.25 * 3), c.sig, 2.4, 9); txt(ctx, "0.25", B.X(f) + 6, B.Y(0.75) + 4, { color: c.sig, size: 11.5, w: "700" }); });
    B.label(0, 1, tr("화살표 = 넓이 0.25인 δ", "arrow = a δ of area 0.25"), { color: "sig", align: "center", size: 11.5 });
  }
});
function upd4() {
  const a = 2 * S4.lam;
  $("r4").textContent = S4.kind === "tele" ? tr(`λ = ${fx(S4.lam, 1)}번/ms (a = 2λ = ${fx(a, 1)}/ms): S(0) = 2P/a ${eqs(2 / a)} ${fx(2 / a, 4)} V²/kHz (P = 1 V²), half-power frequency a/2π ≈ ${fx(a / (2 * Math.PI) * 1000, 2)} Hz, 넓이 = R(0) = 1 V²`,
    `λ = ${fx(S4.lam, 1)} flips/ms (a = 2λ = ${fx(a, 1)}/ms): S(0) = 2P/a ${eqs(2 / a)} ${fx(2 / a, 4)} V²/kHz (P = 1 V²), half-power frequency a/2π ≈ ${fx(a / (2 * Math.PI) * 1000, 2)} Hz, area = R(0) = 1 V²`)
    : tr("sinusoid (A = 1 V, f₀ = 1 kHz): R(τ) = 0.5 cos(2π f₀ τ), power 0.5 V²가 ±1 kHz에 0.25 V²씩", "Sinusoid (A = 1 V, f₀ = 1 kHz): R(τ) = 0.5 cos(2π f₀ τ); the 0.5 V² of power sits at ±1 kHz, 0.25 V² each");
  F4.repaint();
}
bindSeg("i4p", v => { S4.kind = v; upd4(); });
bindRange("i4l", "o4l", v => fx(v, 1), v => { S4.lam = v; est4(); upd4(); });
est4(); upd4();

/* ---------- §5 thermal noise: PSD (quantum 꺾임)와 simulation 파형 / PSD (quantum roll-off) and a simulated waveform ---------- */
const KB = 1.380649e-23, HPL = 6.62607015e-34;
const S5 = { R: 1000, B: 20000, T: 290, wave: null };
S5.wave = (() => { const R = rng(155); return Float64Array.from({ length: 400 }, () => R.norm(0, 1)); })();
const fmtR5 = r => (r >= 1e6 ? `${r / 1e6} MΩ` : r >= 1e3 ? `${r / 1e3} kΩ` : `${r} Ω`);
const fmtB5 = b => (b >= 1e6 ? `${b / 1e6} MHz` : b >= 1e3 ? `${b / 1e3} kHz` : `${b} Hz`);
const F5 = fig("cv5", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), b0 = P[0], kT = KB * S5.T, x0 = Math.log10(kT / HPL);
  const A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 28, w: b0.w - 58, h: b0.h - 68 }, [0, 14], [0, 1.2]);
  A.axes({ xt: [[0, "1 Hz"], [3, "1 kHz"], [6, "1 MHz"], [9, "1 GHz"], [12, "1 THz"]], yt: [0, 0.5, 1], xlabel: tr("frequency (log)", "frequency (log)"), ylabel: tr("PSD / 4kTR", "PSD / 4kTR") });
  const q = lf => { const x = HPL * 10 ** lf / kT; return x < 1e-8 ? 1 : x / Math.expm1(x); };
  A.area(q, 0, Math.log10(S5.B), { color: "ok", alpha: 0.4, n: 200 });
  A.curve(q, 0, 14, { color: "sig", n: 500 });
  A.vline(x0, { color: "muted", dash: [4, 4] }); A.label(x0, 1.1, `kT/h = ${sci(kT / HPL, 3)} Hz`, { color: "muted", dx: -4, align: "right", size: 11 });
  A.label(0.2, 1, `4kTR = ${sci(4 * kT * S5.R, 5)} V²/Hz`, { color: "sig", dy: -8, size: 11.5, w: "700" });
  A.label(Math.log10(S5.B), 0.45, ` B = ${fmtB5(S5.B)}`, { color: "ok", size: 11.5, w: "700" });
  // 오른쪽: noise 전압 파형 / right: the noise-voltage waveform
  const b1 = P[1], v = Math.sqrt(4 * kT * S5.R * S5.B), nano = v < 1e-7, sc = nano ? 1e9 : 1e6, un = nano ? "nV" : "μV", vr = v * sc;
  const Tt = 400 / (2 * S5.B), tu = Tt >= 1e-3 ? [1e3, "ms"] : Tt >= 1e-6 ? [1e6, "μs"] : [1e9, "ns"];
  const B = new Plot(ctx, c, { l: b1.x + 52, t: b1.y + 28, w: b1.w - 64, h: b1.h - 68 }, [0, Tt * tu[0]], [-4 * vr, 4 * vr]);
  B.axes({ xt: niceTicks(0, Tt * tu[0], 4), yt: niceTicks(-4 * vr, 4 * vr, 4), xlabel: tr(`시간 (${tu[1]})`, `time (${tu[1]})`), ylabel: `v (${un})` });
  B.clip(() => line(ctx, Array.from(S5.wave, (z, i) => [B.X(i / (2 * S5.B) * tu[0]), B.Y(z * vr)]), c.miss, 1.2));
  [vr, -vr].forEach(y => B.hline(y, { color: "vio", dash: [6, 4], lw: 1.8 }));
  txt(ctx, `±v_rms = ${sig4(vr)} ${un}`, B.X(Tt * tu[0]) - 4, B.Y(vr) - 7, { color: c.vio, align: "right", size: 11.5, w: "700", halo: c.bg });
});
function upd5() {
  const kT = KB * S5.T, S = 4 * kT * S5.R, v = Math.sqrt(S * S5.B), P = kT * S5.B, vs = v < 1e-7 ? `${sig4(v * 1e9)} nV` : `${sig4(v * 1e6)} μV`;
  $("r5").textContent = `R = ${fmtR5(S5.R)}, B = ${fmtB5(S5.B)}, T = ${S5.T} K: 4kTR ≈ ${sci(S, 5)} V²/Hz (${sig4(Math.sqrt(S) * 1e9)} nV/√Hz), v_rms = √(4kTRB) ≈ ${vs} · kTB ≈ ${sci(P, 5)} W ≈ ${fx(10 * Math.log10(P / 1e-3), 2)} dBm`;
  F5.repaint();
}
bindSeg("i5r", v => { S5.R = +v; upd5(); });
bindSeg("i5b", v => { S5.B = +v; upd5(); });
bindSeg("i5t", v => { S5.T = +v; upd5(); });
upd5();

/* ---------- §6 RC filter: 입력·출력 파형, spectrum, autocorrelation (움직임) / input and output waveforms, spectrum, autocorrelation (animated) ---------- */
const DT6 = 0.05, NB6 = 2048, L6 = 200;                          // 0.05 μs 간격, periodogram 2048개, 지연 200 (10 μs) / 0.05 us steps, 2048-sample periodograms, lags up to 200 (10 us)
const S6 = { RC: 1, R: rng(156), a: 0, y: 0, xin: new Float64Array(600), yout: new Float64Array(600), hist: new Float64Array(L6 + 1), acc: new Float64Array(L6 + 1), n: 0, s2: 0, blk: new Float64Array(NB6), nb: 0, psd: new Float64Array(NB6 / 2 + 1), npsd: 0 };
function step6() {
  const x = S6.R.norm(0, 1); S6.y = S6.a * S6.y + (1 - S6.a) * x;
  S6.xin.copyWithin(0, 1); S6.xin[599] = x; S6.yout.copyWithin(0, 1); S6.yout[599] = S6.y;
  const hh = S6.hist; hh.copyWithin(1, 0, L6); hh[0] = S6.y;     // hh[k] = y(n − k)
  const m = Math.min(S6.n, L6); for (let k = 0; k <= m; k++) S6.acc[k] += S6.y * hh[k];
  S6.n++; S6.s2 += S6.y * S6.y;
  S6.blk[S6.nb++] = S6.y;
  if (S6.nb === NB6) { const pg = pgram(S6.blk, DT6); for (let k = 0; k <= NB6 / 2; k++) S6.psd[k] += pg[k]; S6.npsd++; S6.nb = 0; }
}
function reset6() {
  S6.R.reseed(156); S6.a = Math.exp(-DT6 / S6.RC);
  S6.y = S6.R.norm(0, Math.sqrt((1 - S6.a) / (1 + S6.a)));       // 출력을 stationary 상태에서 시작 / start the output in its stationary state
  S6.n = 0; S6.s2 = 0; S6.acc.fill(0); S6.hist.fill(0); S6.nb = 0; S6.psd.fill(0); S6.npsd = 0;
  for (let i = 0; i < 600; i++) step6();
}
const F6 = fig("cv6", w => (SIDE(w) ? H(w, 0.74, 480, 640) : 840), (ctx, w, h, c) => {
  const G = grid4(w, h), sOut = Math.sqrt((1 - S6.a) / (1 + S6.a)), fc = 1 / (2 * Math.PI * S6.RC) * 1e3;   // f_c in kHz
  const box = (g, l = 46, r = 12) => ({ l: g.x + l, t: g.y + 26, w: g.w - l - r, h: g.h - 62 });
  const A = new Plot(ctx, c, box(G[0]), [0, 30], [-4, 4]);
  A.axes({ xt: [0, 10, 20, 30], yt: [-4, -2, 0, 2, 4], xlabel: "t (μs)", ylabel: tr("입력 (white)", "input (white)") });
  A.clip(() => line(ctx, Array.from(S6.xin, (v, i) => [A.X(i * DT6), A.Y(v)]), c.muted, 1));
  const B = new Plot(ctx, c, box(G[1]), [0, 30], [-4 * sOut, 4 * sOut]);
  B.axes({ xt: [0, 10, 20, 30], yt: niceTicks(-4 * sOut, 4 * sOut, 4), xlabel: "t (μs)", ylabel: tr("출력 (RC 뒤)", "output (after RC)") });
  B.clip(() => line(ctx, Array.from(S6.yout, (v, i) => [B.X(i * DT6), B.Y(v)]), c.miss, 1.8));
  [sOut, -sOut].forEach(y => B.hline(y, { color: "vio", dash: [6, 4], lw: 1.4 }));
  B.label(30, sOut, "±σ", { color: "vio", dx: -4, dy: -5, align: "right", size: 11.5, w: "700" });
  // spectrum (dB) / spectrum (dB)
  const C = new Plot(ctx, c, box(G[2], 46, 28), [1, 3], [-32, 6]);
  C.axes({ xt: [[1, "10 kHz"], [2, "100 kHz"], [3, "1 MHz"]], yt: [-30, -20, -10, 0], xlabel: tr("frequency (log)", "frequency (log)"), ylabel: tr("dB (입력 기준)", "dB (re input)") });
  C.hline(0, { color: "sig", dash: [6, 4], lw: 1.4 });
  C.curve(lf => 10 * Math.log10(1 / (1 + (10 ** lf / fc) ** 2)), 1, 3, { color: "sig", lw: 2.2 });
  C.vline(Math.log10(fc), { color: "fa", dash: [3, 4], lw: 1.2 }); C.label(Math.log10(fc), 3, " f_c", { color: "fa", size: 11.5, w: "700" });
  if (S6.npsd) {
    const df = 1 / (NB6 * DT6) * 1e3, ref = DT6;                 // kHz 간격, 입력 PSD (양쪽, V²·μs) / bin spacing in kHz, input PSD (two-sided, V²·μs)
    for (let j = 0; j < 25; j++) {
      const lo = 10 ** (1 + j * 0.08), hi = 10 ** (1 + (j + 1) * 0.08); let s = 0, m = 0;
      for (let k = Math.ceil(lo / df); k * df < hi && k <= NB6 / 2; k++) { if (k < 1) continue; s += S6.psd[k] / S6.npsd; m++; }
      if (m) dot(ctx, C.X(Math.log10(Math.sqrt(lo * hi))), C.Y(clamp(10 * Math.log10(s / m / ref), -32, 6)), 3.4, c.miss);
    }
  }
  // autocorrelation / autocorrelation
  const D = new Plot(ctx, c, box(G[3]), [0, 10], [-0.15, 1.08]);
  D.axes({ xt: [0, 2, 4, 6, 8, 10], yt: [0, 0.5, 1], xlabel: "τ (μs)", ylabel: "R_Y(τ)/R_Y(0)" });
  D.hline(0, { color: "muted", dash: [], lw: 1 });
  D.curve(t => Math.exp(-t / S6.RC), 0, 10, { color: "sig", lw: 2.2 });
  if (S6.n > L6) { const r0 = S6.acc[0] / S6.n; for (let k = 0; k <= L6; k += 4) dot(ctx, D.X(k * DT6), D.Y(S6.acc[k] / (S6.n - k) / r0), 2.8, c.miss); }
  D.vline(S6.RC, { color: "vio", dash: [4, 4], lw: 1.3 }); D.label(S6.RC, 1.0, " τ = RC", { color: "vio", size: 11.5, w: "700" });
});
function read6() {
  const th = (1 - S6.a) / (1 + S6.a), fc = 1 / (2 * Math.PI * S6.RC) * 1e3, k = Math.round(S6.RC / DT6);
  const v = S6.s2 / S6.n, cr = S6.n > L6 ? (S6.acc[k] / (S6.n - k)) / (S6.acc[0] / S6.n) : NaN;
  $("r6").textContent = tr(`RC = ${fx(S6.RC, 1)} μs (f_c = ${fx(fc, 2)} kHz): sample ${S6.n}개, 출력 variance ${fx(v, 5)} (이론 ≈ ${fx(th, 5)}, 입력 variance 1) · τ = RC에서 correlation ${fx(cr, 4)} (이론 e⁻¹ ≈ 0.3679)`,
    `RC = ${fx(S6.RC, 1)} μs (f_c = ${fx(fc, 2)} kHz): ${S6.n} samples, output variance ${fx(v, 5)} (theory ≈ ${fx(th, 5)}, input variance 1) · correlation at τ = RC ${fx(cr, 4)} (theory e⁻¹ ≈ 0.3679)`);
}
anim({ play: "b6p", reset: "b6r", target: "cv6", step: () => { for (let i = 0; i < 192; i++) step6(); read6(); return true; },
  onReset: () => { reset6(); read6(); }, draw: () => F6.repaint() });
bindRange("i6c", "o6c", v => fx(v, 1), v => { S6.RC = v; reset6(); read6(); F6.repaint(); });
reset6(); read6(); F6.repaint();

/* ---------- §7 유도 띠: noise bandwidth와 kT/C / derivation strip: noise bandwidth and kT/C ---------- */
fig("d7a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 76 }, [-4, 4], [0, 1.15]), Hf = x => 1 / (1 + x * x);
  P.area(Hf, -4, 4, { color: "ok", alpha: 0.4, n: 300 }); P.curve(Hf, -4, 4, { color: "sig", n: 300 });
  line(ctx, [[P.X(-4), P.Y(0)], [P.X(4), P.Y(0)]], c.muted, 1.1);
  [-1, 1].forEach(x => txt(ctx, x < 0 ? "−f_c" : "f_c", P.X(x), P.Y(0) + 15, { color: c.muted, size: 11, align: "center" }));
  txt(ctx, "|H(f)|²", P.X(0) + 6, P.Y(1) + 4, { color: c.sig, size: 11.5, w: "700" });
});
fig("d7b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 14, t: 42, w: w - 28, h: h - 76 }, [-4, 4], [0, 1.15]), Hf = x => 1 / (1 + x * x), bn = Math.PI / 2;
  withA(ctx, 0.2, () => { ctx.fillStyle = c.vio; ctx.fillRect(P.X(-bn), P.Y(1), P.X(bn) - P.X(-bn), P.Y(0) - P.Y(1)); });
  ctx.save(); ctx.strokeStyle = c.vio; ctx.lineWidth = 2; ctx.strokeRect(P.X(-bn), P.Y(1), P.X(bn) - P.X(-bn), P.Y(0) - P.Y(1)); ctx.restore();
  P.curve(Hf, -4, 4, { color: "sig", n: 300 });
  line(ctx, [[P.X(-4), P.Y(0)], [P.X(4), P.Y(0)]], c.muted, 1.1);
  arrow(ctx, P.X(0), P.Y(0.5), P.X(bn), P.Y(0.5), c.vio, 1.6, 7); arrow(ctx, P.X(0), P.Y(0.5), P.X(-bn), P.Y(0.5), c.vio, 1.6, 7);
  txt(ctx, "2 B_N", P.X(0), P.Y(0.5) - 6, { color: c.vio, size: 12, align: "center", w: "700", halo: c.bg });
});
fig("d7c", HS, (ctx, w, h, c) => {
  const y = h * 0.42, x0 = w * 0.16, x1 = w * 0.84, yg = h * 0.78;
  // noise source (원) → 저항 (지그재그) → 출력 node → capacitor → ground / noise source (circle) → resistor (zigzag) → output node → capacitor → ground
  ctx.save(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x0, (y + yg) / 2, 13, 0, 2 * Math.PI); ctx.stroke();
  line(ctx, [[x0, y], [x0, (y + yg) / 2 - 13]], c.ink, 1.6); line(ctx, [[x0, (y + yg) / 2 + 13], [x0, yg]], c.ink, 1.6);
  const r0 = x0 + 26, r1 = r0 + Math.min(90, w * 0.32), zig = [[x0, y], [r0, y]]; for (let k = 0; k <= 8; k++) zig.push([r0 + (r1 - r0) * k / 8, y + (k % 2 ? -7 : 7) * (k > 0 && k < 8 ? 1 : 0)]); zig.push([x1, y]);
  line(ctx, zig, c.ink, 1.6);
  line(ctx, [[x1, y], [x1, (y + yg) / 2 - 4]], c.ink, 1.6); line(ctx, [[x1 - 16, (y + yg) / 2 - 4], [x1 + 16, (y + yg) / 2 - 4]], c.ink, 2.4); line(ctx, [[x1 - 16, (y + yg) / 2 + 4], [x1 + 16, (y + yg) / 2 + 4]], c.ink, 2.4); line(ctx, [[x1, (y + yg) / 2 + 4], [x1, yg]], c.ink, 1.6);
  line(ctx, [[x0, yg], [x1, yg]], c.ink, 1.6); ctx.restore();
  txt(ctx, "4kTR", x0 + 18, (y + yg) / 2 + 4, { color: c.fa, size: 11.5, w: "700" });
  txt(ctx, "R", (r0 + r1) / 2, y - 12, { color: c.ink, size: 12, align: "center", w: "700", it: true });
  txt(ctx, "C", x1 + 20, (y + yg) / 2 + 4, { color: c.ink, size: 12, w: "700", it: true });
  dot(ctx, x1, y, 3.5, c.vio); txt(ctx, "v", x1 + 8, y - 6, { color: c.vio, size: 12, w: "700", it: true });
  txt(ctx, "v² = kT/C", w / 2, h - 8, { color: c.vio, size: 12.5, align: "center", w: "700" });
});

/* ---------- §7 noise bandwidth와 kT/C (slider) / noise bandwidth and kT/C (slider) ---------- */
const H7 = { rc: x => 1 / (1 + x * x), bw2: x => 1 / (1 + x ** 4), bw4: x => 1 / (1 + x ** 8), ideal: x => (Math.abs(x) < 1 ? 1 : 0) };
const BN7 = { rc: Math.PI / 2, bw2: (Math.PI / 4) / Math.sin(Math.PI / 4), bw4: (Math.PI / 8) / Math.sin(Math.PI / 8), ideal: 1 };
const KT290 = KB * 290, LSB16 = 1 / 65536, LSB12 = 1 / 4096;
const S7 = { kind: "rc", lc: 0 };
const fmtC7 = lc => { const v = 10 ** lc; return v >= 1000 ? `${sig4(v / 1000)} nF` : `${sig4(v)} pF`; };
const vKTC = Cpf => Math.sqrt(KT290 / (Cpf * 1e-12)) * 1e6;     // μV
const F7 = fig("cv7", H2, (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), b0 = P[0], Hf = H7[S7.kind], bn = BN7[S7.kind];
  const A = new Plot(ctx, c, { l: b0.x + 46, t: b0.y + 28, w: b0.w - 58, h: b0.h - 68 }, [0, 4], [0, 1.2]);
  A.axes({ xt: [0, 1, 2, 3, 4], yt: [0, 0.5, 1], xlabel: "f / f_c", ylabel: "|H(f)|²" });
  if (S7.kind === "ideal") withA(ctx, 0.4, () => { ctx.fillStyle = c.ok; ctx.fillRect(A.X(0), A.Y(1), A.X(1) - A.X(0), A.Y(0) - A.Y(1)); });
  else A.area(Hf, 0, 4, { color: "ok", alpha: 0.4, n: 300 });
  withA(ctx, 0.16, () => { ctx.fillStyle = c.vio; ctx.fillRect(A.X(0), A.Y(1), A.X(bn) - A.X(0), A.Y(0) - A.Y(1)); });
  ctx.save(); ctx.strokeStyle = c.vio; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(A.X(0), A.Y(1), A.X(bn) - A.X(0), A.Y(0) - A.Y(1)); ctx.restore();
  if (S7.kind === "ideal") line(ctx, [[A.X(0), A.Y(1)], [A.X(1), A.Y(1)], [A.X(1), A.Y(0)], [A.X(4), A.Y(0)]], c.sig, 2.2);
  else A.curve(Hf, 0, 4, { color: "sig", lw: 2.2, n: 300 });
  A.label(bn, 1, ` B_N ${eqs(bn)} ${fx(bn, 4)} f_c`, { color: "vio", dy: -6, size: 12, w: "700" });
  // 오른쪽: kT/C 대 C (log–log) / right: kT/C against C (log–log)
  const b1 = P[1], B = new Plot(ctx, c, { l: b1.x + 50, t: b1.y + 28, w: b1.w - 62, h: b1.h - 68 }, [-2, 4], [-0.5, 3]);
  B.axes({ xt: [[-2, "0.01"], [-1, "0.1"], [0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10⁴"]], yt: [[0, "1"], [1, "10"], [2, "100"], [3, "1000"]], xlabel: "C (pF, log)", ylabel: "√(kT/C) (μV)" });
  B.curve(lc => Math.log10(vKTC(10 ** lc)), -2, 4, { color: "sig", lw: 2.4 });
  [[LSB12, tr("12 bit LSB", "12-bit LSB")], [LSB16, tr("16 bit LSB", "16-bit LSB")]].forEach(([L, s]) => { const y = Math.log10(L * 1e6); B.hline(y, { color: "fa", dash: [6, 4], lw: 1.4 }); B.label(4, y, s, { color: "fa", dx: -4, dy: -5, align: "right", size: 11, w: "600" }); });
  const c16 = Math.log10(KT290 / (LSB16 ** 2) * 1e12); dot(ctx, B.X(c16), B.Y(Math.log10(LSB16 * 1e6)), 5, c.ok); txt(ctx, `${fx(10 ** c16, 2)} pF`, B.X(c16) + 6, B.Y(Math.log10(LSB16 * 1e6)) + 16, { color: c.ok, size: 11, w: "700", halo: c.bg });
  const vy = Math.log10(vKTC(10 ** S7.lc)); dot(ctx, B.X(S7.lc), B.Y(vy), 6.5, c.vio); B.label(S7.lc, vy, ` ${sig4(vKTC(10 ** S7.lc))} μV`, { color: "vio", dx: 6, dy: -6, size: 12, w: "700" });
});
function upd7() {
  const name = { rc: "RC (1-pole)", bw2: "Butterworth 2-pole", bw4: "Butterworth 4-pole", ideal: tr("ideal (사각형)", "ideal (rectangle)") }[S7.kind], v = vKTC(10 ** S7.lc);
  $("r7").textContent = tr(`${name}: B_N ${eqs(BN7[S7.kind])} ${fx(BN7[S7.kind], 4)} f_c · C = ${fmtC7(S7.lc)}: √(kT/C) ≈ ${sig4(v)} μV (290 K), 16 bit LSB (15.26 μV)의 ${fx(v / (LSB16 * 1e6), 2)}배`,
    `${name}: B_N ${eqs(BN7[S7.kind])} ${fx(BN7[S7.kind], 4)} f_c · C = ${fmtC7(S7.lc)}: √(kT/C) ≈ ${sig4(v)} μV (290 K), ${fx(v / (LSB16 * 1e6), 2)} times the 16-bit LSB (15.26 μV)`);
  F7.repaint();
}
bindSeg("i7f", v => { S7.kind = v; upd7(); });
bindRange("i7c", "o7c", fmtC7, v => { S7.lc = v; upd7(); });
upd7();

/* ---------- §8 두 상태 Markov chain (움직임) / a two-state Markov chain (animated) ---------- */
const S8 = { p: 0.02, r: 0.18, eG: 0.001, eB: 0.2, R: rng(158), s: 0, n: 0, nB: 0, nE: 0, strip: [], run: 0, nRun: 0, sumRun: 0 };
function bit8() {
  const u = S8.R.u();
  if (S8.s === 0 && u < S8.p) S8.s = 1; else if (S8.s === 1 && u < S8.r) S8.s = 0;
  const e = S8.R.u() < (S8.s ? S8.eB : S8.eG);
  if (S8.s === 1) S8.run++; else if (S8.run) { S8.sumRun += S8.run; S8.nRun++; S8.run = 0; }
  S8.n++; if (S8.s) S8.nB++; if (e) S8.nE++;
  S8.strip.push([S8.s, e]); if (S8.strip.length > 300) S8.strip.shift();
}
function reset8() { S8.R.reseed(158); S8.s = 0; S8.n = 0; S8.nB = 0; S8.nE = 0; S8.strip = []; S8.run = 0; S8.nRun = 0; S8.sumRun = 0; for (let i = 0; i < 300; i++) bit8(); }
const piB8 = () => S8.p / (S8.p + S8.r), ber8 = () => (1 - piB8()) * S8.eG + piB8() * S8.eB;
const F8 = fig("cv8", w => (SIDE(w) ? H(w, 0.46, 300, 380) : 500), (ctx, w, h, c) => {
  const side = SIDE(w), d = side ? { x: 0, y: 0, w: w * 0.36, h } : { x: 0, y: 0, w, h: h * 0.36 };
  const rest = side ? { x: d.w + 20, y: 0, w: w - d.w - 20, h } : { x: 0, y: d.h + 6, w, h: h - d.h - 6 };
  // 상태 그림 / state diagram
  const cy = d.y + d.h * 0.56, gx = d.x + d.w * 0.27, bx = d.x + d.w * 0.73, rr = Math.min(30, d.w * 0.11);
  [[gx, "G", c.ok, c.okwash, 0], [bx, "B", c.fa, null, 1]].forEach(([x, s, cl, wash, k]) => {
    const on = S8.s === k;
    withA(ctx, on ? 0.35 : 0.12, () => dot(ctx, x, cy, rr, cl));
    ctx.save(); ctx.strokeStyle = cl; ctx.lineWidth = on ? 4 : 1.6; ctx.beginPath(); ctx.arc(x, cy, rr, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
    txt(ctx, s, x, cy + 6, { color: cl, size: 17, align: "center", w: "700" });
    // 제자리 고리 / self-loop
    ctx.save(); ctx.strokeStyle = c.muted; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, cy - rr - 12, 12, 0.75 * Math.PI, 2.25 * Math.PI); ctx.stroke(); ctx.restore();
    txt(ctx, k ? `1 − r = ${fx(1 - S8.r, 2)}` : `1 − p = ${fx(1 - S8.p, 3)}`, x, cy - rr - 30, { color: c.muted, size: 11, align: "center" });
  });
  arrow(ctx, gx + rr * 0.8, cy - rr * 0.45, bx - rr * 0.8, cy - rr * 0.45, c.fa, 1.8, 8); txt(ctx, `p = ${fx(S8.p, 3)}`, (gx + bx) / 2, cy - rr * 0.45 - 7, { color: c.fa, size: 11.5, align: "center", w: "700" });
  arrow(ctx, bx - rr * 0.8, cy + rr * 0.45, gx + rr * 0.8, cy + rr * 0.45, c.ok, 1.8, 8); txt(ctx, `r = ${fx(S8.r, 2)}`, (gx + bx) / 2, cy + rr * 0.45 + 16, { color: c.ok, size: 11.5, align: "center", w: "700" });
  txt(ctx, tr("굵은 원 = 지금 상태", "bold circle = current state"), d.x + d.w / 2, d.y + d.h - 8, { color: c.muted, size: 11, align: "center" });
  // 띠: 최근 300 bit / strip: the last 300 bits
  const st = { x: rest.x + 8, y: rest.y + 24, w: rest.w - 16, h: rest.h * 0.3 }, bw = st.w / 300;
  txt(ctx, tr("최근 300 bit: 초록 = G, 빨강 = B, 검은 눈금 = error", "last 300 bits: green = G, red = B, black ticks = errors"), st.x, st.y - 8, { color: c.ink, size: 11.5, w: "600" });
  S8.strip.forEach(([s, e], i) => {
    withA(ctx, s ? 0.6 : 0.28, () => { ctx.fillStyle = s ? c.fa : c.ok; ctx.fillRect(st.x + i * bw, st.y + 10, Math.max(1, bw), st.h - 10); });
    if (e) line(ctx, [[st.x + i * bw + bw / 2, st.y], [st.x + i * bw + bw / 2, st.y + 9]], c.ink, 1.6);
  });
  // 막대: B의 시간 비율과 BER / bars: time fraction in B and BER
  const by = st.y + st.h + 26, bh = 16, lx = st.x + (side ? 120 : 112), lw = st.w - (side ? 120 : 112) - 70;
  const rows = [[tr("B에 있던 비율", "fraction in B"), S8.n ? S8.nB / S8.n : 0, piB8()], ["BER", S8.n ? S8.nE / S8.n : 0, ber8()]];
  rows.forEach(([lab, val, th], i) => {
    const y = by + i * (bh + 30), sc = lw / (2 * th);
    txt(ctx, lab, st.x, y + bh - 3, { color: c.ink, size: 12 });
    withA(ctx, 0.75, () => { ctx.fillStyle = c.miss; ctx.fillRect(lx, y, Math.min(lw, val * sc), bh); });
    ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(lx, y, lw, bh); ctx.restore();
    line(ctx, [[lx + th * sc, y - 5], [lx + th * sc, y + bh + 5]], c.sig, 2.6);
    txt(ctx, fx(val, 4), lx + lw + 8, y + bh - 3, { color: c.miss, size: 12, mono: true, w: "600" });
    txt(ctx, tr(`이론 ${fx(th, 4)}`, `theory ${fx(th, 4)}`), lx + th * sc, y + bh + 17, { color: c.sig, size: 11, align: "center" });
  });
});
function read8() {
  const mb = S8.nRun ? S8.sumRun / S8.nRun : NaN;
  $("r8").textContent = tr(`bit ${S8.n}개: B에 있던 비율 ${fx(S8.nB / S8.n, 4)} (이론 π_B = p/(p+r) ${eqs(piB8())} ${fx(piB8(), 4)}), BER ${fx(S8.nE / S8.n, 4)} (이론 ${fx(ber8(), 4)}), 평균 burst 길이 ${fx(mb, 2)} (이론 1/r ${eqs(1 / S8.r)} ${fx(1 / S8.r, 4)})`,
    `${S8.n} bits: fraction in B ${fx(S8.nB / S8.n, 4)} (theory π_B = p/(p+r) ${eqs(piB8())} ${fx(piB8(), 4)}), BER ${fx(S8.nE / S8.n, 4)} (theory ${fx(ber8(), 4)}), mean burst length ${fx(mb, 2)} (theory 1/r ${eqs(1 / S8.r)} ${fx(1 / S8.r, 4)})`);
}
anim({ play: "b8p", reset: "b8r", target: "cv8", step: () => { for (let i = 0; i < 3; i++) bit8(); read8(); return true; }, onReset: () => { reset8(); read8(); }, draw: () => F8.repaint() });
bindRange("i8p", "o8p", v => fx(v, 3), v => { S8.p = v; reset8(); read8(); F8.repaint(); });
bindRange("i8r", "o8r", v => fx(v, 2), v => { S8.r = v; reset8(); read8(); F8.repaint(); });
reset8(); read8(); F8.repaint();
