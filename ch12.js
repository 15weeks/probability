/* 12장 conditional expectation과 estimation: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 12, conditional expectation and estimation: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 (PDF, 이론 MSE, LMMSE 직선) = 파랑 (c.sig), simulation·측정값 = 주황 (c.miss), slice·참값·balance point = 초록 (c.ok),
   오차·residual·hard decision = 빨강 (c.fa), 평균·estimate (E[X | Y]) = 보라 (c.vio)
   theory (PDFs, theoretical MSE, the LMMSE line) blue, simulations and readings orange, the slice / true value / balance point green,
   errors, residuals and hard decisions red, means and estimates (E[X | Y]) violet
   이 file 안에서 만든 도구 (공유 library에는 없음): split2 (폭이 다른 두 칸), legend2 (배경 상자가 있는 범례, 위치 고르기), binomInv (평균이 작은 binomial random number), gpdf (Gaussian PDF)
   Helpers defined in this file (not in the shared library): split2 (two panels of unequal width), legend2 (legend with a background box and a chosen corner),
   binomInv (binomial random numbers with a small mean), gpdf (Gaussian PDF) */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const gpdf = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * 2.5066282746310002);
const tn = (v, d) => fx(v, d).replace("−", "-");
const eqs = v => (Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-9 ? "=" : "≈");  // 넷째 자리에서 정확하면 '=' / '=' when exact at 4 decimals                 // KaTeX에 넣는 숫자 (ASCII 빼기) / numbers inside KaTeX (ASCII minus)
// 두 칸: 넓으면 옆으로 (frac : 1 − frac), 좁으면 위아래 / two panels: side by side (frac : 1 − frac) when wide, stacked when narrow
function split2(w, h, frac, minW, gap = 22) {
  if (w >= minW) { const w0 = Math.round((w - gap) * frac); return [{ x: 0, y: 0, w: w0, h }, { x: w0 + gap, y: 0, w: w - w0 - gap, h }]; }
  const h0 = Math.round(h * frac); return [{ x: 0, y: 0, w, h: h0 }, { x: 0, y: h0, w, h: h - h0 }];
}
const inBox = (P, x, y) => !!P && x >= P.b.l - 4 && x <= P.b.l + P.b.w + 4 && y >= P.b.t - 8 && y <= P.b.t + P.b.h + 8;
// 범례: 배경 상자 + 견본 (box, line, dash, dot); corner = tl, tc, tr, bl, br / legend with a background box; swatches box, line, dash, dot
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
    else alpha(ctx, 0.8, () => { ctx.fillStyle = colr; ctx.fillRect(x + pad, yy, 12, 10); });
    txt(ctx, s, x + pad + 17, yy + 9.5, { color: c.ink, size });
  });
}

/* ---------- model 세 개 (그림 1, 5): 점 하나 = [받은 Y, 보낸 X] / the three models (figures 1, 5): one point = [received Y, sent X] ---------- */
const LEV4 = [-3, -1, 1, 3];
function pam4(y, s = 0.5) { let num = 0, den = 0; for (const x of LEV4) { const w = Math.exp(-((y - x) ** 2) / (2 * s * s)); num += x * w; den += w; } return num / den; }
const MOD = {
  bpsk: { yr: [-3.2, 3.2], xr: [-1.6, 1.6], lev: [-1, 1], s: 0.7, g: y => Math.tanh(y / 0.49),
    draw: R => { const x = R.u() < 0.5 ? -1 : 1; return [x + R.norm(0, 0.7), x]; } },
  gauss: { yr: [-4, 4], xr: [-3.2, 3.2], lev: null, s: 0.75, g: y => 0.64 * y,
    draw: R => { const x = R.norm(0, 1); return [x + R.norm(0, 0.75), x]; } },
  pam: { yr: [-5.2, 5.2], xr: [-4, 4], lev: LEV4, s: 0.5, g: y => pam4(y),
    draw: R => { const x = LEV4[R.int(0, 3)]; return [x + R.norm(0, 0.5), x]; } }
};
// 이론 MSE: MMSE = E[X²] − E[g(Y)²], LMMSE = σ_X²(1 − ρ²) / theoretical MSEs
function fyOf(m, y) { const M = MOD[m]; if (!M.lev) return gpdf(y, 0, 1.25); return M.lev.reduce((s, x) => s + gpdf(y, x, M.s), 0) / M.lev.length; }
const EX2 = { bpsk: 1, gauss: 1, pam: 5 };
const MM = {}, LM = { bpsk: { b: 1 / 1.49, mse: 0.49 / 1.49 }, gauss: { b: 0.64, mse: 0.36 }, pam: { b: 5 / 5.25, mse: 1.25 / 5.25 } };
Object.keys(MOD).forEach(m => { MM[m] = m === "gauss" ? 0.36 : EX2[m] - Num.integrate(y => MOD[m].g(y) ** 2 * fyOf(m, y), MOD[m].yr[0] - 3, MOD[m].yr[1] + 3, 4000); });

