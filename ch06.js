/* 6장 Poisson distribution과 Poisson process: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 6, the Poisson distribution and the Poisson process: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation·도착 = 주황 (c.miss), 지금 구하는 event = 초록 (c.ok),
   tail·넘침·차이·threshold = 빨강 (c.fa), 평균 = 보라 (c.vio) / theory blue, simulation and arrivals orange, the event green, tails/overflow/gaps/thresholds red, means violet */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const fxT = (v, d) => fx(v, d).replace("−", "-");                // KaTeX 안에서는 ASCII 빼기 / ASCII minus inside KaTeX
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const iTicks = (a, b, n = 8) => (b - a <= n + 2 ? range(Math.ceil(a), Math.floor(b)) : niceTicks(a, b, n).filter(v => Number.isInteger(v)));
const nfmt = v => v.toLocaleString("en-US");
const lamStr = v => (v < 10 ? fx(v, 2) : v < 100 ? fx(v, 1) : nfmt(Math.round(v)));   // λ 표시 / λ for display
const texNum = s => String(s).replace(/,/g, "{,}");
// 작은 확률을 KaTeX로: 0.01 이상은 소수 4자리, 그 아래는 6자리, 더 작으면 a × 10^b / small probabilities for KaTeX
function texP(v) {
  if (v >= 0.01) return fxT(v, 4);
  if (v >= 1e-4) return fxT(v, 6);
  if (v <= 0) return "0";
  const e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e);
  return `${m.toFixed(2)} \\times 10^{${e}}`;
}
// 시간 축 하나 그리기 (눈금 없이 선과 끝 화살표) / one bare time axis with an arrow head
function timeAxis(ctx, x0, x1, y, c, label) {
  arrow(ctx, x0, y, x1, y, c.muted, 1.4, 8);
  if (label) txt(ctx, label, x1, y + 16, { color: c.muted, size: 11, align: "right" });
}
// 정확한 Poisson random number: λ가 크면 λ/m짜리 m개를 더한다 (5절: 합치면 Poisson) / exact Poisson draws, splitting a large λ into m pieces (superposition)
function poisX(R, lam) {
  if (lam <= 400) return R.poisson(lam);
  const m = Math.ceil(lam / 400); let s = 0;
  for (let i = 0; i < m; i++) s += R.poisson(lam / m);
  return s;
}

/* ---------- §1 Poisson PMF ---------- */
const S1 = { lam: 2, k: 3, m: "le" };
const inEv1 = k => (S1.m === "eq" ? k === S1.k : S1.m === "le" ? k <= S1.k : k > S1.k);
const evLabel1 = () => (S1.m === "eq" ? `P(X = ${S1.k})` : S1.m === "le" ? `P(X ≤ ${S1.k})` : `P(X > ${S1.k})`);
const F1 = fig("cv1", w => H(w, 0.5, 290, 380), (ctx, w, h, c) => {
  const D = Dist.poisson(S1.lam), sd = Math.sqrt(S1.lam);
  const kmax = Math.max(10, Math.ceil(S1.lam + 4.5 * sd + 2), S1.k + 2);
  const xs = range(0, kmax), ps = xs.map(k => D.pmf(k)), ymax = Math.max(...ps) * 1.25;
  const P = new Plot(ctx, c, plotBox(w, h, { l: 58, b: 42, t: 26 }), [-0.7, kmax + 0.7], [0, ymax]);
  alpha(ctx, 0.12, () => { ctx.fillStyle = c.vio; const x0 = P.X(Math.max(-0.7, S1.lam - sd)), x1 = P.X(Math.min(kmax + 0.7, S1.lam + sd)); ctx.fillRect(x0, P.b.t, x1 - x0, P.b.h); });
  P.axes({ xt: iTicks(0, kmax, 12), yt: niceTicks(0, ymax, 4), xlabel: tr("개수 k", "count k"), ylabel: "p_X(k)" });
  const evc = S1.m === "gt" ? c.fa : c.ok;
  P.bars(xs, ps, { color: x => (inEv1(x) ? evc : c.sig), w: 0.72, alpha: 0.82 });
  P.vline(S1.lam, { color: "vio", dash: [6, 4], lw: 2 });
  P.label(S1.lam, ymax * 0.96, " E[X] = λ", { color: "vio", size: 11.5, w: "600" });
  P.legend([["sig", "PMF p_X(k)"], [S1.m === "gt" ? "fa" : "ok", evLabel1()], ["vio", tr("평균 λ, ±σ 띠", "mean λ, ±σ band")]], { w: 160 });
});
function upd1() {
  const D = Dist.poisson(S1.lam), L = S1.lam;
  const p = S1.m === "eq" ? D.pmf(S1.k) : S1.m === "le" ? D.cdf(S1.k) : 1 - D.cdf(S1.k);
  const sym = S1.m === "eq" ? "=" : S1.m === "le" ? "\\le" : ">";
  const isInt = Math.abs(L - Math.round(L)) < 1e-9 && L >= 1, mode = isInt ? `${Math.round(L) - 1}, ${Math.round(L)}` : String(Math.floor(L));
  readMix("r1", [{ tex: `P(X ${sym} ${S1.k}) = ${fxT(p, 4)}` }, "   ",
    tr(`평균 λ = ${fx(L, 1)}, σ = √λ = ${fx(Math.sqrt(L), 3)}, mode = ${mode}${isInt ? " (같은 높이)" : ""}`, `mean λ = ${fx(L, 1)}, σ = √λ = ${fx(Math.sqrt(L), 3)}, mode = ${mode}${isInt ? " (equal height)" : ""}`)]);
  F1.repaint();
}
bindRange("i1l", "o1l", v => fx(v, 1), v => { S1.lam = v; upd1(); });
bindRange("i1k", "o1k", v => String(v), v => { S1.k = v; upd1(); });
bindSeg("i1m", v => { S1.m = v; upd1(); });
upd1();

/* ---------- §2 유도 띠: binomial → Poisson / derivation strip ---------- */
fig("d2a", HS, (ctx, w, h, c) => {
  const n = 20, x0 = 16, x1 = w - 16, cw = (x1 - x0) / n, y = Math.round(h * 0.42), hit = [3, 9, 15];
  for (let i = 0; i < n; i++) {
    const on = hit.includes(i);
    ctx.save(); ctx.fillStyle = on ? c.miss : c.bg; ctx.globalAlpha = on ? 0.85 : 1; ctx.fillRect(x0 + i * cw + 1, y, cw - 2, 22); ctx.restore();
    ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(x0 + i * cw + 1.5, y + 0.5, cw - 3, 21); ctx.restore();
  }
  const by = y + 22 + 14;
  txt(ctx, "0", x0, by, { color: c.muted, size: 11, mono: true }); txt(ctx, "1", x1, by, { color: c.muted, size: 11, mono: true, align: "right" });
  txt(ctx, tr("n = 20칸, 칸마다 p = λ/n", "n = 20 slots, p = λ/n each"), w / 2, by + 20, { color: c.ink, size: 12, align: "center" });
  txt(ctx, tr("도착 3개 → X = 3", "3 arrivals → X = 3"), w / 2, by + 40, { color: c.miss, size: 12, align: "center", w: "700" });
});
fig("d2b", HS, (ctx, w, h, c) => {
  const ns = [3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 100, 200, 500, 1000];
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 62, h: h - 70 }, [Math.log10(2.5), 3.1], [0, 1.1]);
  P.axes({ xt: [[1, "10"], [2, "100"], [3, "1000"]], yt: [0, 0.5, 1], xlabel: "n" });
  P.hline(1, { color: "miss", dash: [5, 4], lw: 1.3 }); P.hline(Math.exp(-2), { color: "ok", dash: [5, 4], lw: 1.3 });
  ns.forEach(n => { dot(ctx, P.X(Math.log10(n)), P.Y(n * (n - 1) / (n * n)), 3.6, c.miss); dot(ctx, P.X(Math.log10(n)), P.Y(Math.pow(1 - 2 / n, n)), 3.6, c.ok); });
  txt(ctx, "→ 1", P.b.l + P.b.w, P.Y(1) - 6, { color: c.miss, size: 11.5, align: "right", w: "700" });
  txt(ctx, "→ e⁻² = 0.1353", P.b.l + P.b.w, P.Y(Math.exp(-2)) - 6, { color: c.ok, size: 11.5, align: "right", w: "700" });
});
fig("d2c", HS, (ctx, w, h, c) => {
  const D = Dist.poisson(2), B = Dist.binom(1000, 0.002), xs = range(0, 8);
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 54, h: h - 72 }, [-0.7, 8.7], [0, 0.32]);
  P.axes({ xt: xs, yt: [0, 0.1, 0.2, 0.3], xlabel: "k" });
  P.bars(xs, xs.map(k => D.pmf(k)), { color: "sig", w: 0.7, alpha: 0.75 });
  xs.forEach(k => dot(ctx, P.X(k), P.Y(B.pmf(k)), 3.2, c.ink));
  txt(ctx, tr("막대 Pois(2), 점 n = 1000", "bars Pois(2), dots n = 1000"), P.b.l + P.b.w, P.b.t - 6, { color: c.muted, size: 11, align: "right" });
  txt(ctx, tr("가장 큰 차이 0.0003", "largest gap 0.0003"), P.b.l + P.b.w, P.b.t + 14, { color: c.fa, size: 11, align: "right" });
});

/* ---------- §2 binomial이 Poisson에 다가감 (움직임) / binomial closing in on Poisson (animated) ---------- */
const NS = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 300, 500, 1000];
const S2 = { lam: 2, i: 6, t: 0 };
const firstOk2 = () => NS.findIndex(n => n >= S2.lam);      // p = λ/n ≤ 1
function sync2() { $("i2n").value = S2.i; $("o2n").textContent = NS[S2.i]; }
const F2 = fig("cv2", w => H(w, 0.5, 290, 390), (ctx, w, h, c) => {
  const n = NS[S2.i], lam = S2.lam, p = lam / n, B = Dist.binom(n, p), D = Dist.poisson(lam);
  const kmax = Math.max(8, Math.ceil(lam + 4 * Math.sqrt(lam) + 3));
  const xs = range(0, kmax), pb = xs.map(k => B.pmf(k)), pp = xs.map(k => D.pmf(k)), ymax = Math.max(...pb, ...pp) * 1.25;
  const P = new Plot(ctx, c, plotBox(w, h, { l: 58, b: 42, t: 26 }), [-0.7, kmax + 0.7], [0, ymax]);
  P.axes({ xt: iTicks(0, kmax, 12), yt: niceTicks(0, ymax, 4), xlabel: tr("개수 k", "count k"), ylabel: tr("확률", "probability") });
  P.bars(xs, pb, { color: "muted", w: 0.7, alpha: 0.35, stroke: "muted" });
  xs.forEach((k, i) => { if (Math.abs(pb[i] - pp[i]) > 2e-4) P.seg(k, pp[i], k, pb[i], { color: "fa", lw: 3 }); });
  xs.forEach((k, i) => dot(ctx, P.X(k), P.Y(pp[i]), 4.5, c.sig));
  P.legend([["muted", `Binomial(n = ${n}, p = ${fx(p, 4)})`], ["sig", `Poisson(λ = ${fx(lam, 1)})`], ["fa", tr("차이", "difference")]], { w: 222 });
});
function read2() {
  const n = NS[S2.i], lam = S2.lam, p = lam / n, B = Dist.binom(n, p), D = Dist.poisson(lam);
  let g = 0, kg = 0; const K = Math.min(n + 5, Math.ceil(lam + 10 * Math.sqrt(lam) + 10));
  for (let k = 0; k <= K; k++) { const d = Math.abs(B.pmf(k) - D.pmf(k)); if (d > g) { g = d; kg = k; } }
  readMix("r2", [`n = ${n}, p = λ/n = ${fx(p, 4)}: `, tr("가장 큰 차이 ", "largest gap "), { tex: `\\max_k |p_{\\text{bin}}(k) - p_X(k)| = ${fxT(g, 4)}` }, ` (k = ${kg})`, { br: true },
    { tex: "P(X = 0)" }, ": binomial ", { tex: `(1 - p)^n = ${fxT(Math.pow(1 - p, n), 4)}` }, ", Poisson ", { tex: `e^{-\\lambda} = ${fxT(Math.exp(-lam), 4)}` }]);
}
function upd2() { read2(); F2.repaint(); }
bindRange("i2l", "o2l", v => fx(v, 1), v => { S2.lam = v; if (NS[S2.i] < v) S2.i = firstOk2(); sync2(); upd2(); });
bindRange("i2n", "o2n", v => String(NS[v]), v => { S2.i = Math.max(v, firstOk2()); sync2(); upd2(); });
anim({ play: "b2p", reset: "b2r", target: "cv2",
  step: dt => { S2.t += dt; if (S2.t > 0.75) { S2.t = 0; if (S2.i < NS.length - 1) { S2.i++; sync2(); read2(); } else return false; } return true; },
  onReset: () => { S2.i = firstOk2(); S2.t = 0; sync2(); read2(); }, draw: () => F2.repaint() });
// 끝까지 간 뒤 재생을 누르면 처음부터 / pressing play at the end starts again from the smallest n
$("b2p").addEventListener("click", () => { if (S2.i >= NS.length - 1) { S2.i = firstOk2(); S2.t = 0; sync2(); read2(); } });
sync2(); upd2();