/* ---------- §1 slice의 평균 (움직임: 점이 계속 쌓인다) / §1 the mean of a slice (animated: points keep arriving) ---------- */
const S1 = { m: "bpsk", y0: 0.8, w: 0.3, R: rng(12), pts: [], P: null };
const SEED1 = { bpsk: 12, gauss: 13, pam: 14 }, YMAX1 = { bpsk: 3, gauss: 3.6, pam: 4.6 };
function reset1() { S1.R.reseed(SEED1[S1.m]); S1.pts = []; for (let i = 0; i < 600; i++) S1.pts.push(MOD[S1.m].draw(S1.R)); }
function slice1() { const a = S1.y0 - S1.w / 2, b = S1.y0 + S1.w / 2; return S1.pts.filter(p => p[0] >= a && p[0] <= b); }
// y에서 X의 conditional 확률 (이산 model) / conditional probabilities of X at y (discrete models)
function post1(y) { const M = MOD[S1.m]; const w = M.lev.map(x => Math.exp(-((y - x) ** 2) / (2 * M.s * M.s))), t = w.reduce((a, b) => a + b, 0); return w.map(v => v / t); }
const F1 = fig("cv1", w => (w >= 640 ? H(w, 0.5, 300, 420) : H(w, 1.35, 560, 740)), (ctx, w, h, c) => {
  const M = MOD[S1.m], [p0, p1] = split2(w, h, 0.68, 640), sl = slice1(), a = S1.y0 - S1.w / 2, b = S1.y0 + S1.w / 2, g0 = M.g(S1.y0);
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 70 }, M.yr, M.xr); S1.P = P;
  P.axes({ xt: niceTicks(M.yr[0], M.yr[1], 6), yt: M.lev || niceTicks(M.xr[0], M.xr[1], 6), xlabel: tr("받은 신호 Y", "received signal Y"), ylabel: tr("보낸 X", "sent X") });
  const xa = P.X(a), xb = P.X(b);
  P.clip(() => { alpha(ctx, 0.15, () => { ctx.fillStyle = c.ok; ctx.fillRect(xa, P.b.t, xb - xa, P.b.h); }); line(ctx, [[xa, P.b.t], [xa, P.b.t + P.b.h]], c.ok, 1); line(ctx, [[xb, P.b.t], [xb, P.b.t + P.b.h]], c.ok, 1); });
  P.pts(S1.pts.filter(p => p[0] < a || p[0] > b), { color: "miss", r: 1.7, alpha: 0.32 });
  P.pts(sl, { color: "ok", r: 2.4, alpha: 0.9 });
  P.curve(M.g, M.yr[0], M.yr[1], { color: "vio", lw: 2.6, n: 500 });
  ctx.save(); ctx.strokeStyle = c.vio; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(P.X(S1.y0), P.Y(g0), 9.5, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
  const mx = sl.length ? Stat.mean(sl.map(p => p[1])) : null;
  if (mx !== null) dot(ctx, P.X(S1.y0), P.Y(mx), 6, c.miss, c.ink);
  legend2(P, c, [["vio", tr("E[X | Y = y] (이론)", "E[X | Y = y] (theory)"), "line"], ["ok", tr("slice 안의 점", "points in the slice"), "dot"], ["miss", tr("slice 안 X의 평균 (큰 점)", "mean of X in the slice (big dot)"), "dot"]], "tl");
  // 오른쪽: slice 안 X의 histogram (가로 막대) / right: histogram of X inside the slice (horizontal bars)
  const Q = new Plot(ctx, c, { l: p1.x + 42, t: p1.y + 26, w: p1.w - 54, h: p1.h - 70 }, [0, 1.05], M.xr);
  const n = Math.max(1, sl.length);
  if (M.lev) {
    const pr = post1(S1.y0), cnt = M.lev.map(v => sl.filter(p => p[1] === v).length);
    Q.axes({ xt: [0, 0.5, 1], yt: M.lev, xlabel: tr("slice 안 비율", "fraction in the slice") });
    M.lev.forEach((v, i) => {
      const y = Q.Y(v), bh = Math.min(16, Q.b.h / 9);
      if (cnt[i]) alpha(ctx, 0.7, () => { ctx.fillStyle = c.miss; ctx.fillRect(Q.X(0), y - bh / 2, Q.X(cnt[i] / n) - Q.X(0), bh); });
      dot(ctx, Q.X(pr[i]), y, 5, c.sig);
    });
  } else {
    const ed = Stat.edges(-3.2, 3.2, 16), hc = Stat.hist(sl.map(p => p[1]), ed), dens = hc.map(v => v / (n * 0.4));
    Q.xr = [0, Math.max(gpdf(0, 0, 0.6), ...dens) * 1.08];
    Q.axes({ xt: niceTicks(0, Q.xr[1], 3), yt: niceTicks(M.xr[0], M.xr[1], 6), xlabel: "density" });
    dens.forEach((d, i) => { if (d > 0) alpha(ctx, 0.7, () => { ctx.fillStyle = c.miss; ctx.fillRect(Q.X(0), Q.Y(ed[i + 1]) + 0.5, Q.X(d) - Q.X(0), Q.Y(ed[i]) - Q.Y(ed[i + 1]) - 1); }); });
    const pts = []; for (let i = 0; i <= 160; i++) { const x = M.xr[0] + (M.xr[1] - M.xr[0]) * i / 160; pts.push([Q.X(gpdf(x, 0.64 * S1.y0, 0.6)), Q.Y(x)]); }
    Q.clip(() => line(ctx, pts, c.sig, 2));
  }
  if (mx !== null) Q.hline(mx, { color: "miss", dash: [5, 3], lw: 1.6 });
  Q.hline(g0, { color: "vio", dash: null, lw: 2 });
  txt(ctx, tr("slice 안 X의 distribution", "distribution of X in the slice"), Q.b.l, Q.b.t - 10, { color: c.ink, size: 12, w: "600" });
  legend2(Q, c, [["miss", tr("simulation", "simulation"), "box"], ["sig", tr("이론", "theory"), M.lev ? "dot" : "line"], ["vio", "E[X | Y = y]", "line"]], g0 >= 0 ? "br" : "tr", { size: 11 });
});
function read1() {
  const M = MOD[S1.m], sl = slice1(), g0 = M.g(S1.y0), mx = sl.length ? fx(Stat.mean(sl.map(p => p[1])), 3) : "—";
  let s = tr(`slice |Y − ${fx(S1.y0, 2)}| ≤ ${fx(S1.w / 2, 3)}: 점 ${sl.length}개, 그 X의 평균 ${mx}  ·  이론 E[X | Y = ${fx(S1.y0, 2)}] ${eqs(g0)} ${fx(g0, 4)}`,
    `slice |Y − ${fx(S1.y0, 2)}| ≤ ${fx(S1.w / 2, 3)}: ${sl.length} points, mean of their X ${mx}  ·  theory E[X | Y = ${fx(S1.y0, 2)}] ${eqs(g0)} ${fx(g0, 4)}`);
  if (S1.m === "bpsk") s += `\nP(X = 1 | Y = ${fx(S1.y0, 2)}) ${eqs(post1(S1.y0)[1])} ${fx(post1(S1.y0)[1], 4)}`;
  s += tr(`\n전체 점 ${S1.pts.length.toLocaleString()}개`, `\n${S1.pts.length.toLocaleString()} points in all`);
  $("r1").textContent = s;
}
function upd1() { read1(); F1.repaint(); }
dragOn(F1, (x, y) => (inBox(S1.P, x, y) ? 1 : null), (k, x) => {
  S1.y0 = clamp(Math.round(S1.P.ix(x) * 20) / 20, -YMAX1[S1.m], YMAX1[S1.m]); $("i1y").value = S1.y0; $("o1y").textContent = fx(S1.y0, 2); upd1();
});
bindSeg("i1m", v => {
  S1.m = v; const el = $("i1y"); el.min = -YMAX1[v]; el.max = YMAX1[v]; S1.y0 = clamp(S1.y0, -YMAX1[v], YMAX1[v]);
  el.value = S1.y0; $("o1y").textContent = fx(S1.y0, 2); reset1(); upd1();
});
bindRange("i1y", "o1y", v => fx(v, 2), v => { S1.y0 = v; upd1(); });
bindRange("i1w", "o1w", v => fx(v, 2), v => { S1.w = v; upd1(); });
anim({ play: "b1p", reset: "b1r", target: "cv1",
  step: () => { for (let i = 0; i < 12; i++) S1.pts.push(MOD[S1.m].draw(S1.R)); read1(); return S1.pts.length < 6000; },
  onReset: () => { reset1(); read1(); }, draw: () => F1.repaint() });
reset1(); upd1();

/* ---------- §2 길이가 random인 packet: tower property (움직임) / §2 packets of random length: the tower property (animated) ---------- */
const LS = [1000, 2000, 4000], PLS = [0.5, 0.3, 0.2];
// 평균이 작은 binomial: CDF를 거꾸로 (pk의 점화식) / binomial with a small mean by inverting the CDF (recursion on pk)
function binomInv(n, p, u) { let k = 0, pk = Math.pow(1 - p, n), F = pk; while (u > F && k < n) { pk *= (n - k) / (k + 1) * p / (1 - p); k++; F += pk; } return k; }
const S2 = { p: 1e-3, R: rng(2) };
function clear2() { Object.assign(S2, { n: 0, sx: 0, sg: 0, cnt: [0, 0, 0], sum: [0, 0, 0], rec: [] }); }
function pkt2(m) {
  for (let i = 0; i < m; i++) {
    const u = S2.R.u(), li = u < 0.5 ? 0 : u < 0.8 ? 1 : 2, x = binomInv(LS[li], S2.p, S2.R.u());
    S2.n++; S2.sx += x; S2.sg += S2.p * LS[li]; S2.cnt[li]++; S2.sum[li] += x;
    S2.rec.push([li, x, S2.R.u() - 0.5, S2.R.u() - 0.5]); if (S2.rec.length > 600) S2.rec.shift();
  }
}
const F2 = fig("cv2", w => (w >= 680 ? H(w, 0.46, 300, 400) : H(w, 1.2, 560, 720)), (ctx, w, h, c) => {
  const [p0, p1] = split2(w, h, 0.56, 680), p = S2.p, g = LS.map(L => p * L), EX = p * 1900;
  const ymax = Math.max(7, Math.ceil(g[2] + 3.4 * Math.sqrt(g[2]) + 1));
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 70 }, [-0.6, 2.6], [-0.6, ymax]);
  P.axes({ xt: [[0, "1000"], [1, "2000"], [2, "4000"]], yt: niceTicks(0, ymax, 5), xlabel: tr("packet 길이 L (bit)", "packet length L (bits)"), ylabel: tr("error 수 X", "number of errors X") });
  P.pts(S2.rec.map(r => [r[0] + r[2] * 0.5, r[1] + r[3] * 0.45]), { color: "miss", r: 2, alpha: 0.42 });
  g.forEach((v, i) => { P.seg(i - 0.34, v, i + 0.34, v, { color: "vio", lw: 4 }); txt(ctx, fx(v, 2), P.X(i + 0.37), P.Y(v) + 4, { color: c.vio, size: 11.5, w: "700", halo: c.bg }); });
  S2.cnt.forEach((k, i) => { if (k) P.seg(i - 0.2, S2.sum[i] / k, i + 0.2, S2.sum[i] / k, { color: "miss", lw: 2.6 }); });
  legend2(P, c, [["vio", "E[X | L = ℓ] = pℓ", "line"], ["miss", tr("packet (최근 600개), 길이별 평균", "packets (last 600), mean per length"), "dot"]], "tl");
  // 오른쪽: random variable E[X | L]의 PMF와 balance point / right: the PMF of the random variable E[X | L] and its balance point
  const xm = g[2] * 1.12 + 0.4;
  const Q = new Plot(ctx, c, { l: p1.x + 46, t: p1.y + 26, w: p1.w - 58, h: p1.h - 70 }, [0, xm], [0, 0.66]);
  Q.axes({ xt: niceTicks(0, xm, 5), yt: [0, 0.2, 0.4, 0.6], xlabel: tr("E[X | L]의 값", "value of E[X | L]"), ylabel: tr("확률", "probability") });
  Q.stems(g, PLS, { color: "vio", lw: 4, r: 5 });
  PLS.forEach((q, i) => txt(ctx, fx(q, 1), Q.X(g[i]), Q.Y(q) - 9, { color: c.vio, size: 11.5, align: "center", w: "700", halo: c.bg }));
  poly2(ctx, [[Q.X(EX), Q.Y(0) - 15], [Q.X(EX) - 8, Q.Y(0)], [Q.X(EX) + 8, Q.Y(0)]], c.ok, null);
  txt(ctx, `E[X] = ${fx(EX, 3)}`, Q.X(EX) - 11, Q.Y(0) - 4, { color: c.ok, size: 12, align: "right", w: "700", halo: c.bg });
  if (S2.n) Q.vline(S2.sx / S2.n, { color: "miss", dash: [5, 3], lw: 2 });
  legend2(Q, c, [["vio", tr("E[X | L]의 PMF", "PMF of E[X | L]"), "line"], ["ok", tr("balance point p·E[L]", "balance point p·E[L]"), "box"], ["miss", tr("모든 packet의 평균 X", "mean X over all packets"), "dash"]], "tr", { size: 11 });
});
function read2() {
  const p = S2.p, EX = p * 1900;
  const th = tr(`이론: E[X | L] = ${LS.map(L => fx(p * L, 2)).join(", ")} (확률 0.5, 0.3, 0.2), E[X] = p·E[L] ${eqs(EX)} ${fx(EX, 4)}`,
    `Theory: E[X | L] = ${LS.map(L => fx(p * L, 2)).join(", ")} (probabilities 0.5, 0.3, 0.2), E[X] = p·E[L] ${eqs(EX)} ${fx(EX, 4)}`);
  if (!S2.n) { $("r2").textContent = th + tr("\n아직 packet이 없습니다. '▶ 재생'을 누르세요.", "\nNo packets yet. Press '▶ Play'."); return; }
  $("r2").textContent = th + tr(`\npacket ${S2.n.toLocaleString()}개: packet당 평균 error 수 ${fx(S2.sx / S2.n, 3)}, 그 packet들의 E[X | L] 평균 ${fx(S2.sg / S2.n, 3)}`,
    `\n${S2.n.toLocaleString()} packets: mean errors per packet ${fx(S2.sx / S2.n, 3)}, mean of their E[X | L] ${fx(S2.sg / S2.n, 3)}`);
}
bindRange("i2p", "o2p", v => fx(v, 2), v => { S2.p = v * 1e-3; S2.R.reseed(2); clear2(); read2(); F2.repaint(); });
anim({ play: "b2p", once: "b2o", reset: "b2r", target: "cv2",
  step: (dt, once) => { pkt2(once ? 100 : 5); read2(); return S2.n < 100000; },
  onReset: () => { S2.R.reseed(2); clear2(); read2(); }, draw: () => F2.repaint() });
clear2(); read2();

/* ---------- §2 tower 유도 띠 / tower derivation strip ---------- */
const D2 = (() => { const R = rng(21), out = [[], [], []]; for (let i = 0; i < 3; i++) for (let k = 0; k < 24; k++) out[i].push([binomInv(LS[i], 1e-3, R.u()), R.u() - 0.5, R.u() - 0.5]); return out; })();
fig("d2a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 44, t: 46, w: w - 56, h: h - 76 }, [-0.6, 2.6], [-0.6, 9]);
  P.axes({ xt: [[0, "1000"], [1, "2000"], [2, "4000"]], yt: [0, 4, 8], grid: false });
  D2.forEach((col, i) => col.forEach(r => dot(ctx, P.X(i + r[1] * 0.5), P.Y(r[0] + r[2] * 0.4), 2, c.miss)));
  [1, 2, 4].forEach((v, i) => { P.seg(i - 0.34, v, i + 0.34, v, { color: "vio", lw: 3.5 }); txt(ctx, String(v), P.X(i), P.Y(v) - 7, { color: c.vio, size: 12.5, align: "center", w: "700", halo: c.bg }); });
  txt(ctx, "L", P.b.l + P.b.w, P.b.t + P.b.h + 28, { color: c.muted, size: 11, align: "right" });
});
fig("d2b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 44, t: 46, w: w - 56, h: h - 76 }, [-0.6, 2.6], [0, 0.62]);
  P.axes({ xt: [[0, "1000"], [1, "2000"], [2, "4000"]], yt: [0, 0.25, 0.5], grid: false });
  P.bars([0, 1, 2], PLS, { color: "sig", w: 0.5, alpha: 0.8 });
  PLS.forEach((v, i) => txt(ctx, fx(v, 1), P.X(i), P.Y(v) - 6, { color: c.sig, size: 12.5, align: "center", w: "700" }));
  txt(ctx, "P(L = ℓ)", w - 8, 26, { color: c.sig, size: 12, align: "right", w: "600" });
});
fig("d2c", HS, (ctx, w, h, c) => {
  const x0 = 26, x1 = w - 18, by = Math.round(h * 0.6), X = v => x0 + (x1 - x0) * v / 5;
  line(ctx, [[X(0), by], [X(5), by]], c.ink, 3);
  [[1, 0.5], [2, 0.3], [4, 0.2]].forEach(([v, q]) => {
    const r = 18 * Math.sqrt(q); dot(ctx, X(v), by - r - 2, r, c.vio);
    txt(ctx, String(v), X(v), by - 2 * r - 9, { color: c.vio, size: 12.5, align: "center", w: "700" });
    txt(ctx, `×${fx(q, 1)}`, X(v), by - 2 * r - 24, { color: c.sig, size: 11, align: "center" });
  });
  poly2(ctx, [[X(1.9), by + 2], [X(1.9) - 10, by + 20], [X(1.9) + 10, by + 20]], c.ok, null);
  txt(ctx, "E[X] = 1.9", X(1.9), by + 38, { color: c.ok, size: 12.5, align: "center", w: "700" });
});