/* ---------- §3 Poisson process: 칸마다 동전 (δ = 0.001) / slots of δ = 0.001 with a biased coin ---------- */
const DT = 0.001;
const S3 = { lam: 4, tau: 1, R: rng(6) };
function reset3() { Object.assign(S3, { slot: 0, arr: [], wins: [], cur: 0, hist: [], nW: 0, sum: 0, sq: 0, zero: 0, play: 0, acc: 0 }); S3.R.reseed(6); }
reset3();
function run3(nSlots) {
  const p = S3.lam * DT, W = Math.round(S3.tau / DT);
  for (let i = 0; i < nSlots; i++) {
    if (S3.R.u() < p) { S3.cur++; S3.arr.push(S3.slot * DT); }
    S3.slot++;
    if (S3.slot % W === 0) {
      const k = S3.cur; S3.hist[k] = (S3.hist[k] || 0) + 1; S3.nW++; S3.sum += k; S3.sq += k * k; if (k === 0) S3.zero++;
      S3.wins.push([S3.slot * DT - S3.tau, k]); S3.cur = 0;
    }
  }
  const now = S3.slot * DT, t0 = Math.max(0, now - 10 * S3.tau);
  while (S3.arr.length && S3.arr[0] < t0 - S3.tau) S3.arr.shift();
  while (S3.wins.length && S3.wins[0][0] < t0 - S3.tau) S3.wins.shift();
}
// 시간 축 위 도착과 칸 / arrivals and windows on the time axis (top strip of a figure)
function drawWindows(ctx, c, L, R, y, t0, span, tau, now, arr, wins, cur, tickCol) {
  const X = t => L + (t - t0) / span * (R - L);
  const cs = Math.floor(now / tau + 1e-9) * tau;
  if (now > cs + 1e-9) alpha(ctx, 0.55, () => { ctx.fillStyle = c.wash; ctx.fillRect(X(cs), y - 30, X(now) - X(cs), 34); });
  for (let b = Math.ceil(t0 / tau - 1e-9) * tau; b <= t0 + span + 1e-9; b += tau) line(ctx, [[X(b), y - 32], [X(b), y + 5]], c.line, 1.2, [3, 3]);
  timeAxis(ctx, L, R + 8, y, c);
  arr.forEach(t => { if (t >= t0 && t <= now) line(ctx, [[X(t), y - 20], [X(t), y]], tickCol, 2); });
  wins.forEach(([s, k]) => { if (s >= t0 - 1e-9) txt(ctx, String(k), X(s + tau / 2), y - 36, { color: c.ink, size: 11.5, align: "center", mono: true, w: "600" }); });
  if (now > cs + 1e-9) txt(ctx, String(cur), X((cs + now) / 2), y - 36, { color: c.muted, size: 11, align: "center", mono: true });
  if (now > t0) line(ctx, [[X(now), y - 30], [X(now), y + 6]], c.muted, 1);
  return X;
}
const F3 = fig("cv3", w => H(w, 0.66, 370, 470), (ctx, w, h, c) => {
  const L = 66, R = w - 24, yA = 66, span = 10 * S3.tau, now = S3.slot * DT, t0 = Math.max(0, now - span);
  txt(ctx, tr(`시간 축 (최근 구간 10개, 구간 길이 τ = ${S3.tau} ms)`, `time axis (last 10 windows, τ = ${S3.tau} ms each)`), 12, 14, { color: c.ink, size: 12, w: "600" });
  const X = drawWindows(ctx, c, L, R, yA, t0, span, S3.tau, now, S3.arr, S3.wins, S3.cur, c.miss);
  txt(ctx, fx(t0, 1), L, yA + 16, { color: c.muted, size: 10.5, mono: true, align: "center" });
  txt(ctx, `${fx(t0 + span, 1)} ms`, R, yA + 16, { color: c.muted, size: 10.5, mono: true, align: "right" });
  txt(ctx, tr("도착", "arrivals"), 12, yA - 6, { color: c.miss, size: 11, w: "600" });
  const lt = S3.lam * S3.tau, D = Dist.poisson(lt), kmax = Math.max(6, Math.ceil(lt + 4 * Math.sqrt(lt) + 2));
  const xs = range(0, kmax), pp = xs.map(k => D.pmf(k)), obs = xs.map(k => (S3.nW ? (S3.hist[k] || 0) / S3.nW : 0));
  const ymax = Math.max(...pp, ...obs) * 1.22, top = yA + 50;
  const P = new Plot(ctx, c, { l: 58, t: top, w: w - 58 - 16, h: h - top - 42 }, [-0.7, kmax + 0.7], [0, ymax]);
  P.axes({ xt: iTicks(0, kmax, 12), yt: niceTicks(0, ymax, 4), xlabel: tr("구간 하나의 개수 k", "count in one window, k"), ylabel: tr("상대 빈도 / 확률", "relative frequency / probability") });
  P.bars(xs, obs, { color: "miss", w: 0.62, alpha: 0.7 });
  xs.forEach((k, i) => dot(ctx, P.X(k), P.Y(pp[i]), 4.5, c.sig));
  P.legend([["sig", `Poisson(λτ = ${fx(lt, 2)})`], ["miss", tr(`simulation (구간 ${nfmt(S3.nW)}개)`, `simulation (${nfmt(S3.nW)} windows)`)]], { w: 214 });
});
function read3() {
  const lt = S3.lam * S3.tau;
  if (!S3.nW) { $("r3").textContent = tr("아직 끝난 구간이 없습니다. '▶ 재생'을 누르세요.", "No finished windows yet. Press '▶ Play'."); return; }
  const m = S3.sum / S3.nW, v = S3.nW > 1 ? (S3.sq - S3.nW * m * m) / (S3.nW - 1) : 0;
  readMix("r3", [tr(`구간 ${nfmt(S3.nW)}개: 평균 개수 ${fx(m, 3)} (이론 λτ = ${fx(lt, 2)}), sample variance ${fx(v, 3)} (이론 ${fx(lt, 2)}), 빈 구간 비율 ${fx(S3.zero / S3.nW, 4)} `,
    `${nfmt(S3.nW)} windows: mean count ${fx(m, 3)} (theory λτ = ${fx(lt, 2)}), sample variance ${fx(v, 3)} (theory ${fx(lt, 2)}), fraction of empty windows ${fx(S3.zero / S3.nW, 4)} `), { tex: `(e^{-\\lambda\\tau} = ${fxT(Math.exp(-lt), 4)})` }]);
}
bindRange("i3l", "o3l", v => fx(v, 1), v => { S3.lam = v; reset3(); read3(); F3.repaint(); });
bindSeg("i3t", v => { S3.tau = +v; reset3(); read3(); F3.repaint(); });
// 처음 몇 초는 천천히 (눈금이 보이게), 그다음 빨리 감기 / slow for the first seconds so the ticks can be followed, then fast-forward
anim({ play: "b3p", once: "b3o", reset: "b3r", target: "cv3",
  step: (dt, once) => {
    const W = Math.round(S3.tau / DT);
    if (once) { run3(100 * W); read3(); return true; }
    S3.play += dt; const sp = S3.play < 5 ? 1.2 : Math.min(40, 1.2 + (S3.play - 5) * 5);
    S3.acc += sp * dt * W; const n = Math.floor(S3.acc); S3.acc -= n; run3(n); read3();
    return S3.nW < 50000;
  },
  onReset: () => { reset3(); read3(); }, draw: () => F3.repaint() });
read3();

/* ---------- §4 유도 띠: 도착 사이 간격 / derivation strip: the gap ---------- */
fig("d4a", HS, (ctx, w, h, c) => {
  const L = 22, R = w - 18, y = Math.round(h * 0.56), X = t => L + t / 1.35 * (R - L - 10), t = 0.75, T = 1.08;
  alpha(ctx, 0.3, () => { ctx.fillStyle = c.ok; ctx.fillRect(X(0), y - 30, X(t) - X(0), 30); });
  timeAxis(ctx, L - 8, R + 4, y, c);
  line(ctx, [[X(0), y - 30], [X(0), y]], c.miss, 2.5); dot(ctx, X(0), y - 32, 4, c.miss);
  line(ctx, [[X(T), y - 30], [X(T), y]], c.miss, 2.5); dot(ctx, X(T), y - 32, 4, c.miss);
  line(ctx, [[X(t), y - 38], [X(t), y + 6]], c.fa, 1.6, [4, 3]);
  txt(ctx, "0", X(0), y + 16, { color: c.muted, size: 11, align: "center", mono: true }); txt(ctx, "t", X(t), y + 16, { color: c.fa, size: 12, align: "center", it: true, w: "700" });
  txt(ctx, tr("도착 0개", "no arrivals"), (X(0) + X(t)) / 2, y - 12, { color: c.ok, size: 11.5, align: "center", w: "700" });
  arrow(ctx, X(0), y + 30, X(T), y + 30, c.ink, 1.4, 7); arrow(ctx, X(T), y + 30, X(0), y + 30, c.ink, 1.4, 7);
  txt(ctx, "T > t", (X(0) + X(T)) / 2, y + 46, { color: c.ink, size: 12, align: "center", w: "700" });
});
fig("d4b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 56, h: h - 72 }, [0, 4], [0, 1.08]);
  P.axes({ xt: [0, 1, 2, 3, 4], yt: [0, 0.5, 1], xlabel: "t  (λ = 1)" });
  P.curve(x => Math.exp(-x), 0, 4, { color: "sig", dash: [5, 4] });
  P.curve(x => 1 - Math.exp(-x), 0, 4, { color: "sig", lw: 2.4 });
  txt(ctx, "F_T(t)", P.X(2.4), P.Y(1 - Math.exp(-2.4)) + 18, { color: c.sig, size: 12, w: "700" });
  txt(ctx, "P(T > t)", P.X(1.25), P.Y(Math.exp(-1.25)) - 8, { color: c.sig, size: 11.5 });
});
fig("d4c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 56, h: h - 72 }, [0, 4], [0, 1.08]);
  P.axes({ xt: [0, 1, 2, 3, 4], yt: [0, 0.5, 1], xlabel: "t  (λ = 1)" });
  P.area(x => Math.exp(-x), 1.2, 1.42, { color: "ok", alpha: 0.6 });
  P.curve(x => Math.exp(-x), 0, 4, { color: "sig", lw: 2.4 });
  txt(ctx, "f_T(t) dt", P.X(1.5), P.Y(Math.exp(-1.3)) - 10, { color: c.ok, size: 12, w: "700" });
  txt(ctx, "λ·exp(−λt)", P.X(2.2), P.Y(0.5), { color: c.sig, size: 11.5 });
});