/* ---------- §3 생산 line 세 개: within + between (slider) / §3 three production lines: within + between (sliders) ---------- */
const SH3 = [0.5, 0.3, 0.2], D3 = [-1, 0, 2.5], SD3 = [0.5, 1, 1.5];
const S3 = { b: 1, w: 1, li: [], z: [], j: [] };
(() => { const R = rng(31); for (let i = 0; i < 300; i++) { const u = R.u(); S3.li.push(u < 0.5 ? 0 : u < 0.8 ? 1 : 2); S3.z.push(R.norm()); S3.j.push(R.u() - 0.5); } })();
const val3 = (i, b = S3.b, w = S3.w) => 100 + b * D3[S3.li[i]] + w * SD3[S3.li[i]] * S3.z[i];
function parts3() {
  const between = S3.b ** 2 * SH3.reduce((s, q, k) => s + q * D3[k] ** 2, 0), within = S3.w ** 2 * SH3.reduce((s, q, k) => s + q * SD3[k] ** 2, 0);
  return { between, within, total: between + within };
}
const F3 = fig("cv3", w => (w >= 640 ? H(w, 0.46, 300, 390) : H(w, 1.2, 540, 700)), (ctx, w, h, c) => {
  const [p0, p1] = split2(w, h, 0.62, 640), T = parts3(), vals = S3.li.map((_, i) => val3(i));
  const R = Math.max(3, Math.ceil(Math.max(...vals.map(v => Math.abs(v - 100))) + 0.6));
  const P = new Plot(ctx, c, { l: p0.x + 50, t: p0.y + 26, w: p0.w - 62, h: p0.h - 70 }, [-0.6, 2.6], [100 - R, 100 + R]);
  P.axes({ xt: [[0, "A (50%)"], [1, "B (30%)"], [2, "C (20%)"]], yt: niceTicks(100 - R, 100 + R, 6), xlabel: tr("생산 line Y", "production line Y"), ylabel: tr("저항 X (Ω)", "resistance X (Ω)") });
  P.hline(100, { color: "sig", dash: [6, 4], lw: 1.6 });
  P.pts(vals.map((v, i) => [S3.li[i] + S3.j[i] * 0.42, v]), { color: "miss", r: 2.1, alpha: 0.55 });
  [0, 1, 2].forEach(k => {
    const m = 100 + S3.b * D3[k], s = S3.w * SD3[k];
    P.seg(k + 0.31, m - s, k + 0.31, m + s, { color: "fa", lw: 3 }); P.seg(k - 0.3, m, k + 0.3, m, { color: "vio", lw: 3.5 });
  });
  legend2(P, c, [["vio", tr("line 평균 E[X | Y]", "line mean E[X | Y]"), "line"], ["fa", tr("line 안 ±1 standard deviation", "±1 standard deviation within"), "line"], ["sig", tr("전체 평균 100 Ω", "overall mean 100 Ω"), "dash"]], "tl", { size: 11 });
  // 오른쪽: within + between = Var(X) 막대 / right: the bars within + between = Var(X)
  const sv = Stat.var(vals), hb = p1.h - 70, ymax = Math.max(1, T.total, sv) / Math.max(0.4, 1 - 78 / hb);
  const Q = new Plot(ctx, c, { l: p1.x + 50, t: p1.y + 26, w: p1.w - 62, h: p1.h - 70 }, [-0.7, 1.7], [0, ymax]);
  Q.axes({ xt: [[0, "within + between"], [1, "Var(X)"]], yt: niceTicks(0, ymax, 4), ylabel: "Ω²" });
  const X0 = Q.X(-0.25), X1 = Q.X(0.25);
  alpha(ctx, 0.8, () => {
    ctx.fillStyle = c.fa; ctx.fillRect(X0, Q.Y(T.within), X1 - X0, Q.Y(0) - Q.Y(T.within));
    ctx.fillStyle = c.vio; ctx.fillRect(X0, Q.Y(T.total), X1 - X0, Q.Y(T.within) - Q.Y(T.total));
  });
  Q.bars([1], [T.total], { color: "sig", w: 0.5, alpha: 0.75 });
  const lab = (s, v0, v1, colr) => { if (Q.Y(v0) - Q.Y(v1) > 15) txt(ctx, s, Q.X(0), (Q.Y(v0) + Q.Y(v1)) / 2 + 4, { color: "#fff", size: 11, align: "center", w: "700" }); };
  lab(fx(T.within, 3), 0, T.within); lab(fx(T.between, 3), T.within, T.total);
  txt(ctx, fx(T.total, 3), Q.X(1), Q.Y(T.total) - 6, { color: c.sig, size: 12, align: "center", w: "700" });
  Q.seg(0.68, sv, 1.32, sv, { color: "miss", lw: 3 });
  legend2(Q, c, [["fa", "within E[Var(X | Y)]", "box"], ["vio", "between Var(E[X | Y])", "box"], ["miss", tr("sample variance (300개)", "sample variance (300)"), "line"]], "tl", { size: 10.5 });
});
function read3() {
  const T = parts3(), sv = Stat.var(S3.li.map((_, i) => val3(i)));
  $("r3").textContent = tr(`between (line 평균의 퍼짐) ${eqs(T.between)} ${fx(T.between, 4)}, within (line 안 퍼짐의 평균) ${eqs(T.within)} ${fx(T.within, 4)}, 합 Var(X) ${eqs(T.total)} ${fx(T.total, 4)} Ω²` + (T.total > 0 ? `\nline을 알면 설명되는 몫 ${fx(T.between / T.total, 4)}, 저항 300개의 sample variance ${fx(sv, 3)}` : ""),
    `between (spread of the line means) ${eqs(T.between)} ${fx(T.between, 4)}, within (mean spread inside lines) ${eqs(T.within)} ${fx(T.within, 4)}, total Var(X) ${eqs(T.total)} ${fx(T.total, 4)} Ω²` + (T.total > 0 ? `\nshare explained by knowing the line ${fx(T.between / T.total, 4)}, sample variance of the 300 resistors ${fx(sv, 3)}` : ""));
}
bindRange("i3b", "o3b", v => fx(v, 1), v => { S3.b = v; read3(); F3.repaint(); });
bindRange("i3w", "o3w", v => fx(v, 1), v => { S3.w = v; read3(); F3.repaint(); });
read3();

/* ---------- §3 variance 분해 유도 띠 / variance decomposition derivation strip ---------- */
fig("d3a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 44, t: 46, w: w - 56, h: h - 74 }, [-0.6, 2.7], [96.5, 105.5]);
  P.axes({ xt: [[0, "A"], [1, "B"], [2, "C"]], yt: [98, 100, 102, 104], grid: false });
  P.hline(100, { color: "sig", dash: [5, 4], lw: 1.4 });
  P.pts(S3.li.slice(0, 90).map((k, i) => [k + S3.j[i] * 0.36, val3(i, 1, 1)]), { color: "miss", r: 1.6, alpha: 0.35 });
  [0, 1, 2].forEach(k => P.seg(k - 0.28, 100 + D3[k], k + 0.28, 100 + D3[k], { color: "vio", lw: 3 }));
  const yv = 104.4;
  P.seg(2.28, 102.5, 2.4, 102.5, { color: "vio", lw: 3 });
  P.seg(2.4, yv, 2.4, 102.5, { color: "fa", lw: 3 }); P.seg(2.4, 102.5, 2.4, 100, { color: "vio", lw: 3 });
  dot(ctx, P.X(2.4), P.Y(yv), 5, c.miss, c.ink);
  txt(ctx, "D", P.X(2.4) - 7, P.Y((yv + 102.5) / 2) + 4, { color: c.fa, size: 12, align: "right", w: "700", halo: c.bg });
  txt(ctx, "V", P.X(2.4) - 7, P.Y(101.25) + 4, { color: c.vio, size: 12, align: "right", w: "700", halo: c.bg });
  txt(ctx, "μ", P.X(-0.55), P.Y(100) - 5, { color: c.sig, size: 12, w: "700" });
});
fig("d3b", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 30, t: 46, w: w - 44, h: h - 66 }, [0, 13], [98.6, 106.4]);
  const R = rng(33), m = 102.5, vs = []; for (let i = 0; i < 12; i++) vs.push(m + 1.5 * R.norm());
  const mean = Stat.mean(vs), sh = m - mean;
  P.hline(m, { color: "vio", dash: null, lw: 2.5 });
  vs.forEach((v0, i) => { const v = v0 + sh, x = i + 1; P.seg(x, m, x, v, { color: "fa", lw: 2.4 }); dot(ctx, P.X(x), P.Y(v), 3.5, c.miss); });
  txt(ctx, "— E[X | Y = C]", w - 8, 26, { color: c.vio, size: 11.5, align: "right", w: "700" });
  txt(ctx, tr("빨강의 합 = 0", "red pieces sum to 0"), P.b.l + P.b.w / 2, P.b.t + P.b.h + 16, { color: c.fa, size: 12, align: "center", w: "700" });
});
fig("d3c", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 44, t: 46, w: w - 56, h: h - 80 }, [-0.7, 1.7], [0, 3.1]);
  P.axes({ yt: [0, 1, 2, 3], grid: false });
  [["within", "+ between"], ["Var(X)"]].forEach((ls, i) => ls.forEach((t, j) => txt(ctx, t, P.X(i), P.Y(0) + 14 + 12 * j, { color: c.muted, size: 10.5, align: "center", mono: true })));
  const X0 = P.X(-0.27), X1 = P.X(0.27);
  alpha(ctx, 0.8, () => { ctx.fillStyle = c.fa; ctx.fillRect(X0, P.Y(0.875), X1 - X0, P.Y(0) - P.Y(0.875)); ctx.fillStyle = c.vio; ctx.fillRect(X0, P.Y(2.625), X1 - X0, P.Y(0.875) - P.Y(2.625)); });
  P.bars([1], [2.625], { color: "sig", w: 0.54, alpha: 0.75 });
  txt(ctx, "0.875", P.X(0), (P.Y(0) + P.Y(0.875)) / 2 + 4, { color: "#fff", size: 11.5, align: "center", w: "700" });
  txt(ctx, "1.75", P.X(0), (P.Y(0.875) + P.Y(2.625)) / 2 + 4, { color: "#fff", size: 11.5, align: "center", w: "700" });
  txt(ctx, "2.625", P.X(1), P.Y(2.625) - 6, { color: c.sig, size: 12, align: "center", w: "700" });
});