/* ---------- §4 도착 사이 간격의 histogram (움직임) / histogram of gaps (animated) ---------- */
const S4 = { lam: 4, t: 0.5, R: rng(6) };
const GMAX = 30000;    // 간격을 칸 수로 센 배열 (δ = 0.001 ms) / gaps counted in slots
function reset4() { Object.assign(S4, { slot: 0, last: -1, arr: [], gaps: [], cnt: new Uint32Array(GMAX + 1), nG: 0, sumG: 0, play: 0, acc: 0 }); S4.R.reseed(6); }
reset4();
function run4(nSlots) {
  const p = S4.lam * DT;
  for (let i = 0; i < nSlots; i++) {
    if (S4.R.u() < p) {
      if (S4.last >= 0) { const g = S4.slot - S4.last; S4.cnt[Math.min(g, GMAX)]++; S4.nG++; S4.sumG += g * DT; S4.gaps.push([S4.last * DT, S4.slot * DT]); if (S4.gaps.length > 6) S4.gaps.shift(); }
      S4.last = S4.slot; S4.arr.push(S4.slot * DT);
    }
    S4.slot++;
  }
  const t0 = Math.max(0, S4.slot * DT - 12 / S4.lam);
  while (S4.arr.length && S4.arr[0] < t0) S4.arr.shift();
}
const xr4 = () => Math.max(6 / S4.lam, S4.t * 1.12);
const F4 = fig("cv4", w => H(w, 0.66, 370, 470), (ctx, w, h, c) => {
  const L = 66, R = w - 24, yA = 58, span = 12 / S4.lam, now = S4.slot * DT, t0 = Math.max(0, now - span), X = t => L + (t - t0) / span * (R - L);
  txt(ctx, tr("시간 축 (최근 도착과 간격)", "time axis (recent arrivals and gaps)"), 12, 14, { color: c.ink, size: 12, w: "600" });
  timeAxis(ctx, L, R + 8, yA, c);
  S4.arr.forEach(t => { if (t >= t0) line(ctx, [[X(t), yA - 20], [X(t), yA]], c.miss, 2); });
  S4.gaps.slice(-3).forEach(([a, b]) => { if (a >= t0) { const y = yA + 14; line(ctx, [[X(a), y], [X(b), y]], c.ink, 1.2); line(ctx, [[X(a), y - 4], [X(a), y + 4]], c.ink, 1.2); line(ctx, [[X(b), y - 4], [X(b), y + 4]], c.ink, 1.2); if (X(b) - X(a) > 34) txt(ctx, fx(b - a, 3), (X(a) + X(b)) / 2, y + 15, { color: c.ink, size: 10.5, align: "center", mono: true }); } });
  txt(ctx, `${fx(t0 + span, 2)} ms`, R, yA - 26, { color: c.muted, size: 10.5, mono: true, align: "right" });
  const xr = xr4(), nb = 40, bw = xr / nb, dens = new Array(nb).fill(0);
  if (S4.nG) { for (let g = 1; g <= GMAX; g++) { const v = S4.cnt[g]; if (!v) continue; const i = Math.floor(g * DT / bw); if (i < nb) dens[i] += v; } for (let i = 0; i < nb; i++) dens[i] /= S4.nG * bw; }
  const top = yA + 52, ymax = Math.max(S4.lam, ...dens) * 1.15;
  const P = new Plot(ctx, c, { l: 58, t: top, w: w - 58 - 16, h: h - top - 42 }, [0, xr], [0, ymax]);
  P.axes({ xt: niceTicks(0, xr, 6), yt: niceTicks(0, ymax, 4), xlabel: tr("간격 길이 t (ms)", "gap length t (ms)"), ylabel: tr("density (1/ms)", "density (1/ms)") });
  P.hist(Stat.edges(0, xr, nb), dens, { color: "miss", alpha: 0.6 });
  P.area(x => S4.lam * Math.exp(-S4.lam * x), S4.t, xr, { color: "ok", alpha: 0.3 });
  P.curve(x => S4.lam * Math.exp(-S4.lam * x), 0, xr, { color: "sig", lw: 2.4 });
  P.vline(S4.t, { color: "fa", dash: [5, 4] }); txt(ctx, "t", P.X(S4.t) - 4, P.Y(ymax * 0.97), { color: c.fa, size: 12.5, w: "700", it: true, halo: c.bg, align: "right" });
  P.vline(1 / S4.lam, { color: "vio", dash: [2, 3], lw: 1.6 }); P.label(1 / S4.lam, ymax * 0.9, tr(" 평균 1/λ", " mean 1/λ"), { color: "vio", size: 11 });
  P.legend([["sig", "λ·exp(−λt)"], ["miss", tr(`simulation (${nfmt(S4.nG)}개)`, `simulation (${nfmt(S4.nG)} gaps)`)], ["ok", "P(T > t)"]], { w: 190 });
});
function read4() {
  const L = S4.lam, sv = Math.exp(-L * S4.t);
  if (!S4.nG) { readMix("r4", [tr(`아직 간격이 없습니다. 계산값: `, `No gaps yet. Computed: `), { tex: `P(T > ${fxT(S4.t, 2)}) = e^{-\\lambda t} = ${fxT(sv, 4)}` }, tr(`, 평균 1/λ = ${fx(1 / L, 4)} ms`, `, mean 1/λ = ${fx(1 / L, 4)} ms`)]); return; }
  let over = 0; const gs = Math.floor(S4.t / DT + 1e-9);
  for (let g = gs + 1; g <= GMAX; g++) over += S4.cnt[g];
  readMix("r4", [tr(`${nfmt(S4.nG)}개 간격: 평균 ${fx(S4.sumG / S4.nG, 4)} ms (이론 1/λ = ${fx(1 / L, 4)}), t = ${fx(S4.t, 2)}보다 긴 간격의 비율 ${fx(over / S4.nG, 4)} `,
    `${nfmt(S4.nG)} gaps: mean ${fx(S4.sumG / S4.nG, 4)} ms (theory 1/λ = ${fx(1 / L, 4)}), fraction longer than t = ${fx(S4.t, 2)}: ${fx(over / S4.nG, 4)} `), { tex: `(e^{-\\lambda t} = ${fxT(sv, 4)})` }]);
}
bindRange("i4l", "o4l", v => fx(v, 1), v => { S4.lam = v; reset4(); read4(); F4.repaint(); });
bindRange("i4t", "o4t", v => fx(v, 2), v => { S4.t = v; read4(); F4.repaint(); });
anim({ play: "b4p", once: "b4o", reset: "b4r", target: "cv4",
  step: (dt, once) => {
    if (once) { const goal = S4.nG + 500; let guard = 0; while (S4.nG < goal && guard++ < 4000) run4(250); read4(); return true; }
    S4.play += dt; const sp = S4.play < 5 ? 2.5 : Math.min(150, 2.5 + (S4.play - 5) * 15);   // 초당 간격 수 / gaps per second
    S4.acc += sp / S4.lam * dt / DT; const n = Math.floor(S4.acc); S4.acc -= n; run4(n); read4();
    return S4.nG < 200000;
  },
  onReset: () => { reset4(); read4(); }, draw: () => F4.repaint() });
read4();

/* ---------- §5 유도 띠: thinning / derivation strip ---------- */
const KEEP5 = [1, 0, 1, 1, 0, 1, 0, 1];
function keepMark(ctx, c, x, y, keep) {
  if (keep) dot(ctx, x, y, 5, c.ok);
  else { line(ctx, [[x - 4.5, y - 4.5], [x + 4.5, y + 4.5]], c.fa, 2.2); line(ctx, [[x - 4.5, y + 4.5], [x + 4.5, y - 4.5]], c.fa, 2.2); }
}
fig("d5a", HS, (ctx, w, h, c) => {
  const L = 22, R = w - 18, y = Math.round(h * 0.6), ts = [0.06, 0.15, 0.27, 0.36, 0.52, 0.63, 0.78, 0.9];
  timeAxis(ctx, L - 8, R + 4, y, c);
  ts.forEach((t, i) => { const x = L + t * (R - L); line(ctx, [[x, y - 22], [x, y]], c.ink, 2); keepMark(ctx, c, x, y - 32, KEEP5[i]); });
  txt(ctx, "N = 8", L, y + 22, { color: c.ink, size: 12, w: "700" });
  txt(ctx, tr("남김 K = 5", "kept K = 5"), R, y + 22, { color: c.ok, size: 12, w: "700", align: "right" });
});
fig("d5b", HS, (ctx, w, h, c) => {
  const pat = [1, 0, 1, 1, 0, 1], cx0 = w / 2 - 2.5 * 26;
  pat.forEach((k, i) => keepMark(ctx, c, cx0 + i * 26, 50, k));
  txt(ctx, tr("n = 6 중 K = 4", "K = 4 of n = 6"), w / 2, 74, { color: c.ink, size: 11.5, align: "center" });
  const B = Dist.binom(6, 0.6), xs = range(0, 6);
  const P = new Plot(ctx, c, { l: 36, t: 90, w: w - 50, h: h - 90 - 28 }, [-0.7, 6.7], [0, 0.36]);
  P.axes({ xt: xs, yt: [0, 0.3], xlabel: "k" });
  P.bars(xs, xs.map(k => B.pmf(k)), { color: x => (x === 4 ? c.ok : c.sig), w: 0.7, alpha: 0.8 });
  txt(ctx, "Bin(6, 0.6)", P.b.l + 4, P.b.t + 10, { color: c.sig, size: 11, halo: c.bg });
});
fig("d5c", HS, (ctx, w, h, c) => {
  const A = Dist.poisson(5), K = Dist.poisson(3), xs = range(0, 11);
  const P = new Plot(ctx, c, { l: 40, t: 40, w: w - 54, h: h - 72 }, [-0.7, 11.7], [0, 0.26]);
  P.axes({ xt: [0, 2, 4, 6, 8, 10], yt: [0, 0.1, 0.2], xlabel: "k" });
  P.bars(xs, xs.map(k => A.pmf(k)), { color: "muted", w: 0.75, alpha: 0.25, stroke: "muted" });
  P.bars(xs, xs.map(k => K.pmf(k)), { color: "ok", w: 0.45, alpha: 0.85 });
  txt(ctx, "Pois(λ = 5)", P.b.l + P.b.w, P.b.t + 2, { color: c.muted, size: 11, align: "right" });
  txt(ctx, "Pois(pλ = 3)", P.b.l + P.b.w, P.b.t + 18, { color: c.ok, size: 11, align: "right", w: "700" });
});