/* ---------- §4 추측 c의 MSE 포물선 (BPSK, σ = 0.7) / §4 the MSE parabola of a guess c (BPSK, σ = 0.7) ---------- */
const S4 = { mode: "none", y: 0.8, c: 0.5, P: null, Q: null };
const p4 = () => (S4.mode === "none" ? 0.5 : 1 / (1 + Math.exp(-2 * S4.y / 0.49)));
const F4 = fig("cv4", w => (w >= 640 ? H(w, 0.42, 280, 360) : H(w, 1.05, 520, 660)), (ctx, w, h, c) => {
  const [p0, p1] = split2(w, h, 0.5, 640), q = p4(), m = 2 * q - 1, v = 1 - m * m, mse = v + (S4.c - m) ** 2;
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 64 }, [-1.6, 1.6], [0, 1.14]); S4.P = P;
  P.axes({ xt: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "x", ylabel: S4.mode === "none" ? "P(X = x)" : `P(X = x | Y = ${fx(S4.y, 2)})` });
  P.bars([-1, 1], [1 - q, q], { color: "sig", w: 0.22, alpha: 0.75 });
  [[-1, 1 - q], [1, q]].forEach(([x, pv]) => txt(ctx, fx(pv, 4), P.X(x), P.Y(pv) - 6, { color: c.sig, size: 11.5, align: "center", w: "700", halo: c.bg }));
  P.vline(S4.c, { color: "fa", dash: null, lw: 2.5 });
  [[-1, 1 - q, (S4.c + 1) ** 2, "(c + 1)²"], [1, q, (S4.c - 1) ** 2, "(c − 1)²"]].forEach(([x, pv, e, s]) => txt(ctx, `${s} = ${fx(e, 3)}`, P.X(x), P.Y(pv) - 22, { color: c.fa, size: 11, align: "center", halo: c.bg }));
  poly2(ctx, [[P.X(m), P.Y(0) - 1], [P.X(m) - 7, P.Y(0) - 15], [P.X(m) + 7, P.Y(0) - 15]], c.vio, null);
  legend2(P, c, [["sig", tr("X의 확률", "probability of X"), "box"], ["fa", tr("내 추측 c (오차² 빨간 글자)", "your guess c (squared errors in red)"), "line"], ["vio", tr("평균 = 가장 좋은 c (▼)", "mean = best c (▼)"), "box"]], m >= 0 ? "tl" : "tr", { size: 11 });
  // 오른쪽: MSE(c) / right: MSE(c)
  const Q = new Plot(ctx, c, { l: p1.x + 46, t: p1.y + 26, w: p1.w - 58, h: p1.h - 64 }, [-1.6, 1.6], [0, 3.2]); S4.Q = Q;
  Q.axes({ xt: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], yt: [0, 1, 2, 3], xlabel: tr("추측 c", "guess c"), ylabel: "MSE(c)" });
  Q.hline(v, { color: "vio", dash: [4, 4], lw: 1.3 });
  Q.curve(cc => v + (cc - m) ** 2, -1.6, 1.6, { color: "sig", lw: 2.4 });
  dot(ctx, Q.X(m), Q.Y(v), 6, c.vio); dot(ctx, Q.X(S4.c), Q.Y(mse), 6, c.fa);
  txt(ctx, `Var ${eqs(v)} ${fx(v, 4)}`, Q.X(1.58), Q.Y(v) - 6, { color: c.vio, size: 11, align: "right", halo: c.bg });
  legend2(Q, c, [["sig", "MSE(c) = Var + (c − mean)²", "line"], ["vio", tr("최소: c = 평균", "minimum: c = mean"), "dot"], ["fa", tr("내 추측", "your guess"), "dot"]], Math.abs(m) < 0.25 ? "tc" : m > 0 ? "tr" : "tl", { size: 11 });
});
function upd4() {
  const q = p4(), m = 2 * q - 1, v = 1 - m * m, mse = v + (S4.c - m) ** 2, cond = S4.mode === "none" ? "" : ` \\mid Y = ${tn(S4.y, 2)}`;
  readMix("r4", [{ tex: `\\mathrm{MSE}(c) = \\mathrm{Var}(X${cond}) + (c - E[X${cond}])^2 = ${tn(v, 4)} + (${tn(S4.c, 2)} - ${tn(m, 4)})^2 = ${tn(mse, 4)}` }, { br: true },
    tr(`가장 좋은 추측은 c ${eqs(m)} ${fx(m, 4)} (X의 평균)이고, 그때 MSE ${eqs(v)} ${fx(v, 4)}`, `The best guess is c ${eqs(m)} ${fx(m, 4)} (the mean of X), with MSE ${eqs(v)} ${fx(v, 4)}`)]);
  F4.repaint();
}
dragOn(F4, (x, y) => (inBox(S4.P, x, y) ? "P" : inBox(S4.Q, x, y) ? "Q" : null), (k, x) => {
  const P = k === "P" ? S4.P : S4.Q; S4.c = clamp(Math.round(P.ix(x) * 100) / 100, -1.5, 1.5); $("i4c").value = S4.c; $("o4c").textContent = fx(S4.c, 2); upd4();
});
bindSeg("i4m", v => { S4.mode = v; upd4(); });
bindRange("i4y", "o4y", v => fx(v, 2), v => { S4.y = v; upd4(); });
bindRange("i4c", "o4c", v => fx(v, 2), v => { S4.c = v; upd4(); });
upd4();

/* ---------- §5 LMMSE 유도 띠 / LMMSE derivation strip ---------- */
const D5 = (() => { const R = rng(55), out = []; for (let i = 0; i < 70; i++) { const x = R.norm(0, 1); out.push([x + R.norm(0, 0.75), x]); } return out; })();
fig("d5a", HS, (ctx, w, h, c) => {
  const P = new Plot(ctx, c, { l: 30, t: 44, w: w - 40, h: h - 56 }, [-3, 3], [-2.6, 2.6]);
  P.axes({});
  P.pts(D5, { color: "miss", r: 2, alpha: 0.6 });
  [-0.9, 0.9].forEach(a => P.curve(y => a + 0.64 * y, -3, 3, { color: "muted", lw: 1.4, dash: [4, 4] }));
  P.curve(y => 0.64 * y, -3, 3, { color: "sig", lw: 2.6 });
  const cx = P.X(0), cy = P.Y(0);
  line(ctx, [[cx - 7, cy], [cx + 7, cy]], c.ok, 2.6); line(ctx, [[cx, cy - 7], [cx, cy + 7]], c.ok, 2.6);
  txt(ctx, "(E[Y], E[X])", cx + 9, cy + 17, { color: c.ok, size: 11.5, w: "700", halo: c.bg });
});
fig("d5b", HS, (ctx, w, h, c) => {
  const half = (h - 50) / 2;
  [[1, 44, tr("b = 1: 기울어짐이 남음", "b = 1: a tilt remains"), "fa", -0.36], [0.64, 50 + half, tr("b = 0.64: 평평", "b = 0.64: flat"), "ok", 0]].forEach(([b, t, lab, col, sl]) => {
    const P = new Plot(ctx, c, { l: 30, t, w: w - 40, h: half - 6 }, [-3, 3], [-2.3, 2.3]);
    P.hline(0, { color: "muted", dash: [3, 3], lw: 1 });
    P.pts(D5.map(p => [p[0], p[1] - b * p[0]]), { color: "miss", r: 1.8, alpha: 0.6 });
    P.curve(y => sl * y, -3, 3, { color: col, lw: 2.2 });
    txt(ctx, lab, w - 8, t + 11, { color: c[col], size: 11, align: "right", w: "700", halo: c.bg });
  });
  txt(ctx, "residual X − bY", 30, h - 4, { color: c.muted, size: 10.5 });
});
fig("d5c", HS, (ctx, w, h, c) => {
  const x0 = 16, x1 = w - 16, bh = 30, X = v => x0 + (x1 - x0) * v, y1 = 58, y2 = y1 + bh + 36;
  txt(ctx, "σ_X² = 1", x0, y1 - 8, { color: c.sig, size: 12, w: "700" });
  alpha(ctx, 0.75, () => { ctx.fillStyle = c.sig; ctx.fillRect(X(0), y1, X(1) - X(0), bh); });
  alpha(ctx, 0.8, () => { ctx.fillStyle = c.vio; ctx.fillRect(X(0), y2, X(0.64) - X(0), bh); ctx.fillStyle = c.fa; ctx.fillRect(X(0.64), y2, X(1) - X(0.64), bh); });
  txt(ctx, "ρ² = 0.64", X(0.32), y2 + bh / 2 + 4, { color: "#fff", size: 11.5, align: "center", w: "700" });
  txt(ctx, "0.36", X(0.82), y2 + bh / 2 + 4, { color: "#fff", size: 11.5, align: "center", w: "700" });
  txt(ctx, tr("직선이 설명", "explained"), X(0.32), y2 + bh + 16, { color: c.vio, size: 11, align: "center" });
  txt(ctx, "MSE", X(0.82), y2 + bh + 16, { color: c.fa, size: 11, align: "center", w: "700" });
});