/* ---------- §5 superposition과 thinning (움직임) / superposition and thinning (animated) ---------- */
const S5 = { mode: "merge", l1: 3, l2: 5, p: 0.9, R: rng(5) };
function reset5() { Object.assign(S5, { slot: 0, a1: [], a2: [], kept: [], drop: [], wins: [], cur: 0, hist: [], nW: 0, sum: 0, sq: 0, n1: 0, nAll: 0, dsum: 0, dcur: 0, play: 0, acc: 0 }); S5.R.reseed(5); }
reset5();
function run5(nSlots) {
  const p1 = S5.l1 * DT, p2 = S5.l2 * DT, W = Math.round(1 / DT);
  for (let i = 0; i < nSlots; i++) {
    const t = S5.slot * DT, hits = [];
    if (S5.R.u() < p1) { S5.a1.push(t); hits.push(1); }
    if (S5.R.u() < p2) { S5.a2.push(t); hits.push(2); }
    hits.forEach(s => {
      S5.nAll++; if (s === 1) S5.n1++;
      if (S5.mode === "merge") S5.cur++;
      else if (S5.R.u() < S5.p) { S5.kept.push(t); S5.cur++; } else { S5.drop.push(t); S5.dcur++; }
    });
    S5.slot++;
    if (S5.slot % W === 0) {
      const k = S5.cur; S5.hist[k] = (S5.hist[k] || 0) + 1; S5.nW++; S5.sum += k; S5.sq += k * k; S5.dsum += S5.dcur;
      S5.wins.push([S5.slot * DT - 1, k]); S5.cur = 0; S5.dcur = 0;
    }
  }
  const t0 = Math.max(0, S5.slot * DT - 4) - 1;
  ["a1", "a2", "kept", "drop"].forEach(key => { const a = S5[key]; while (a.length && a[0] < t0) a.shift(); });
  while (S5.wins.length && S5.wins[0][0] < t0) S5.wins.shift();
}
function tri(ctx, x, y, col) { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 4.5, y + 3); ctx.lineTo(x - 4.5, y + 3); ctx.closePath(); ctx.fill(); ctx.restore(); }
const F5 = fig("cv5", w => H(w, 0.78, 430, 540), (ctx, w, h, c) => {
  const narrow = w < 520, L = narrow ? 70 : 118, R = w - 22, span = 4, now = S5.slot * DT, t0 = Math.max(0, now - span), X = t => L + (t - t0) / span * (R - L);
  const rows = S5.mode === "merge"
    ? [[narrow ? "1 (λ₁)" : "stream 1 (λ₁)", "1"], [narrow ? "2 (λ₂)" : "stream 2 (λ₂)", "2"], [narrow ? tr("합침", "merged") : tr("합친 stream", "merged"), "m"]]
    : [[narrow ? tr("합침", "merged") : tr("합친 stream", "merged"), "m0"], [narrow ? tr("남김", "kept") : tr("남김 (p)", "kept (p)"), "k"], [narrow ? tr("버림", "dropped") : tr("버림 (1 − p)", "dropped (1 − p)"), "d"]];
  const y0 = 34, gap = 40;
  for (let b = Math.ceil(t0 - 1e-9); b <= t0 + span + 1e-9; b += 1) line(ctx, [[X(b), y0 - 22], [X(b), y0 + 2 * gap + 6]], c.line, 1.1, [3, 3]);
  rows.forEach(([lab, key], r) => {
    const y = y0 + r * gap;
    txt(ctx, lab, 10, y - 4, { color: c.ink, size: narrow ? 10.5 : 11.5, w: "600" });
    line(ctx, [[L, y], [R, y]], c.muted, 1);
    const draw1 = (t, col, shape) => { if (t < t0 || t > now) return; const x = X(t); line(ctx, [[x, y - 16], [x, y]], col, 1.8); if (shape === "tri") tri(ctx, x, y - 19, col); else if (shape === "dot") dot(ctx, x, y - 19, 3.4, col); };
    if (key === "1") S5.a1.forEach(t => draw1(t, c.miss, "tri"));
    if (key === "2") S5.a2.forEach(t => draw1(t, c.ok, "dot"));
    if (key === "m") { S5.a1.forEach(t => draw1(t, c.miss, "tri")); S5.a2.forEach(t => draw1(t, c.ok, "dot")); }
    if (key === "m0") { S5.a1.forEach(t => draw1(t, c.ink)); S5.a2.forEach(t => draw1(t, c.ink)); }
    if (key === "k") S5.kept.forEach(t => draw1(t, c.ok, "dot"));
    if (key === "d") S5.drop.forEach(t => { if (t >= t0 && t <= now) keepMark(ctx, c, X(t), y - 10, 0); });
  });
  const yr = y0 + 2 * gap;
  S5.wins.forEach(([s, k]) => { if (s >= t0 - 1e-9) txt(ctx, String(k), X(s + 0.5), yr + 18, { color: c.ink, size: 11.5, align: "center", mono: true, w: "600" }); });
  txt(ctx, tr("1 ms마다 개수 →", "count per ms →"), 10, yr + 18, { color: c.muted, size: 10.5 });
  const lt = S5.mode === "merge" ? S5.l1 + S5.l2 : S5.p * (S5.l1 + S5.l2), D = Dist.poisson(lt), kmax = Math.max(6, Math.ceil(lt + 4 * Math.sqrt(lt) + 2));
  const xs = range(0, kmax), pp = xs.map(k => D.pmf(k)), obs = xs.map(k => (S5.nW ? (S5.hist[k] || 0) / S5.nW : 0));
  const ymax = Math.max(...pp, ...obs) * 1.22, top = yr + 46;
  const P = new Plot(ctx, c, { l: 58, t: top, w: w - 58 - 16, h: h - top - 42 }, [-0.7, kmax + 0.7], [0, ymax]);
  P.axes({ xt: iTicks(0, kmax, 12), yt: niceTicks(0, ymax, 4), xlabel: S5.mode === "merge" ? tr("합친 stream의 1 ms 개수", "merged count per ms") : tr("남긴 stream의 1 ms 개수", "kept count per ms"), ylabel: tr("상대 빈도 / 확률", "relative frequency / probability") });
  P.bars(xs, obs, { color: "miss", w: 0.62, alpha: 0.7 });
  xs.forEach((k, i) => dot(ctx, P.X(k), P.Y(pp[i]), 4.5, c.sig));
  P.legend([["sig", `Poisson(${fx(lt, 2)})`], ["miss", tr(`simulation (${nfmt(S5.nW)} ms)`, `simulation (${nfmt(S5.nW)} ms)`)]], { w: 190 });
});
function read5() {
  const L = S5.l1 + S5.l2;
  if (!S5.nW) { $("r5").textContent = tr("아직 끝난 1 ms가 없습니다. '▶ 재생'을 누르세요.", "No finished millisecond yet. Press '▶ Play'."); return; }
  const m = S5.sum / S5.nW, v = S5.nW > 1 ? (S5.sq - S5.nW * m * m) / (S5.nW - 1) : 0;
  if (S5.mode === "merge") {
    readMix("r5", [tr(`${nfmt(S5.nW)} ms: 합친 개수 평균 ${fx(m, 3)}, variance ${fx(v, 3)} (이론 둘 다 λ₁ + λ₂ = ${fx(L, 1)}). 합친 도착 중 stream 1의 비율 ${fx(S5.nAll ? S5.n1 / S5.nAll : 0, 4)} `,
      `${nfmt(S5.nW)} ms: merged count mean ${fx(m, 3)}, variance ${fx(v, 3)} (both λ₁ + λ₂ = ${fx(L, 1)} in theory). Share of merged arrivals from stream 1: ${fx(S5.nAll ? S5.n1 / S5.nAll : 0, 4)} `), { tex: `(\\lambda_1/(\\lambda_1+\\lambda_2) = ${fxT(S5.l1 / L, 4)})` }]);
  } else {
    readMix("r5", [tr(`${nfmt(S5.nW)} ms: 남긴 개수 평균 ${fx(m, 3)}, variance ${fx(v, 3)} (이론 둘 다 p(λ₁ + λ₂) = ${fx(S5.p * L, 2)}). 버린 개수 평균 ${fx(S5.dsum / S5.nW, 3)} `,
      `${nfmt(S5.nW)} ms: kept count mean ${fx(m, 3)}, variance ${fx(v, 3)} (both p(λ₁ + λ₂) = ${fx(S5.p * L, 2)} in theory). Dropped count mean ${fx(S5.dsum / S5.nW, 3)} `), { tex: `((1-p)(\\lambda_1+\\lambda_2) = ${fxT((1 - S5.p) * L, 2)})` }]);
  }
}
function setMode5() { $("i5p").disabled = S5.mode === "merge"; }
bindSeg("i5m", v => { S5.mode = v; setMode5(); reset5(); read5(); F5.repaint(); });
bindRange("i5a", "o5a", v => fx(v, 1), v => { S5.l1 = v; reset5(); read5(); F5.repaint(); });
bindRange("i5b", "o5b", v => fx(v, 1), v => { S5.l2 = v; reset5(); read5(); F5.repaint(); });
bindRange("i5p", "o5p", v => fx(v, 2), v => { S5.p = v; reset5(); read5(); F5.repaint(); });
anim({ play: "b5p", reset: "b5r", target: "cv5",
  step: dt => {
    S5.play += dt; const sp = S5.play < 5 ? 0.8 : Math.min(30, 0.8 + (S5.play - 5) * 4);   // 초당 ms 수 / simulated ms per second
    S5.acc += sp * dt / DT; const n = Math.floor(S5.acc); S5.acc -= n; run5(n); read5();
    return S5.nW < 40000;
  },
  onReset: () => { reset5(); read5(); }, draw: () => F5.repaint() });
setMode5(); read5();