/* ---------- §5 직선 끌기: residual, MSE, least squares / §5 drag the line: residuals, MSE, least squares ---------- */
const S5 = { m: "gauss", a: 0, b: 1, pts: [], P: null };
const SEED5 = { gauss: 305, bpsk: 201, pam: 272 };   // MSE가 이론 값에 가까운 sample / samples whose MSE is close to theory
function reset5() { const R = rng(SEED5[S5.m]); S5.pts = []; for (let i = 0; i < 300; i++) S5.pts.push(MOD[S5.m].draw(R)); }
function ls5() {
  const ys = S5.pts.map(p => p[0]), xs = S5.pts.map(p => p[1]), my = Stat.mean(ys), mx = Stat.mean(xs);
  let sxy = 0, syy = 0; for (let i = 0; i < ys.length; i++) { sxy += (ys[i] - my) * (xs[i] - mx); syy += (ys[i] - my) ** 2; }
  const b = sxy / syy; return { a: mx - b * my, b };
}
const mse5 = f => Stat.mean(S5.pts.map(p => (p[1] - f(p[0])) ** 2));
const hy5 = () => { const r = MOD[S5.m].yr; return [r[0] + 0.16 * (r[1] - r[0]), r[0] + 0.84 * (r[1] - r[0])]; };
const F5 = fig("cv5", w => (w >= 640 ? H(w, 0.5, 300, 420) : H(w, 1.25, 540, 720)), (ctx, w, h, c) => {
  const M = MOD[S5.m], [p0, p1] = split2(w, h, 0.66, 640), f = y => S5.a + S5.b * y, L = ls5();
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 70 }, M.yr, M.xr); S5.P = P;
  P.axes({ xt: niceTicks(M.yr[0], M.yr[1], 6), yt: M.lev || niceTicks(M.xr[0], M.xr[1], 6), xlabel: tr("받은 신호 Y", "received signal Y"), ylabel: tr("보낸 X", "sent X") });
  P.clip(() => alpha(ctx, 0.35, () => S5.pts.forEach(p => line(ctx, [[P.X(p[0]), P.Y(p[1])], [P.X(p[0]), P.Y(f(p[0]))]], c.fa, 1))));
  P.pts(S5.pts, { color: "miss", r: 2.2, alpha: 0.6 });
  P.curve(M.g, M.yr[0], M.yr[1], { color: "vio", lw: 2, n: 400 });
  P.curve(f, M.yr[0], M.yr[1], { color: "ink", lw: 2.4 });
  hy5().forEach(y => dot(ctx, P.X(y), P.Y(f(y)), 7.5, c.bg, c.ink));
  legend2(P, c, [["ink", tr("내 직선 (동그라미를 끌기)", "your line (drag the circles)"), "line"], ["fa", "residual", "line"], ["vio", "E[X | Y]", "line"]], "tl", { size: 11 });
  // MSE 막대 / MSE bars
  const vals = [mse5(f), mse5(y => L.a + L.b * y), mse5(M.g)], cols = ["ink", "sig", "vio"];
  const names = [[tr("내 직선", "your line")], [tr("least", "least"), tr("squares", "squares")], ["E[X | Y]"]];
  const ym = Math.max(...vals, 0.1) * 1.3;
  const Q = new Plot(ctx, c, { l: p1.x + 44, t: p1.y + 26, w: p1.w - 52, h: p1.h - 70 }, [-0.6, 2.6], [0, ym]);
  Q.axes({ yt: niceTicks(0, ym, 4) });
  vals.forEach((v, i) => {
    Q.bars([i], [v], { color: cols[i], w: 0.56, alpha: 0.72 });
    txt(ctx, fx(v, 3), Q.X(i), Q.Y(v) - 6, { color: c.ink, size: 11.5, align: "center", w: "700" });
    names[i].forEach((s, j) => txt(ctx, s, Q.X(i), Q.Y(0) + 15 + 12 * j, { color: c.muted, size: 10.5, align: "center" }));
  });
  txt(ctx, tr("MSE (이 점 300개)", "MSE (these 300 points)"), Q.b.l, Q.b.t - 10, { color: c.ink, size: 12, w: "600" });
});
function read5() {
  const M = MOD[S5.m], L = ls5(), f = y => S5.a + S5.b * y;
  $("r5").textContent = tr(`내 직선 X̂ = ${fx(S5.a, 3)} + ${fx(S5.b, 3)}·Y: MSE ${fx(mse5(f), 4)}\nleast squares 직선 X̂ = ${fx(L.a, 3)} + ${fx(L.b, 3)}·Y: MSE ${fx(mse5(y => L.a + L.b * y), 4)} (이론 LMMSE: 기울기 ${fx(LM[S5.m].b, 4)}, MSE ${fx(LM[S5.m].mse, 4)})\nE[X | Y] 곡선: MSE ${fx(mse5(M.g), 4)} (이론 ${fx(MM[S5.m], 4)})`,
    `your line X̂ = ${fx(S5.a, 3)} + ${fx(S5.b, 3)}·Y: MSE ${fx(mse5(f), 4)}\nleast-squares line X̂ = ${fx(L.a, 3)} + ${fx(L.b, 3)}·Y: MSE ${fx(mse5(y => L.a + L.b * y), 4)} (theory LMMSE: slope ${fx(LM[S5.m].b, 4)}, MSE ${fx(LM[S5.m].mse, 4)})\ncurve E[X | Y]: MSE ${fx(mse5(M.g), 4)} (theory ${fx(MM[S5.m], 4)})`);
}
function upd5() { read5(); F5.repaint(); }
dragOn(F5, (x, y) => {
  if (!S5.P) return null; const f = yy => S5.a + S5.b * yy, hs = hy5();
  const d = hs.map(yy => Math.hypot(x - S5.P.X(yy), y - S5.P.Y(f(yy)))), k = d[0] < d[1] ? 0 : 1;
  return d[k] < 22 ? k : null;
}, (k, x, y) => {
  const M = MOD[S5.m], hs = hy5(), f = yy => S5.a + S5.b * yy, v = [f(hs[0]), f(hs[1])];
  v[k] = clamp(S5.P.iy(y), M.xr[0], M.xr[1]);
  S5.b = (v[1] - v[0]) / (hs[1] - hs[0]); S5.a = v[0] - S5.b * hs[0]; upd5();
});
bindSeg("i5m", v => { S5.m = v; reset5(); S5.a = 0; S5.b = 1; upd5(); });
$("b5b").addEventListener("click", () => { const L = ls5(); S5.a = L.a; S5.b = L.b; upd5(); });
$("b5i").addEventListener("click", () => { S5.a = 0; S5.b = 1; upd5(); });
$("b5f").addEventListener("click", () => { S5.a = 0; S5.b = 0; upd5(); });
reset5(); upd5();

/* ---------- §6 BPSK: soft bit, 직선, sign과 σ에 따른 MSE / §6 BPSK: soft bit, line and sign, with MSE against σ ---------- */
const S6 = { s: 0.7, y: 0.8, grid: [], P: null };
const mmseB = s => 1 - Num.integrate(y => Math.tanh(y / (s * s)) ** 2 * (0.5 * gpdf(y, 1, s) + 0.5 * gpdf(y, -1, s)), -1 - 9 * s, 1 + 9 * s, 3000);
for (let i = 0; i <= 72; i++) { const s = 0.2 + 0.025 * i; S6.grid.push([s, mmseB(s)]); }
const F6 = fig("cv6", w => (w >= 640 ? H(w, 0.44, 290, 380) : H(w, 1.1, 520, 680)), (ctx, w, h, c) => {
  const [p0, p1] = split2(w, h, 0.54, 640), s = S6.s, s2 = s * s, fy = y => 0.5 * gpdf(y, 1, s) + 0.5 * gpdf(y, -1, s), fmx = Math.max(fy(1), fy(0));
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 64 }, [-3, 3], [-1.3, 1.3]); S6.P = P;
  P.axes({ xt: [-3, -2, -1, 0, 1, 2, 3], yt: [-1, -0.5, 0, 0.5, 1], xlabel: tr("받은 y", "received y"), ylabel: "estimate" });
  P.area(y => -1.3 + 0.7 * fy(y) / fmx, -3, 3, { color: "muted", alpha: 0.2, base: -1.3 });
  P.curve(y => (y < 0 ? -1 : 1), -3, 3, { color: "fa", lw: 1.8, n: 1200 });
  P.curve(y => y / (1 + s2), -3, 3, { color: "sig", lw: 2, dash: [6, 4] });
  P.curve(y => Math.tanh(y / s2), -3, 3, { color: "vio", lw: 2.8, n: 600 });
  P.vline(S6.y, { color: "muted", dash: [3, 3], lw: 1.2 });
  [[Math.sign(S6.y), "fa"], [S6.y / (1 + s2), "sig"], [Math.tanh(S6.y / s2), "vio"]].forEach(([v, k]) => dot(ctx, P.X(S6.y), P.Y(v), 4.5, c[k]));
  legend2(P, c, [["vio", "tanh(y/σ²) = E[X | Y = y]", "line"], ["sig", "LMMSE y/(1 + σ²)", "dash"], ["fa", "sign(y)", "line"], ["muted", tr("Y의 PDF", "PDF of Y"), "box"]], "tl", { size: 11 });
  // 오른쪽: σ에 따른 MSE / right: MSE against σ
  const Q = new Plot(ctx, c, { l: p1.x + 46, t: p1.y + 26, w: p1.w - 58, h: p1.h - 64 }, [0.2, 2], [0, 1.3]);
  Q.axes({ xt: [0.2, 0.5, 1, 1.5, 2], yt: [0, 0.25, 0.5, 0.75, 1, 1.25], xlabel: "σ", ylabel: "MSE" });
  Q.hline(1, { color: "muted", dash: [5, 4], lw: 1.2 }); Q.label(1.98, 1, tr("0이라고 추측", "guess 0"), { color: "muted", dy: -6, align: "right", size: 11 });
  Q.curve(t => 4 * Num.Q(1 / t), 0.2, 2, { color: "fa", lw: 2 });
  Q.curve(t => t * t / (1 + t * t), 0.2, 2, { color: "sig", lw: 2, dash: [6, 4] });
  Q.clip(() => line(ctx, S6.grid.map(([t, v]) => [Q.X(t), Q.Y(v)]), c.vio, 2.6));
  Q.vline(s, { color: "ink", dash: [3, 3], lw: 1.2 });
  [[4 * Num.Q(1 / s), "fa"], [s2 / (1 + s2), "sig"], [mmseB(s), "vio"]].forEach(([v, k]) => { if (v <= 1.3) dot(ctx, Q.X(s), Q.Y(v), 4.5, c[k]); });
  legend2(Q, c, [["vio", "tanh (MMSE)", "line"], ["sig", tr("직선 (LMMSE)", "line (LMMSE)"), "dash"], ["fa", tr("sign (hard decision)", "sign (hard decision)"), "line"]], "tl", { size: 11 });
});
function upd6() {
  const s = S6.s, s2 = s * s, y = S6.y;
  const db = (10 * Math.log10(1 / s2)).toFixed(2).replace("-", "−");
  $("r6").textContent = tr(`σ = ${fx(s, 2)} (SNR 1/σ² = ${db} dB), y = ${fx(y, 2)}: soft bit tanh ${eqs(Math.tanh(y / s2))} ${fx(Math.tanh(y / s2), 4)}, 직선 ${fx(y / (1 + s2), 4)}, sign ${fx(y < 0 ? -1 : 1, 0)}\nMSE: tanh ${fx(mmseB(s), 4)}, 직선 ${fx(s2 / (1 + s2), 4)}, sign 4Q(1/σ) ${eqs(4 * Num.Q(1 / s))} ${fx(4 * Num.Q(1 / s), 4)}`,
    `σ = ${fx(s, 2)} (SNR 1/σ² = ${db} dB), y = ${fx(y, 2)}: soft bit tanh ${eqs(Math.tanh(y / s2))} ${fx(Math.tanh(y / s2), 4)}, line ${fx(y / (1 + s2), 4)}, sign ${fx(y < 0 ? -1 : 1, 0)}\nMSE: tanh ${fx(mmseB(s), 4)}, line ${fx(s2 / (1 + s2), 4)}, sign 4Q(1/σ) ${eqs(4 * Num.Q(1 / s))} ${fx(4 * Num.Q(1 / s), 4)}`);
  F6.repaint();
}
dragOn(F6, (x, y) => (inBox(S6.P, x, y) ? 1 : null), (k, x) => { S6.y = clamp(Math.round(S6.P.ix(x) * 20) / 20, -3, 3); $("i6y").value = S6.y; $("o6y").textContent = fx(S6.y, 2); upd6(); });
bindRange("i6s", "o6s", v => fx(v, 2), v => { S6.s = v; upd6(); });
bindRange("i6y", "o6y", v => fx(v, 2), v => { S6.y = v; upd6(); });
upd6();

/* ---------- §7 Gaussian shrinkage: prior × likelihood = posterior / §7 Gaussian shrinkage: prior × likelihood = posterior ---------- */
const S7 = { sx: 2, sn: 3, y: 5, P: null };
const F7 = fig("cv7", w => (w >= 640 ? H(w, 0.44, 290, 380) : H(w, 1.1, 520, 680)), (ctx, w, h, c) => {
  const [p0, p1] = split2(w, h, 0.68, 640), { sx, sn, y } = S7, k = sx * sx / (sx * sx + sn * sn), mp = k * y, sp = Math.sqrt(k * sn * sn);
  const ym = Math.max(gpdf(0, 0, sx), gpdf(0, 0, sn), gpdf(0, 0, sp)) * 1.3;
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 64 }, [-10, 10], [0, ym]); S7.P = P;
  P.axes({ xt: [-10, -5, 0, 5, 10], yt: niceTicks(0, ym, 4), xlabel: tr("offset x (mV)", "offset x (mV)"), ylabel: "density" });
  P.area(x => gpdf(x, mp, sp), -10, 10, { color: "vio", alpha: 0.16 });
  P.curve(x => gpdf(x, 0, sx), -10, 10, { color: "sig", lw: 2.2 });
  P.curve(x => gpdf(x, y, sn), -10, 10, { color: "miss", lw: 2.2 });
  P.curve(x => gpdf(x, mp, sp), -10, 10, { color: "vio", lw: 2.6 });
  P.vline(0, { color: "sig", dash: [5, 4], lw: 1.3 }); P.vline(y, { color: "miss", dash: null, lw: 2 }); P.vline(mp, { color: "vio", dash: null, lw: 2 });
  dot(ctx, P.X(y), P.b.t + 9, 7, c.bg, c.miss);
  const ay = P.b.t + P.b.h * 0.93;
  if (Math.abs(P.X(mp) - P.X(0)) > 14) arrow(ctx, P.X(0), ay, P.X(mp), ay, c.vio, 2, 8);
  txt(ctx, `k ${eqs(k)} ${fx(k, 4)}`, (P.X(0) + P.X(mp)) / 2, ay - 8, { color: c.vio, size: 11.5, align: "center", w: "700", halo: c.bg });
  legend2(P, c, [["sig", tr("prior (측정 전)", "prior (before)"), "line"], ["miss", tr("likelihood (측정값 y)", "likelihood (reading y)"), "line"], ["vio", tr("posterior (보라 세로선 = estimate)", "posterior (violet line = estimate)"), "line"]], y >= 0 ? "tl" : "tr", { size: 11 });
  // 오른쪽: 세 추측의 MSE / right: MSE of three guesses
  const vals = [sn * sn, sx * sx, k * sn * sn], ymB = Math.max(...vals) * 1.25, cols = ["miss", "sig", "vio"];
  const names = [[tr("측정값", "reading"), tr("그대로", "as is")], [tr("prior", "prior"), tr("평균", "mean")], ["posterior", tr("평균", "mean")]];
  const Q = new Plot(ctx, c, { l: p1.x + 44, t: p1.y + 26, w: p1.w - 52, h: p1.h - 64 }, [-0.6, 2.6], [0, ymB]);
  Q.axes({ yt: niceTicks(0, ymB, 4) });
  vals.forEach((v, i) => {
    Q.bars([i], [v], { color: cols[i], w: 0.56, alpha: 0.75 });
    txt(ctx, fx(v, 3), Q.X(i), Q.Y(v) - 6, { color: c.ink, size: 11.5, align: "center", w: "700" });
    names[i].forEach((s, j) => txt(ctx, s, Q.X(i), Q.Y(0) + 15 + 12 * j, { color: c.muted, size: 10.5, align: "center" }));
  });
  txt(ctx, "MSE (mV²)", Q.b.l, Q.b.t - 10, { color: c.ink, size: 12, w: "600" });
});
function upd7() {
  const { sx, sn, y } = S7, k = sx * sx / (sx * sx + sn * sn), sp = Math.sqrt(k * sn * sn);
  $("r7").textContent = tr(`k = σ_X²/(σ_X² + σ_N²) ${eqs(k)} ${fx(k, 4)}, estimate = k·y ${eqs(k * y)} ${fx(k * y, 4)} mV, posterior standard deviation ${eqs(sp)} ${fx(sp, 4)} mV\nMSE: 측정값 그대로 ${fx(sn * sn, 4)}, prior 평균 그대로 ${fx(sx * sx, 4)}, posterior 평균 ${fx(k * sn * sn, 4)} (mV²)`,
    `k = σ_X²/(σ_X² + σ_N²) ${eqs(k)} ${fx(k, 4)}, estimate = k·y ${eqs(k * y)} ${fx(k * y, 4)} mV, posterior standard deviation ${eqs(sp)} ${fx(sp, 4)} mV\nMSE: reading as is ${fx(sn * sn, 4)}, prior mean as is ${fx(sx * sx, 4)}, posterior mean ${fx(k * sn * sn, 4)} (mV²)`);
  F7.repaint();
}
dragOn(F7, (x, y) => (inBox(S7.P, x, y) ? 1 : null), (k, x) => { S7.y = clamp(Math.round(S7.P.ix(x) * 10) / 10, -9, 9); $("i7y").value = S7.y; $("o7y").textContent = fx(S7.y, 1); upd7(); });
bindRange("i7x", "o7x", v => fx(v, 1), v => { S7.sx = v; upd7(); });
bindRange("i7n", "o7n", v => fx(v, 1), v => { S7.sn = v; upd7(); });
bindRange("i7y", "o7y", v => fx(v, 1), v => { S7.y = v; upd7(); });
upd7();