/* ---------- §6 shot noise: 칸마다 photon 수 (움직임) / photon counts per bin (animated) ---------- */
const S6 = { v: 2, R: rng(16), bins: [], n: 0, s: 0, q: 0, t: 0 };
const lam6 = () => Math.pow(10, S6.v);
function fill6() {
  S6.R.reseed(16); S6.bins = []; S6.n = 0; S6.s = 0; S6.q = 0;
  for (let i = 0; i < 40; i++) push6();
}
function push6() { const x = poisX(S6.R, lam6()); S6.bins.push(x); if (S6.bins.length > 40) S6.bins.shift(); S6.n++; S6.s += x; S6.q += x * x; }
const F6 = fig("cv6", w => (w >= 640 ? H(w, 0.42, 300, 360) : H(w, 1.15, 520, 640)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 26, 300), lam = lam6(), sd = Math.sqrt(lam);
  // 왼쪽: 칸마다 센 수 / left: counts per bin
  const b0 = Pn[0], ymax = Math.max(lam + 4 * sd + 1, ...S6.bins) * 1.08;
  const P = new Plot(ctx, c, { l: b0.x + 58, t: b0.y + 26, w: b0.w - 70, h: b0.h - 66 }, [0.3, 40.7], [0, ymax]);
  alpha(ctx, 1, () => { ctx.fillStyle = c.sigwash; ctx.fillRect(P.b.l, P.Y(lam + sd), P.b.w, P.Y(Math.max(0, lam - sd)) - P.Y(lam + sd)); });
  P.axes({ xt: [1, 10, 20, 30, 40], yt: niceTicks(0, ymax, 4), xlabel: tr("gate (시간 순서)", "gate (in time order)"), ylabel: tr("센 photon 수", "photons counted") });
  P.bars(range(1, 40), S6.bins, { color: "miss", w: 0.7, alpha: 0.75 });
  P.hline(lam + sd, { color: "sig", dash: [4, 3], lw: 1.2 }); P.hline(Math.max(0, lam - sd), { color: "sig", dash: [4, 3], lw: 1.2 });
  P.hline(lam, { color: "vio", dash: [], lw: 2 });
  txt(ctx, `λ ± √λ = ${lamStr(lam)} ± ${lamStr(sd)}`, P.b.l + P.b.w - 4, P.b.t + 13, { color: c.sig, size: 11.5, align: "right", w: "600", halo: c.bg });
  // 오른쪽: log–log의 σ/μ / right: σ/μ on log–log axes
  const b1 = Pn[1], Q = new Plot(ctx, c, { l: b1.x + 58, t: b1.y + 26, w: b1.w - 72, h: b1.h - 66 }, [-0.1, 4.1], [-2.3, 0.25]);
  Q.axes({ xt: [[0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10⁴"]], yt: [[0, "1"], [-1, "0.1"], [-2, "0.01"]], xlabel: tr("λ (log 눈금)", "λ (log scale)"), ylabel: "σ/μ (log)" });
  Q.curve(x => -x / 2, 0, 4, { color: "sig", lw: 2.2 });
  Q.label(0.35, -0.42, "1/√λ", { color: "sig", size: 12, w: "700" });
  dot(ctx, Q.X(S6.v), Q.Y(-S6.v / 2), 6, c.sig);
  if (S6.n > 2) { const m = S6.s / S6.n, s2 = (S6.q - S6.n * m * m) / (S6.n - 1); if (m > 0 && s2 > 0) dot(ctx, Q.X(S6.v), Q.Y(clamp(Math.log10(Math.sqrt(s2) / m), -2.3, 0.25)), 4.5, c.miss, c.bg); }
  Q.legend([["sig", tr("이론 1/√λ", "theory 1/√λ")], ["miss", tr("simulation σ̂/μ̂", "simulation σ̂/μ̂")]], { w: 150 });
});
function read6() {
  const lam = lam6(), sd = Math.sqrt(lam), m = S6.s / S6.n, s2 = S6.n > 1 ? (S6.q - S6.n * m * m) / (S6.n - 1) : 0;
  const sh = Math.sqrt(Math.max(0, s2));
  readMix("r6", [{ tex: `\\lambda = ${texNum(lamStr(lam))}` }, `: σ = √λ = ${lamStr(sd)}, σ/μ = 1/√λ = ${fx(1 / sd, 4)} (${fx(100 / sd, 2)}%), SNR = λ = ${lamStr(lam)} (${fx(10 * S6.v, 1)} dB)`, { br: true },
    tr(`simulation, gate ${nfmt(S6.n)}개: 평균 ${lamStr(m)}, σ̂ = ${lamStr(sh)}, σ̂/μ̂ = ${fx(sh / m, 4)}`, `simulation, ${nfmt(S6.n)} gates: mean ${lamStr(m)}, σ̂ = ${lamStr(sh)}, σ̂/μ̂ = ${fx(sh / m, 4)}`)]);
}
bindRange("i6l", "o6l", v => lamStr(Math.pow(10, v)), v => { S6.v = v; fill6(); read6(); F6.repaint(); });
anim({ play: "b6p", reset: "b6r", target: "cv6",
  step: dt => { S6.t += dt; while (S6.t > 0.08) { S6.t -= 0.08; push6(); } read6(); return S6.n < 20000; },
  onReset: () => { fill6(); read6(); }, draw: () => F6.repaint() });
fill6(); read6();

/* ---------- §7 router 용량: Poisson tail / router capacity: the Poisson tail ---------- */
const S7 = { lam: 5, c: 10 };
const tail7 = (c, lam) => (c < 0 ? 1 : Num.gammaP(c + 1, lam));     // P(N > c) = P(c + 1, λ) (불완전 감마 / incomplete gamma)
function cstar7(lam) { let c = 0; while (tail7(c, lam) > 1e-3) c++; return c; }
const lims7 = lam => ({ lo: Math.max(0, Math.floor(lam - 4.5 * Math.sqrt(lam))), hi: Math.ceil(lam + 8 * Math.sqrt(lam) + 6) });
const F7 = fig("cv7", w => (w >= 640 ? H(w, 0.42, 300, 360) : H(w, 1.15, 520, 640)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 26, 300), lam = S7.lam, D = Dist.poisson(lam), { lo, hi } = lims7(lam), cs = cstar7(lam);
  const b0 = Pn[0], kmax = Math.max(S7.c + 3, Math.ceil(lam + 6 * Math.sqrt(lam) + 3)), xs = range(lo, kmax), ps = xs.map(k => D.pmf(k)), ymax = Math.max(...ps) * 1.25;
  const P = new Plot(ctx, c, { l: b0.x + 58, t: b0.y + 26, w: b0.w - 70, h: b0.h - 66 }, [lo - 0.7, kmax + 0.7], [0, ymax]);
  P.axes({ xt: iTicks(lo, kmax, 7), yt: niceTicks(0, ymax, 4), xlabel: tr("1 ms의 도착 수 N", "arrivals in 1 ms, N"), ylabel: "p_N(k)" });
  P.bars(xs, ps, { color: x => (x > S7.c ? c.fa : c.sig), w: lam >= 200 ? 0.9 : 0.72, alpha: 0.82 });
  P.vline(S7.c + 0.5, { color: "fa", dash: [5, 4] });
  txt(ctx, ` c = ${S7.c}`, P.X(S7.c + 0.5) + 2, P.Y(ymax * 0.62), { color: c.fa, size: 12, w: "700", halo: c.bg });
  P.legend([["sig", tr("받음 (k ≤ c)", "accepted (k ≤ c)")], ["fa", tr("넘침 (k > c)", "overflow (k > c)")]], { w: 150 });
  // 오른쪽: log 눈금의 tail / right: the tail on a log scale
  const b1 = Pn[1], Q = new Plot(ctx, c, { l: b1.x + 58, t: b1.y + 26, w: b1.w - 72, h: b1.h - 66 }, [lo - 0.5, hi + 0.5], [-8.2, 0.3]);
  Q.axes({ xt: iTicks(lo, hi, 6), yt: [[0, "1"], [-2, "10⁻²"], [-4, "10⁻⁴"], [-6, "10⁻⁶"], [-8, "10⁻⁸"]], xlabel: "c", ylabel: "P(N > c)" });
  Q.hline(-3, { color: "fa", dash: [6, 4], lw: 1.4 }); Q.label(hi, -3, "10⁻³ ", { color: "fa", size: 11, align: "right", dy: -5 });
  const pts = range(lo, hi).map(k => [k, Math.log10(Math.max(1e-300, tail7(k, lam)))]).filter(p => p[1] >= -8.2);
  Q.pts(pts, { color: "sig", r: lam >= 200 ? 1.6 : 2.6, alpha: 0.9 });
  const yc = Math.log10(Math.max(1e-300, tail7(S7.c, lam)));
  if (yc >= -8.2) { dot(ctx, Q.X(S7.c), Q.Y(yc), 7, null, c.fa); }
  const ys = Math.log10(tail7(cs, lam)); dot(ctx, Q.X(cs), Q.Y(ys), 4.5, c.ok);
  txt(ctx, `c* = ${cs} `, Q.X(cs) - 8, Q.Y(ys) + 18, { color: c.ok, size: 11.5, w: "700", align: "right", halo: c.bg });
});
function read7() {
  const lam = S7.lam, cs = cstar7(lam), t = tail7(S7.c, lam);
  readMix("r7", [{ tex: `P(N > ${S7.c}) = ${texP(t)}` }, tr(`   (λ = ${lam}, c = ${S7.c}, c/λ = ${fx(S7.c / lam, 2)})`, `   (λ = ${lam}, c = ${S7.c}, c/λ = ${fx(S7.c / lam, 2)})`), { br: true },
    tr(`10⁻³ 아래가 되는 가장 작은 c* = ${cs} (c*/λ = ${fx(cs / lam, 2)}, 평균보다 ${fx((cs - lam) / Math.sqrt(lam), 2)}σ 위)`, `smallest c below 10⁻³: c* = ${cs} (c*/λ = ${fx(cs / lam, 2)}, ${fx((cs - lam) / Math.sqrt(lam), 2)}σ above the mean)`)]);
}
function setRange7() { const el = $("i7c"), { lo, hi } = lims7(S7.lam); el.min = lo; el.max = hi; S7.c = clamp(S7.c, lo, hi); el.value = S7.c; $("o7c").textContent = S7.c; }
bindSeg("i7l", v => { S7.lam = +v; S7.c = Math.ceil(S7.lam + 2 * Math.sqrt(S7.lam)); setRange7(); read7(); F7.repaint(); });
bindRange("i7c", "o7c", v => String(v), v => { S7.c = v; read7(); F7.repaint(); });
setRange7(); read7();

/* ---------- §8 k번째 도착 시각: Erlang (움직임) / the k-th arrival time: Erlang (animated) ---------- */
const S8 = { k: 3, lam: 2, t: 1.5, R: rng(8) };
const xmax8 = () => (S8.k + 4 * Math.sqrt(S8.k) + 2) / S8.lam;
const NB8 = 50;
function reset8() { Object.assign(S8, { bins: new Array(NB8).fill(0), n: 0, sum: 0, last: [], all: [] }); S8.R.reseed(8); }
reset8();
function run8(m) {
  const xr = xmax8(), bw = xr / NB8;
  for (let j = 0; j < m; j++) {
    let s = 0; const a = [];
    for (let i = 0; i < S8.k; i++) { s += S8.R.expo(S8.lam); a.push(s); }
    S8.last = a; S8.n++; S8.sum += s; S8.all.push(s);
    const b = Math.floor(s / bw); if (b < NB8) S8.bins[b]++;
  }
}
const F8 = fig("cv8", w => H(w, 0.64, 370, 460), (ctx, w, h, c) => {
  const xr = xmax8(), L = 58, R = w - 24, yA = 56, X = t => L + t / xr * (R - L);
  txt(ctx, tr("한 번 한 것: 간격 k개를 이어 붙임", "one run: k gaps strung together"), 12, 14, { color: c.ink, size: 12, w: "600" });
  timeAxis(ctx, L, R + 8, yA, c);
  line(ctx, [[X(S8.t), yA - 30], [X(S8.t), yA + 6]], c.fa, 1.4, [4, 3]);
  S8.last.forEach((t, i) => {
    if (t > xr) return; const x = X(t), last = i === S8.last.length - 1;
    if (last) { ctx.save(); ctx.fillStyle = c.vio; ctx.beginPath(); ctx.moveTo(x, yA - 30); ctx.lineTo(x + 6, yA - 22); ctx.lineTo(x, yA - 14); ctx.lineTo(x - 6, yA - 22); ctx.closePath(); ctx.fill(); ctx.restore(); line(ctx, [[x, yA - 14], [x, yA]], c.vio, 2); }
    else line(ctx, [[x, yA - 18], [x, yA]], c.miss, 2);
    if (!last && S8.k <= 6) txt(ctx, String(i + 1), x, yA - 22, { color: c.miss, size: 10.5, align: "center", mono: true });
  });
  if (S8.last.length) { const tk = S8.last[S8.last.length - 1]; if (tk <= xr) txt(ctx, `T_${S8.k} = ${fx(tk, 2)}`, X(tk) + 9, yA - 30, { color: c.vio, size: 11.5, w: "700", halo: c.bg }); }
  txt(ctx, "0", L, yA + 16, { color: c.muted, size: 10.5, mono: true, align: "center" });
  const nb = NB8, bw = xr / nb, dens = S8.bins.map(v => (S8.n ? v / (S8.n * bw) : 0)), G = Dist.gamma(S8.k, S8.lam);
  let pk = 0; for (let i = 0; i <= 200; i++) pk = Math.max(pk, G.pdf(xr * i / 200));
  const top = yA + 38, ymax = Math.max(pk, ...dens) * 1.18;
  const P = new Plot(ctx, c, { l: 58, t: top, w: w - 58 - 16, h: h - top - 42 }, [0, xr], [0, ymax]);
  P.axes({ xt: niceTicks(0, xr, 6), yt: niceTicks(0, ymax, 4), xlabel: tr("k번째 도착 시각 (μs)", "time of the k-th arrival (μs)"), ylabel: "density" });
  P.hist(Stat.edges(0, xr, nb), dens, { color: "miss", alpha: 0.6 });
  P.area(x => G.pdf(x), 0, S8.t, { color: "ok", alpha: 0.32 });
  P.curve(x => G.pdf(x), 0, xr, { color: "sig", lw: 2.4 });
  P.vline(S8.t, { color: "fa", dash: [5, 4] }); txt(ctx, "t", P.X(S8.t) - 4, P.Y(ymax * 0.97), { color: c.fa, size: 12.5, w: "700", it: true, halo: c.bg, align: "right" });
  P.vline(S8.k / S8.lam, { color: "vio", dash: [2, 3], lw: 1.6 }); P.label(S8.k / S8.lam, ymax * 0.93, tr(" 평균 k/λ", " mean k/λ"), { color: "vio", size: 11 });
  P.legend([["sig", `Erlang(k = ${S8.k}, λ = ${fx(S8.lam, 1)})`], ["miss", tr(`simulation (${nfmt(S8.n)}번)`, `simulation (${nfmt(S8.n)} runs)`)], ["ok", `P(T_k ≤ t)`]], { w: 200 });
});
function read8() {
  const k = S8.k, L = S8.lam, t = S8.t, pN = 1 - Dist.poisson(L * t).cdf(k - 1);
  const parts = [{ tex: `P(T_{${k}} \\le ${fxT(t, 2)}) = P(N(${fxT(t, 2)}) \\ge ${k}) = ${fxT(pN, 4)}` }, tr(`  (N(t) ~ Pois(λt = ${fx(L * t, 2)}))`, `  (N(t) ~ Pois(λt = ${fx(L * t, 2)}))`), { br: true }];
  if (S8.n) {
    let b = 0; S8.all.forEach(v => { if (v <= t) b++; });
    parts.push(tr(`simulation ${nfmt(S8.n)}번: `, `simulation, ${nfmt(S8.n)} runs: `), { tex: "T_k \\le t" }, tr(`인 비율 ${fx(b / S8.n, 4)}, 평균 ${fx(S8.sum / S8.n, 3)} (이론 k/λ = ${fx(k / L, 3)}), standard deviation 이론 √k/λ = ${fx(Math.sqrt(k) / L, 3)}`,
      ` in a fraction ${fx(b / S8.n, 4)} of runs; mean ${fx(S8.sum / S8.n, 3)} (theory k/λ = ${fx(k / L, 3)}); standard deviation in theory √k/λ = ${fx(Math.sqrt(k) / L, 3)}`));
  }
  else parts.push(tr(`평균 k/λ = ${fx(k / L, 3)}, standard deviation √k/λ = ${fx(Math.sqrt(k) / L, 3)}. '▶ 재생'으로 simulation.`, `mean k/λ = ${fx(k / L, 3)}, standard deviation √k/λ = ${fx(Math.sqrt(k) / L, 3)}. Press '▶ Play' to simulate.`));
  readMix("r8", parts);
}
function setT8() { const el = $("i8t"), mx = Math.floor(xmax8() * 20) / 20; el.max = mx; S8.t = Math.min(S8.t, mx); el.value = S8.t; $("o8t").textContent = fx(S8.t, 2); }
bindRange("i8k", "o8k", v => String(v), v => { S8.k = v; reset8(); setT8(); read8(); F8.repaint(); });
bindRange("i8l", "o8l", v => fx(v, 1), v => { S8.lam = v; reset8(); setT8(); read8(); F8.repaint(); });
bindRange("i8t", "o8t", v => fx(v, 2), v => { S8.t = v; read8(); F8.repaint(); });
anim({ play: "b8p", once: "b8o", reset: "b8r", target: "cv8",
  step: (dt, once) => { run8(once ? 500 : 6); read8(); return S8.n < 60000; },
  onReset: () => { reset8(); read8(); }, draw: () => F8.repaint() });
setT8(); read8();