/* ---------- §8 측정이 쌓일 때의 sequential estimate (움직임) / §8 the sequential estimate as readings arrive (animated) ---------- */
const S8 = { sx: 2, sn: 3, Rx: rng(8), Rn: rng(81), xi: 0, X: 0, ys: [], t: 0, N: 40 };
function newX8() { S8.X = S8.Rx.norm(0, S8.sx); S8.xi++; S8.ys = []; S8.Rn.reseed(80 + S8.xi); }
function clear8() { S8.ys = []; S8.Rn.reseed(80 + S8.xi); S8.t = 0; }
function add8() { if (S8.ys.length < S8.N) S8.ys.push(S8.X + S8.Rn.norm(0, S8.sn)); }
// 측정값마다 gain으로 고친다: [n, estimate, P, K] / correct with the gain at every reading
function track8() {
  let xh = 0, P = S8.sx ** 2, s = 0; const est = [[0, xh, P, 0]], ybar = [];
  S8.ys.forEach((y, i) => { const K = P / (P + S8.sn ** 2); xh += K * (y - xh); P *= 1 - K; est.push([i + 1, xh, P, K]); s += y; ybar.push([i + 1, s / (i + 1)]); });
  return { est, ybar };
}
const F8 = fig("cv8", w => (w >= 680 ? H(w, 0.46, 300, 400) : H(w, 1.2, 560, 720)), (ctx, w, h, c) => {
  const [p0, p1] = split2(w, h, 0.64, 680), T = track8(), N = S8.N, Ym = Math.max(8, Math.ceil(Math.abs(S8.X) + 2.6 * S8.sn));
  const P = new Plot(ctx, c, { l: p0.x + 46, t: p0.y + 26, w: p0.w - 58, h: p0.h - 70 }, [0, N], [-Ym, Ym]);
  P.axes({ xt: niceTicks(0, N, 8), yt: niceTicks(-Ym, Ym, 6), xlabel: tr("측정 횟수 n", "number of readings n"), ylabel: "mV" });
  const up = T.est.map(e => [P.X(e[0]), P.Y(e[1] + 2 * Math.sqrt(e[2]))]), dn = T.est.map(e => [P.X(e[0]), P.Y(e[1] - 2 * Math.sqrt(e[2]))]).reverse();
  if (T.est.length > 1) P.clip(() => alpha(ctx, 0.17, () => poly2(ctx, up.concat(dn), c.vio, null)));
  else P.clip(() => line(ctx, [[P.X(0), P.Y(2 * S8.sx)], [P.X(0), P.Y(-2 * S8.sx)]], c.vio, 6));
  P.hline(S8.X, { color: "ok", dash: [7, 4], lw: 2 });
  P.pts(S8.ys.map((y, i) => [i + 1, y]), { color: "miss", r: 3.2, alpha: 0.85 });
  if (T.ybar.length > 1) P.clip(() => line(ctx, T.ybar.map(q => [P.X(q[0]), P.Y(q[1])]), c.miss, 1.6, [5, 3]));
  P.clip(() => line(ctx, T.est.map(e => [P.X(e[0]), P.Y(e[1])]), c.vio, 2.6));
  const L = T.est[T.est.length - 1]; dot(ctx, P.X(L[0]), P.Y(L[1]), 4.5, c.vio);
  legend2(P, c, [["ok", tr("참 offset X", "true offset X"), "dash"], ["miss", tr("측정값 · sample mean (점선)", "readings · sample mean (dashed)"), "dot"], ["vio", "MMSE estimate ± 2√P_n", "line"]], S8.X >= 0 ? "br" : "tr", { size: 11 });
  // 오른쪽: n에 따른 MSE (log 눈금) / right: MSE against n (log scale)
  const lo = Math.log10(Math.min(1 / (1 / S8.sx ** 2 + N / S8.sn ** 2), S8.sn ** 2 / N) * 0.7), hi = Math.log10(Math.max(S8.sx ** 2, S8.sn ** 2) * 1.4);
  const Q = new Plot(ctx, c, { l: p1.x + 46, t: p1.y + 26, w: p1.w - 58, h: p1.h - 70 }, [0, N], [lo, hi]);
  const yt = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].filter(v => Math.log10(v) >= lo && Math.log10(v) <= hi).map(v => [Math.log10(v), fmtNum(v)]);
  Q.axes({ xt: niceTicks(0, N, 4), yt, xlabel: "n", ylabel: tr("MSE (mV², log 눈금)", "MSE (mV², log scale)") });
  Q.curve(n => Math.log10(1 / (1 / S8.sx ** 2 + n / S8.sn ** 2)), 0, N, { color: "vio", lw: 2.5 });
  Q.curve(n => Math.log10(S8.sn ** 2 / n), 0.5, N, { color: "sig", lw: 2, dash: [6, 4] });
  const n = S8.ys.length; if (n) { Q.vline(n, { color: "muted", dash: [3, 3], lw: 1.2 }); dot(ctx, Q.X(n), Q.Y(Math.log10(L[2])), 5, c.vio); }
  legend2(Q, c, [["vio", "P_n (MMSE)", "line"], ["sig", tr("σ_N²/n (sample mean)", "σ_N²/n (sample mean)"), "dash"]], "tr", { size: 11 });
});
function read8() {
  const T = track8(), n = S8.ys.length, e = T.est[n];
  if (!n) {
    $("r8").textContent = tr(`측정 전: estimate = prior 평균 0 mV, P_0 = σ_X² ${eqs(S8.sx ** 2)} ${fx(S8.sx ** 2, 4)} (standard deviation ${fx(S8.sx, 4)} mV). '▶ 재생'이나 '측정 한 번'을 누르세요.`,
      `Before any reading: estimate = prior mean 0 mV, P_0 = σ_X² ${eqs(S8.sx ** 2)} ${fx(S8.sx ** 2, 4)} (standard deviation ${fx(S8.sx, 4)} mV). Press '▶ Play' or 'One reading'.`);
    return;
  }
  $("r8").textContent = tr(`n = ${n}: 측정값 ${fx(S8.ys[n - 1], 3)} mV, gain K_n ${eqs(e[3])} ${fx(e[3], 4)}, estimate ${fx(e[1], 3)} mV (±2√P_n = ±${fx(2 * Math.sqrt(e[2]), 3)}), sample mean ${fx(T.ybar[n - 1][1], 3)} mV, 참 X = ${fx(S8.X, 3)} mV\nP_n ${eqs(e[2])} ${fx(e[2], 4)} mV², sample mean의 σ_N²/n ${eqs(S8.sn ** 2 / n)} ${fx(S8.sn ** 2 / n, 4)} mV²`,
    `n = ${n}: reading ${fx(S8.ys[n - 1], 3)} mV, gain K_n ${eqs(e[3])} ${fx(e[3], 4)}, estimate ${fx(e[1], 3)} mV (±2√P_n = ±${fx(2 * Math.sqrt(e[2]), 3)}), sample mean ${fx(T.ybar[n - 1][1], 3)} mV, true X = ${fx(S8.X, 3)} mV\nP_n ${eqs(e[2])} ${fx(e[2], 4)} mV², sample mean's σ_N²/n ${eqs(S8.sn ** 2 / n)} ${fx(S8.sn ** 2 / n, 4)} mV²`);
}
anim({ play: "b8p", once: "b8o", reset: "b8r", target: "cv8",
  step: (dt, once) => {
    if (once) add8(); else { S8.t += dt; if (S8.t > 0.35) { S8.t = 0; add8(); } }
    read8(); return S8.ys.length < S8.N;
  },
  onReset: () => { clear8(); read8(); }, draw: () => F8.repaint() });
// 다 찬 뒤 재생을 누르면 처음부터 다시 / pressing play when full starts over
$("b8p").addEventListener("click", () => { if (S8.ys.length >= S8.N) clear8(); });
$("b8x").addEventListener("click", () => { newX8(); read8(); F8.repaint(); });
bindRange("i8n", "o8n", v => fx(v, 1), v => { S8.sn = v; clear8(); read8(); F8.repaint(); });
newX8(); read8();
