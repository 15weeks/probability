/* 5장 expected value와 variance: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 5, expected value and variance: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 (PMF) = 파랑 (c.sig), simulation = 주황 (c.miss), 구하는 event·g(X) = 초록 (c.ok),
   평균에서의 거리·g(E[X]) = 빨강 (c.fa), 평균·fulcrum = 보라 (c.vio); 두 random variable은 X = 주황, Y = 초록
   theory blue, simulation orange, the event or g(X) green, distances from the mean and g(E[X]) red, means and fulcrums violet; two variables: X orange, Y green
   이 파일에서 새로 만든 도구 (공용 library가 아님) / helpers defined here (not in the shared library): pbox, range, legend, fulcrum, plankPMF, EVp */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const pbox = (P, m = {}) => ({ l: P.x + (m.l ?? 50), t: P.y + (m.t ?? 28), w: P.w - (m.l ?? 50) - (m.r ?? 14), h: P.h - (m.t ?? 28) - (m.b ?? 40) });
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const EVp = (xs, ps) => xs.reduce((a, x, i) => a + x * ps[i], 0);
const stripBox = (w, h) => ({ l: 14, t: 40, w: w - 24, h: h - 66 });   // 위 왼쪽 40 px는 번호 자리 / top-left 40 px kept for the badge
function legend(ctx, c, x, y, items) {
  items.forEach(([cl, s], i) => { alpha(ctx, 0.85, () => { ctx.fillStyle = cl; ctx.fillRect(x, y + i * 17, 12, 10); }); txt(ctx, s, x + 17, y + i * 17 + 9.5, { color: c.ink, size: 11.5 }); });
}
// fulcrum 삼각형: 끝이 (x, y), 아래로 넓어짐 / fulcrum triangle with its tip at (x, y), widening downwards
function fulcrum(ctx, x, y, s, color) { ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s, y + s * 1.5); ctx.lineTo(x + s, y + s * 1.5); ctx.closePath(); ctx.fill(); ctx.restore(); }
// 판자 위 PMF: 막대, 판자 (가로축), 평균에 선 fulcrum, 눈금 글자 / a PMF on a plank: bars, the plank (axis), a fulcrum at the mean, tick labels
function plankPMF(ctx, c, B, xr, xs, ps, color, mu, o = {}) {
  const ymax = o.ymax || Math.max(1e-9, ...ps) * 1.28, Q = new Plot(ctx, c, B, xr, [0, ymax]), y0 = Q.Y(0);
  Q.bars(xs, ps, { color, w: o.bw || 0.62, alpha: 0.85 });
  line(ctx, [[Q.X(xr[0]), y0 + 1.5], [Q.X(xr[1]), y0 + 1.5]], c.muted, 3);
  if (mu !== null && mu !== undefined) fulcrum(ctx, Q.X(mu), y0 + 3, o.fs || 9, o.fcol || c.vio);
  (o.xt || xs).forEach(v => { const it = Array.isArray(v) ? v : [v, fx(v, 2)]; txt(ctx, it[1], Q.X(it[0]), y0 + 30, { color: c.muted, size: 10.5, align: "center", mono: true }); });
  if (o.labels) {
    // 막대 사이 간격 (px)에 맞춰 자리수를 줄인다 / fewer digits when the bars are close together (px gap)
    const gap = xs.length > 1 ? Math.min(...xs.slice(1).map((x, i) => Q.X(x) - Q.X(xs[i]))) : 99, dg = gap >= 40 ? 3 : gap >= 27 ? 2 : -1;
    if (dg > 0) xs.forEach((x, i) => { if (ps[i] > 0.0005) txt(ctx, fx(ps[i], dg), Q.X(x), Q.Y(ps[i]) - 5, { color: c.ink, size: 10.5, align: "center", mono: true }); });
  }
  if (o.title) txt(ctx, o.title, B.l, B.t - 8, { color: c.ink, size: 12, w: "600" });
  return Q;
}

/* ---------- §1 fulcrum 위의 PMF: 막대 끌기, fulcrum 옮기기 / a PMF on a fulcrum: drag bars, move the fulcrum ---------- */
const XS1 = range(0, 10), YMAX1 = 0.8;
const PRE1 = {
  die: [0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
  bin: XS1.map(k => Dist.binom(10, 0.3).pmf(k)),
  delay: [0, 0.7, 0.2, 0, 0, 0, 0, 0, 0, 0, 0.1],
  ends: [0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0.5, 0]
};
const S1 = { p: [], mode: "auto", c: 3.5, Q: null };
const mean1 = () => EVp(XS1, S1.p);
function setPre1(k) { const w = PRE1[k], s = w.reduce((a, b) => a + b, 0); S1.p = w.map(v => v / s); S1.c = mean1(); }
setPre1("die");
const F1 = fig("cv1", w => H(w, 0.5, 330, 400), (ctx, w, h, c) => {
  const B = { l: 46, t: 34, w: w - 66, h: h - 112 }, Q = new Plot(ctx, c, B, [-0.7, 10.7], [0, YMAX1]); S1.Q = Q;
  const base = B.t + B.h, m = mean1(), cp = S1.mode === "auto" ? m : S1.c;
  // 기울기: torque에 비례하되 판자 끝이 눈금 글자까지 내려가지 않게 (끝에서 22 px 이하) / tilt ∝ torque, capped so the plank end drops at most 22 px (above the tick labels)
  const far = Math.max(Q.X(cp) - Q.X(-0.6), Q.X(10.6) - Q.X(cp), 1), amax = Math.atan(22 / far);
  const ang = S1.mode === "auto" ? 0 : clamp((m - cp) * 0.05, -amax, amax);
  [0.2, 0.4, 0.6, 0.8].forEach(v => { alpha(ctx, 0.5, () => line(ctx, [[B.l, Q.Y(v)], [B.l + B.w, Q.Y(v)]], c.line, 1)); txt(ctx, fx(v, 1), B.l - 6, Q.Y(v) + 4, { color: c.muted, size: 10.5, align: "right", mono: true }); });
  txt(ctx, S1.mode === "auto" ? tr("막대 높이 = 확률 (막대 위쪽을 끌어 바꾸기)", "bar height = probability (drag the top of a bar)") : tr("fulcrum (검은 삼각형)을 좌우로 끌기", "drag the fulcrum (black triangle) sideways"), B.l, 18, { color: c.ink, size: 12.5, w: "600" });
  const px = Q.X(cp), bw = (Q.X(1) - Q.X(0)) * 0.6;
  if (S1.mode === "move") line(ctx, [[Q.X(m), B.t], [Q.X(m), base + 26]], c.vio, 1.6, [5, 4]);   // 막대 밑에 깔리게 먼저 / first, so it stays under the bars
  ctx.save(); ctx.translate(px, base); ctx.rotate(ang);                 // 판자와 막대는 fulcrum을 중심으로 기운다 / plank and bars tilt about the fulcrum
  ctx.fillStyle = c.muted; ctx.fillRect(Q.X(-0.6) - px, 0, Q.X(10.6) - Q.X(-0.6), 6);
  XS1.forEach((x, i) => {
    const v = S1.p[i]; if (!(v > 0)) return; const hh = B.h * v / YMAX1, xl = Q.X(x) - px;
    alpha(ctx, 0.85, () => { ctx.fillStyle = c.sig; ctx.fillRect(xl - bw / 2, -hh, bw, hh); });
    const unit = Q.X(1) - Q.X(0); if (v >= 0.005 && unit >= 27) txt(ctx, fx(v, unit >= 40 ? 3 : 2), xl, -hh - 5, { color: c.ink, size: 10.5, align: "center", mono: true, halo: c.bg });
  });
  ctx.restore();
  fulcrum(ctx, px, base + 6, 13, S1.mode === "auto" ? c.vio : c.ink);
  line(ctx, [[Q.X(-0.7), base + 26], [Q.X(10.7), base + 26]], c.line, 1);
  XS1.forEach(x => txt(ctx, String(x), Q.X(x), base + 42, { color: c.muted, size: 10.5, align: "center", mono: true }));
  if (S1.mode === "move") {
    txt(ctx, `E[X] = ${fx(m, 3)}`, Q.X(m) + 6, B.t + 12, { color: c.vio, size: 12, w: "700" });
    txt(ctx, `c = ${fx(cp, 2)}`, px, base + 60, { color: c.ink, size: 12.5, w: "700", align: "center", mono: true });
  } else txt(ctx, `E[X] = ${fx(m, 3)}`, px, base + 60, { color: c.vio, size: 12.5, w: "700", align: "center" });
});
dragOn(F1, (x, y) => {
  const Q = S1.Q; if (!Q) return null;
  if (S1.mode === "move") return Math.abs(x - Q.X(S1.c)) < 24 && y > Q.b.t + Q.b.h - 24 ? "c" : null;
  const u = Q.ix(x), k = Math.round(u);
  if (k < 0 || k > 10 || Math.abs(u - k) > 0.45 || y < Q.b.t - 14 || y > Q.b.t + Q.b.h + 8) return null;
  return k;
}, (on, x, y) => {
  const Q = S1.Q;
  if (on === "c") { S1.c = clamp(Q.ix(x), -0.5, 10.5); upd1(); return; }
  const v = clamp(Q.iy(y), 0, YMAX1), rest = S1.p.reduce((a, b, i) => a + (i === on ? 0 : b), 0);
  S1.p = S1.p.map((q, i) => (i === on ? v : rest > 1e-9 ? q * (1 - v) / rest : (1 - v) / 10));
  if (S1.mode === "auto") S1.c = mean1();
  $("i1d").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false"));
  upd1();
});
function upd1() {
  const m = mean1(), nz = XS1.filter((x, i) => S1.p[i] > 1e-9);
  const terms = nz.length <= 4 ? nz.map(x => `${x} \\cdot ${fx(S1.p[x], 3)}`).join(" + ") + " = " : "";
  const mx = Math.max(...S1.p), modes = XS1.filter((x, i) => Math.abs(S1.p[i] - mx) < 1e-9);
  const parts = [{ tex: `E[X] = \\sum_x x\\,p(x) = ${terms}${fx(m, 3)}` }];
  if (modes.length === 1) parts.push(tr(`   가장 흔한 값 (mode) = ${modes[0]}`, `   most common value (mode) = ${modes[0]}`));
  if (S1.mode === "move") {
    const tq = m - S1.c;
    parts.push({ br: true }, tr("fulcrum c = ", "fulcrum c = "), { tex: `${fx(S1.c, 2)}:\\ \\sum_x (x - c)\\,p(x) = E[X] - c = ${fx(tq, 3)}` },
      tr(Math.abs(tq) < 0.005 ? "  → 수평" : tq > 0 ? "  → 오른쪽이 내려감" : "  → 왼쪽이 내려감", Math.abs(tq) < 0.005 ? "  → level" : tq > 0 ? "  → right side goes down" : "  → left side goes down"));
  }
  readMix("r1", parts); F1.repaint();
}
bindSeg("i1d", v => { setPre1(v); upd1(); });
bindSeg("i1m", v => { S1.mode = v; S1.c = v === "move" ? clamp(Math.round(mean1()) - 1.5, -0.5, 10.5) : mean1(); upd1(); });
upd1();

/* ---------- §2 running average 다섯 줄 (움직임) / five running averages (animated) ---------- */
const D2 = {
  die: { mu: 3.5, draw: R => R.int(1, 6), yr: [1, 6] },
  bern: { mu: 0.1, draw: R => R.bern(0.1), yr: [0, 0.6] },
  geom: { mu: 4, draw: R => R.geom(0.25), yr: [1, 10] },
  delay: { mu: 2.1, draw: R => { const u = R.u(); return u < 0.7 ? 1 : u < 0.9 ? 2 : 10; }, yr: [1, 7] }
};
const NMAX2 = 20000, RUNS2 = 5;
const S2 = { d: "die", R: rng(22), n: 0, sum: [], pts: [] };
function reset2() { S2.R.reseed(22); S2.n = 0; S2.sum = new Array(RUNS2).fill(0); S2.pts = Array.from({ length: RUNS2 }, () => []); }
function add2(m) {
  const D = D2[S2.d];
  for (let i = 0; i < m && S2.n < NMAX2; i++) {
    S2.n++; for (let r = 0; r < RUNS2; r++) S2.sum[r] += D.draw(S2.R);
    if (S2.n <= 40 || S2.n % Math.max(1, Math.floor(S2.n / 80)) === 0) for (let r = 0; r < RUNS2; r++) S2.pts[r].push([S2.n, S2.sum[r] / S2.n]);
  }
}
reset2();
const F2 = fig("cv2", w => H(w, 0.5, 300, 380), (ctx, w, h, c) => {
  const D = D2[S2.d], B = plotBox(w, h, { l: 50, t: 30, b: 44, r: 16 }), Q = new Plot(ctx, c, B, [0, Math.log10(NMAX2)], D.yr);
  Q.axes({ xt: [[0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10000"]], yt: niceTicks(D.yr[0], D.yr[1], 5), xlabel: tr("되풀이한 횟수 n (log 눈금)", "number of repetitions n (log scale)") });
  Q.hline(D.mu, { color: "vio", dash: [6, 4], lw: 2 });
  Q.label(Math.log10(NMAX2), D.mu, `E[X] = ${D.mu}`, { color: "vio", align: "right", dy: -7, size: 12, w: "700" });
  S2.pts.forEach((pts, r) => {
    const ps = S2.n ? pts.concat([[S2.n, S2.sum[r] / S2.n]]) : pts; if (!ps.length) return;
    Q.clip(() => line(ctx, ps.map(([n, a]) => [Q.X(Math.log10(n)), Q.Y(a)]), c.miss, 1.5));
    const [n, a] = ps[ps.length - 1]; if (a >= D.yr[0] && a <= D.yr[1]) dot(ctx, Q.X(Math.log10(n)), Q.Y(a), 3, c.miss);
  });
  txt(ctx, tr(`running average ${RUNS2}줄 (주황), n = ${S2.n.toLocaleString()}`, `${RUNS2} running averages (orange), n = ${S2.n.toLocaleString()}`), B.l, 18, { color: c.ink, size: 12.5, w: "600" });
});
function read2() {
  const D = D2[S2.d];
  if (!S2.n) { $("r2").textContent = tr(`E[X] = ${D.mu}. '▶ 재생'을 누르세요.`, `E[X] = ${D.mu}. Press '▶ Play'.`); return; }
  const av = S2.sum.map(s => s / S2.n), dev = Math.max(...av.map(a => Math.abs(a - D.mu)));
  $("r2").textContent = tr(`n = ${S2.n.toLocaleString()}: running average ${av.map(a => fx(a, 3)).join(", ")} (E[X] = ${D.mu}), E[X]에서 가장 먼 것 ${fx(dev, 3)}`,
    `n = ${S2.n.toLocaleString()}: running averages ${av.map(a => fx(a, 3)).join(", ")} (E[X] = ${D.mu}); farthest from E[X]: ${fx(dev, 3)}`);
}
bindSeg("i2d", v => { S2.d = v; reset2(); read2(); F2.repaint(); });
anim({ play: "b2p", once: "b2o", reset: "b2r", target: "cv2",
  step: (dt, once) => { add2(once ? 1000 : Math.max(1, Math.floor(S2.n * 0.015))); read2(); return S2.n < NMAX2; },
  onReset: () => { reset2(); read2(); }, draw: () => F2.repaint() });
read2();

/* ---------- §3 linearity: aX + b, 그리고 independent가 아닌 X + Y / linearity: aX + b, and a dependent X + Y ---------- */
const S3 = { v: "lin", a: 2, b: -1, p: 0.1 };
const pmfX3 = p => [(1 - p) ** 2, 2 * p * (1 - p), p * p];                                   // 오류 수 (bit 2개) / errors in 2 bits
const pmfS3 = p => [(1 - p) ** 3, 2 * p * (1 - p) ** 2, p * (1 - p) ** 2 + p * p * (1 - p), 2 * p * p * (1 - p), p ** 3];   // X + Y
const F3 = fig("cv3", w => (S3.v === "lin" ? H(w, 0.6, 380, 460) : (w >= 636 ? H(w, 0.36, 270, 320) : H(w, 1.25, 560, 700))), (ctx, w, h, c) => {
  if (S3.v === "lin") {
    const ph = (h - 8) / 2, Bt = { l: 30, t: 30, w: w - 50, h: ph - 72 }, Bb = { l: 30, t: ph + 38, w: w - 50, h: ph - 72 };
    const mX = 3.5, mY = S3.a * mX + S3.b, ys = new Map();
    range(1, 6).forEach(k => { const y = S3.a * k + S3.b; ys.set(y, (ys.get(y) || 0) + 1 / 6); });
    // 두 그림이 같은 x 눈금을 쓰고, 범위는 X와 Y를 모두 담는다 / both plots share one x scale wide enough for X and Y
    const ends = [1, 6, S3.a + S3.b, 6 * S3.a + S3.b], xr = [Math.min(...ends) - 1.5, Math.max(...ends) + 1.5], xt = niceTicks(xr[0] + 0.5, xr[1] - 0.5, 10);
    const yv = [...ys.keys()].sort((p, q) => p - q), yp = yv.map(y => ys.get(y)), bw = S3.a === 0 ? 0.7 : Math.min(0.7, Math.abs(S3.a) * 0.7);
    plankPMF(ctx, c, Bt, xr, range(1, 6), range(1, 6).map(() => 1 / 6), c.sig, mX, { ymax: 1.35 / 6, bw: 0.7, xt, labels: true, title: tr("X = 주사위 (파랑), fulcrum E[X] = 3.5", "X = a die (blue), fulcrum E[X] = 3.5") });
    plankPMF(ctx, c, Bb, xr, yv, yp, c.ok, mY, { ymax: Math.max(...yp) * 1.35, bw, xt, labels: true, title: tr(`Y = aX + b = ${fx(S3.a, 1)}X ${S3.b < 0 ? "−" : "+"} ${Math.abs(S3.b)} (초록), fulcrum aE[X] + b = ${fx(mY, 2)}`, `Y = aX + b = ${fx(S3.a, 1)}X ${S3.b < 0 ? "−" : "+"} ${Math.abs(S3.b)} (green), fulcrum aE[X] + b = ${fx(mY, 2)}`) });
  } else {
    const p = S3.p, P = panels(w, h, 3, 18, 200), px = pmfX3(p), ps = pmfS3(p);
    plankPMF(ctx, c, pbox(P[0], { l: 16, t: 30, b: 46, r: 10 }), [-0.6, 2.6], [0, 1, 2], px, c.miss, 2 * p, { ymax: 1.12, labels: true, title: tr("X: 1, 2번째 bit의 오류 수", "X: errors in bits 1–2") });
    plankPMF(ctx, c, pbox(P[1], { l: 16, t: 30, b: 46, r: 10 }), [-0.6, 2.6], [0, 1, 2], px, c.ok, 2 * p, { ymax: 1.12, labels: true, title: tr("Y: 2, 3번째 bit의 오류 수", "Y: errors in bits 2–3") });
    plankPMF(ctx, c, pbox(P[2], { l: 16, t: 30, b: 46, r: 10 }), [-0.6, 4.6], [0, 1, 2, 3, 4], ps, c.sig, 4 * p, { ymax: 1.12, labels: true, title: "X + Y" });
  }
});
function upd3() {
  if (S3.v === "lin") setTex("r3", `E[aX + b] = a\\,E[X] + b = ${fx(S3.a, 1)} \\cdot 3.5 ${S3.b < 0 ? "-" : "+"} ${Math.abs(S3.b)} = ${fx(S3.a * 3.5 + S3.b, 2)}`);
  else { const p = S3.p, ps = pmfS3(p), m = ps.reduce((a, q, k) => a + k * q, 0); setTex("r3", `E[X] + E[Y] = 2p + 2p = ${fx(2 * p, 3)} + ${fx(2 * p, 3)} = ${fx(4 * p, 3)}, \\qquad E[X+Y] = \\sum_k k\\,p_{X+Y}(k) = ${fx(m, 3)}`); }
  F3.repaint();
}
bindSeg("i3v", v => { S3.v = v; F3.w = 0; upd3(); });
bindRange("i3a", "o3a", v => fx(v, 1), v => { S3.a = v; upd3(); });
bindRange("i3b", "o3b", String, v => { S3.b = v; upd3(); });
bindRange("i3p", "o3p", v => fx(v, 2), v => { S3.p = v; upd3(); });
upd3();
// 유도 띠: outcome 8개의 X, Y / derivation strip: X and Y on 8 outcomes
const PEB3 = ["000", "001", "010", "011", "100", "101", "110", "111"], pX3 = s => +s[0] + +s[1], pY3 = s => +s[1] + +s[2];
fig("d3a", HS, (ctx, w, h, c) => {
  const cw = (w - 20) / 4, r = Math.min(17, cw * 0.36, (h - 110) / 4), y1 = 44 + r, ys = [y1, y1 + 2 * r + 24];
  PEB3.forEach((s, i) => {
    const x = 10 + cw * (i % 4) + cw / 2, y = ys[Math.floor(i / 4)];
    dot(ctx, x, y, r, c.bg, c.line);
    txt(ctx, s, x, y + 4, { color: c.ink, size: Math.min(11, r * 0.62), align: "center", mono: true, w: "700" });
    txt(ctx, String(pX3(s)), x - 7, y + r + 14, { color: c.miss, size: 12.5, align: "center", w: "700", mono: true });
    txt(ctx, String(pY3(s)), x + 7, y + r + 14, { color: c.ok, size: 12.5, align: "center", w: "700", mono: true });
  });
  txt(ctx, tr("X (주황), Y (초록)", "X (orange), Y (green)"), w - 8, h - 6, { color: c.muted, size: 11, align: "right" });
});
fig("d3b", HS, (ctx, w, h, c) => {
  const Q = new Plot(ctx, c, stripBox(w, h), [0.4, 8.6], [0, 4.6]);
  Q.axes({ xt: [], yt: [], grid: false });
  PEB3.forEach((s, i) => {
    const x0 = Q.X(i + 1 - 0.33), bw = Q.X(i + 1 + 0.33) - x0, X = pX3(s), Y = pY3(s);
    if (X) alpha(ctx, 0.85, () => { ctx.fillStyle = c.miss; ctx.fillRect(x0, Q.Y(X), bw, Q.Y(0) - Q.Y(X)); });
    if (Y) alpha(ctx, 0.85, () => { ctx.fillStyle = c.ok; ctx.fillRect(x0, Q.Y(X + Y), bw, Q.Y(X) - Q.Y(X + Y)); });
    txt(ctx, String(X + Y), Q.X(i + 1), Q.Y(0) + 14, { color: c.muted, size: 10.5, align: "center", mono: true });
  });
  txt(ctx, "Σ = 16 → 16/8 = 2", 18, 58, { color: c.ink, size: 12, w: "700", mono: true });
});
fig("d3c", HS, (ctx, w, h, c) => {
  const rh = (h - 44) / 2;
  [[pX3, c.miss, "Σ X = 8 → 1"], [pY3, c.ok, "Σ Y = 8 → 1"]].forEach(([f, col, lab], j) => {
    const top = 44 + j * rh, Q = new Plot(ctx, c, { l: 14, t: top + 16, w: w - 24, h: rh - 22 }, [0.4, 8.6], [0, 2.1]);
    line(ctx, [[Q.X(0.4), Q.Y(0)], [Q.X(8.6), Q.Y(0)]], c.line, 1);
    PEB3.forEach((s, i) => { const v = f(s); if (v) alpha(ctx, 0.85, () => { ctx.fillStyle = col; ctx.fillRect(Q.X(i + 1 - 0.33), Q.Y(v), Q.X(i + 1 + 0.33) - Q.X(i + 1 - 0.33), Q.Y(0) - Q.Y(v)); }); });
    txt(ctx, lab, 18, top + 10, { color: col, size: 12, w: "700", mono: true });
  });
});

/* ---------- §4 indicator: 무작위 배달의 fixed point (움직임) / indicators: fixed points of a random delivery (animated) ---------- */
const DER4 = [1, 0]; for (let m = 2; m <= 12; m++) DER4.push((m - 1) * (DER4[m - 1] + DER4[m - 2]));   // derangement 수 / derangement numbers
const pmfN4 = (n, k) => Num.choose(n, k) * DER4[n - k] / Num.fact(n);
const S4 = { n: 8, R: rng(44), perm: null, hist: [], rounds: 0, sum: 0, zero: 0, t: 0 };
function reset4() { S4.R.reseed(44); S4.perm = null; S4.hist = []; S4.rounds = 0; S4.sum = 0; S4.zero = 0; S4.t = 0; }
function round4() {
  const pm = S4.R.shuffle(range(0, S4.n - 1)); S4.perm = pm;
  const N = pm.filter((v, i) => v === i).length; S4.hist[N] = (S4.hist[N] || 0) + 1; S4.rounds++; S4.sum += N; if (!N) S4.zero++;
}
function step4(dt, once) {
  if (once) { for (let i = 0; i < 1000; i++) round4(); return true; }
  if (S4.rounds < 25) { S4.t += dt; if (S4.t > 0.45 || !S4.perm) { S4.t = 0; round4(); } }   // 처음 25판은 천천히 / the first 25 rounds slowly
  else for (let i = 0; i < 20; i++) round4();
  return S4.rounds < 200000;
}
const F4 = fig("cv4", w => H(w, 0.72, 430, 540), (ctx, w, h, c) => {
  const n = S4.n, gap = Math.min(62, (w - 60) / n), x0 = (w - gap * (n - 1)) / 2, r = Math.min(13, gap * 0.38), yP = 50, yA = 150;
  txt(ctx, tr("packet (위) → 주소 (아래): 무작위 배달", "packets (top) → addresses (bottom): random delivery"), 14, 18, { color: c.ink, size: 12.5, w: "600" });
  const N = S4.perm ? S4.perm.filter((v, i) => v === i).length : null;
  if (S4.perm) S4.perm.forEach((j, i) => { const fxd = i === j; line(ctx, [[x0 + i * gap, yP + r], [x0 + j * gap, yA - r]], fxd ? c.ok : c.muted, fxd ? 3 : 1.1); });
  for (let i = 0; i < n; i++) {
    const x = x0 + i * gap, fxd = S4.perm && S4.perm[i] === i;
    dot(ctx, x, yP, r, c.bg, c.sig); txt(ctx, String(i + 1), x, yP + 4, { color: c.sig, size: 11, align: "center", mono: true, w: "700" });
    ctx.save(); ctx.fillStyle = fxd ? c.okwash : c.bg; ctx.strokeStyle = fxd ? c.ok : c.line; ctx.lineWidth = fxd ? 2 : 1; ctx.fillRect(x - r, yA - r, 2 * r, 2 * r); ctx.strokeRect(x - r, yA - r, 2 * r, 2 * r); ctx.restore();
    txt(ctx, String(i + 1), x, yA + 4, { color: c.ink, size: 11, align: "center", mono: true });
    if (S4.perm) txt(ctx, fxd ? "1" : "0", x, yA + r + 17, { color: fxd ? c.ok : c.muted, size: 12, align: "center", mono: true, w: fxd ? "700" : "400" });
  }
  txt(ctx, "I:", x0 - r - 8, yA + r + 17, { color: c.muted, size: 12, align: "right", it: true });
  if (N !== null) {
    const lab = `N = Σ I = ${N}`, lw = txtW(ctx, lab, { size: 12.5, w: "700", mono: true }), right = x0 + (n - 1) * gap + r + 14;
    if (right + lw < w - 8) txt(ctx, lab, w - 10, yA + r + 17, { color: c.ok, size: 12.5, align: "right", w: "700", mono: true });
    else txt(ctx, lab, w / 2, yA + r + 37, { color: c.ok, size: 12.5, align: "center", w: "700", mono: true });
  }
  const B = { l: 52, t: yA + r + 56, w: w - 72, h: h - (yA + r + 56) - 42 }, kmax = Math.min(n, 6), xs = range(0, kmax);
  const rel = xs.map(k => (S4.rounds ? (S4.hist[k] || 0) / S4.rounds : 0)), ex = xs.map(k => pmfN4(n, k)), ymax = Math.max(...rel, ...ex) * 1.2;
  const Q = new Plot(ctx, c, B, [-0.6, kmax + 0.6], [0, ymax]);
  Q.axes({ xt: xs, yt: niceTicks(0, ymax, 4), xlabel: tr("fixed point 수 N", "number of fixed points N") });
  if (S4.rounds) Q.bars(xs, rel, { color: "miss", w: 0.6, alpha: 0.7 });
  xs.forEach((k, i) => dot(ctx, Q.X(k), Q.Y(ex[i]), 4.5, c.sig));
  Q.vline(1, { color: "vio", dash: null, lw: 2.2 });
  if (S4.rounds) Q.vline(S4.sum / S4.rounds, { color: "miss", dash: [5, 4], lw: 1.8 });
  Q.legend([["sig", tr("정확한 PMF", "exact PMF")], ["miss", tr(`simulation ${S4.rounds.toLocaleString()}번`, `simulation, ${S4.rounds.toLocaleString()} rounds`)], ["vio", "E[N] = 1"]], { w: 170 });
});
function read4() {
  const n = S4.n, p0 = pmfN4(n, 0);
  if (!S4.rounds) { $("r4").textContent = tr(`n = ${n}: E[N] = n · (1/n) = 1, P(N = 0) = ${fx(p0, 4)}. '▶ 재생'을 누르세요.`, `n = ${n}: E[N] = n · (1/n) = 1, P(N = 0) = ${fx(p0, 4)}. Press '▶ Play'.`); return; }
  $("r4").textContent = tr(`${S4.rounds.toLocaleString()}번: 평균 fixed point ${fx(S4.sum / S4.rounds, 3)}개 (이론 1), fixed point가 없던 비율 ${fx(S4.zero / S4.rounds, 4)} (정확한 값 ${fx(p0, 4)})`,
    `${S4.rounds.toLocaleString()} rounds: mean ${fx(S4.sum / S4.rounds, 3)} fixed points (theory 1); fraction with none ${fx(S4.zero / S4.rounds, 4)} (exact ${fx(p0, 4)})`);
}
bindRange("i4n", "o4n", String, v => { S4.n = v; reset4(); read4(); F4.repaint(); });
anim({ play: "b4p", once: "b4o", reset: "b4r", target: "cv4",
  step: (dt, once) => { const more = step4(dt, once); read4(); return more; },
  onReset: () => { reset4(); read4(); }, draw: () => F4.repaint() });
read4();
// 유도 띠: bit마다 indicator → 하나의 평균 p → 합 np / derivation strip: one indicator per bit → its mean p → the sum np
const ERR4 = [2, 5];
fig("d4a", HS, (ctx, w, h, c) => {
  const cw = Math.min(26, (w - 40) / 8), x0 = (w - cw * 8) / 2 + 8, y0 = Math.max(48, Math.round((h - cw - 70) / 2) + 12);
  for (let i = 0; i < 8; i++) {
    const on = ERR4.includes(i + 1), x = x0 + i * cw;
    ctx.save(); ctx.fillStyle = on ? c.fa : c.bg; ctx.globalAlpha = on ? 0.85 : 1; ctx.fillRect(x, y0, cw - 2, cw - 2); ctx.restore();
    ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(x + 0.5, y0 + 0.5, cw - 3, cw - 3); ctx.restore();
    txt(ctx, on ? "1" : "0", x + cw / 2 - 1, y0 + cw + 18, { color: on ? c.fa : c.muted, size: 13, align: "center", mono: true, w: "700" });
  }
  txt(ctx, "bit", x0 - 6, y0 + cw / 2 + 3, { color: c.muted, size: 11, align: "right" });
  txt(ctx, "I", x0 - 6, y0 + cw + 18, { color: c.muted, size: 12, align: "right", it: true });
  txt(ctx, "X = 2", w / 2, y0 + cw + 50, { color: c.ink, size: 13, align: "center", w: "700", mono: true });
});
fig("d4b", HS, (ctx, w, h, c) => {
  const Q = plankPMF(ctx, c, { l: 20, t: 44, w: w - 40, h: h - 100 }, [-0.7, 1.7], [0, 1], [0.9, 0.1], c.sig, 0.1, { ymax: 1.1, bw: 0.5, xt: [[0, "0"], [1, "1"]] });
  txt(ctx, "1 − p", Q.X(0), Q.Y(0.9) - 6, { color: c.sig, size: 11.5, align: "center", w: "600" });
  txt(ctx, "p", Q.X(1), Q.Y(0.1) - 6, { color: c.fa, size: 12, align: "center", w: "700", it: true });
  txt(ctx, "E[I] = p = 0.1", w / 2, h - 10, { color: c.vio, size: 12, align: "center", w: "700", mono: true });
});
fig("d4c", HS, (ctx, w, h, c) => {
  const B = Dist.binom(8, 0.1), xs = range(0, 8);
  plankPMF(ctx, c, { l: 14, t: 44, w: w - 24, h: h - 100 }, [-0.6, 8.6], xs, xs.map(k => B.pmf(k)), c.sig, 0.8, { ymax: 0.5, bw: 0.62, xt: [0, 2, 4, 6, 8] });
  txt(ctx, "E[X] = 8p = 0.8", w / 2, h - 10, { color: c.vio, size: 12, align: "center", w: "700", mono: true });
});

/* ---------- §5 LOTUS: V에서 g(V)로 가는 화살표 / LOTUS: arrows from V to g(V) ---------- */
const LV5 = [-3, -1, 1, 3];
const G5 = {
  sq: { f: v => v * v, tex: "V^2", lab: "V²", xr: [-0.6, 9.6], xt: [0, 1, 4, 9] },
  abs: { f: v => Math.abs(v), tex: "|V|", lab: "|V|", xr: [-0.6, 3.6], xt: [0, 1, 2, 3] },
  half: { f: v => Math.max(v, 0), tex: "\\max(V, 0)", lab: "max(V, 0)", xr: [-0.6, 3.6], xt: [0, 1, 2, 3] }
};
const P5 = { eq: [0.25, 0.25, 0.25, 0.25], in: [0.1, 0.4, 0.4, 0.1] };
const S5 = { g: "sq", pm: "eq" };
const F5 = fig("cv5", w => H(w, 0.62, 380, 460), (ctx, w, h, c) => {
  const G = G5[S5.g], ps = P5[S5.pm], EV = EVp(LV5, ps), gm = new Map();
  LV5.forEach((v, i) => gm.set(G.f(v), (gm.get(G.f(v)) || 0) + ps[i]));
  const gv = [...gm.keys()].sort((a, b) => a - b), gp = gv.map(v => gm.get(v)), Eg = EVp(gv, gp);
  const Ht = Math.max(70, (h - 200) / 2), Bt = { l: 40, t: 32, w: w - 60, h: Ht }, Bb = { l: 40, t: 32 + Ht + 112, w: w - 60, h: Ht }, g0 = G.f(EV);
  const Qt = plankPMF(ctx, c, Bt, [-4, 4], LV5, ps, c.sig, EV, { ymax: 0.55, bw: 0.7, labels: true, title: tr(`V의 PMF (fulcrum E[V] = ${fx(EV, 2)})`, `PMF of V (fulcrum E[V] = ${fx(EV, 2)})`), xt: LV5.map(v => [v, (v > 0 ? "" : "−") + Math.abs(v)]) });
  const Qb = plankPMF(ctx, c, Bb, G.xr, gv, gp, c.ok, Eg, { ymax: 1.15, bw: 0.5, labels: true, title: tr(`g(V) = ${G.lab}의 PMF (fulcrum E[g(V)] = ${fx(Eg, 2)}); 빨간 ◆ = g(E[V]) = ${fx(g0, 2)}`, `PMF of g(V) = ${G.lab} (fulcrum E[g(V)] = ${fx(Eg, 2)}); red ◆ = g(E[V]) = ${fx(g0, 2)}`), xt: G.xt });
  LV5.forEach(v => arrow(ctx, Qt.X(v), Qt.Y(0) + 38, Qb.X(G.f(v)), Bb.t - 27, c.muted, 1.3, 8));
  const xg = Qb.X(g0);
  const yd = Qb.Y(0) + 13;   // 판자 바로 아래 (막대에 가리지 않게) / just below the plank, so a bar cannot hide it
  ctx.save(); ctx.fillStyle = c.fa; ctx.beginPath(); ctx.moveTo(xg, yd - 6); ctx.lineTo(xg + 6, yd); ctx.lineTo(xg, yd + 6); ctx.lineTo(xg - 6, yd); ctx.closePath(); ctx.fill(); ctx.restore();
});
function upd5() {
  const G = G5[S5.g], ps = P5[S5.pm], EV = EVp(LV5, ps), Eg = LV5.reduce((a, v, i) => a + G.f(v) * ps[i], 0);
  const terms = LV5.map((v, i) => `${fx(G.f(v), 2)} \\cdot ${fx(ps[i], 2)}`).join(" + ");
  setTex("r5", `E[${G.tex}] = \\sum_v g(v)\\,p(v) = ${terms} = ${fx(Eg, 3)}, \\qquad g(E[V]) = g(${fx(EV, 2)}) = ${fx(G.f(EV), 2)}`);
  F5.repaint();
}
bindSeg("i5g", v => { S5.g = v; upd5(); });
bindSeg("i5p", v => { S5.pm = v; upd5(); });
upd5();

/* ---------- §6 variance: 3 level 신호의 퍼짐 / variance: the spread of a 3-level signal ---------- */
const S6 = { mu: 3, d: 2, q: 0.5 };
const XR6 = [-3.6, 9.6];
const F6 = fig("cv6", w => H(w, 0.62, 380, 460), (ctx, w, h, c) => {
  const { mu, d, q } = S6, v2 = q * d * d, sd = Math.sqrt(v2);
  const xs = d > 0 ? [mu - d, mu, mu + d] : [mu], ps = d > 0 ? [q / 2, 1 - q, q / 2] : [1];
  const ph = (h - 10) / 2, B1 = { l: 50, t: 30, w: w - 70, h: ph - 64 }, B2 = { l: 50, t: ph + 40, w: w - 70, h: ph - 72 };
  const Q1 = new Plot(ctx, c, B1, XR6, [0, 1.22]);
  Q1.axes({ xt: niceTicks(-3, 9, 12), yt: [0, 0.5, 1] });
  alpha(ctx, 0.13, () => { ctx.fillStyle = c.vio; ctx.fillRect(Q1.X(mu - sd), B1.t, Q1.X(mu + sd) - Q1.X(mu - sd), B1.h); });
  Q1.bars(xs, ps, { color: "sig", w: 0.5, alpha: 0.85 });
  xs.forEach((x, i) => { if (ps[i] > 0.0005) txt(ctx, fx(ps[i], 3), Q1.X(x) + (x === mu ? 8 : 0), Q1.Y(ps[i]) - 6, { color: c.ink, size: 10.5, align: x === mu ? "left" : "center", mono: true, halo: c.bg }); });
  Q1.vline(mu, { color: "vio", dash: null, lw: 2 });
  if (d > 0) [-1, 1].forEach(s => { arrow(ctx, Q1.X(mu), Q1.Y(1.08), Q1.X(mu + s * d), Q1.Y(1.08), c.fa, 1.8, 8); });
  if (d > 0) txt(ctx, `d = ${fx(d, 2)}`, Q1.X(mu + d / 2), Q1.Y(1.08) - 6, { color: c.fa, size: 11.5, align: "center", w: "700" });
  txt(ctx, tr(`PMF와 평균 μ = ${fx(mu, 2)} (보라), 띠 = μ ± σ`, `PMF with mean μ = ${fx(mu, 2)} (violet); band = μ ± σ`), B1.l, 18, { color: c.ink, size: 12, w: "600" });
  const Q2 = new Plot(ctx, c, B2, XR6, [0, 4.8]);
  Q2.axes({ xt: niceTicks(-3, 9, 12), yt: [0, 2, 4], xlabel: "x" });
  if (d > 0) Q2.bars([mu - d, mu + d], [d * d * q / 2, d * d * q / 2], { color: "fa", w: 0.5, alpha: 0.8 });
  txt(ctx, tr(`(x − μ)² p(x): 합 = Var = ${fx(v2, 3)}`, `(x − μ)² p(x): total = Var = ${fx(v2, 3)}`), B2.l, B2.t - 8, { color: c.fa, size: 12, w: "700" });
});
function upd6() { const { mu, d, q } = S6, v2 = q * d * d; setTex("r6", `\\mu = ${fx(mu, 2)},\\quad \\mathrm{Var} = q\\,d^2 = ${fx(q, 2)} \\cdot ${fx(d, 2)}^2 = ${fx(v2, 4)},\\quad \\sigma = ${fx(Math.sqrt(v2), 4)}`); F6.repaint(); }
bindRange("i6m", "o6m", v => fx(v, 1), v => { S6.mu = v; upd6(); });
bindRange("i6d", "o6d", v => fx(v, 2), v => { S6.d = v; upd6(); });
bindRange("i6q", "o6q", v => fx(v, 2), v => { S6.q = v; upd6(); });
upd6();
// 유도 띠: 정사각형 → 직사각형 지우기 → E[X²] = μ² + Var / derivation strip: the square → rectangles cancel → E[X²] = μ² + Var
fig("d6a", HS, (ctx, w, h, c) => {
  const S = Math.min(w - 90, h - 70), x0 = (w - S) / 2 + 8, y0 = 46, a = S * 0.62, b = S - a;
  const box = (x, y, ww, hh, col, al) => alpha(ctx, al, () => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); });
  box(x0, y0, a, a, c.vio, 0.35); box(x0 + a, y0, b, a, c.miss, 0.35); box(x0, y0 + a, a, b, c.miss, 0.35); box(x0 + a, y0 + a, b, b, c.fa, 0.45);
  ctx.save(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.2; ctx.strokeRect(x0, y0, S, S); ctx.beginPath(); ctx.moveTo(x0 + a, y0); ctx.lineTo(x0 + a, y0 + S); ctx.moveTo(x0, y0 + a); ctx.lineTo(x0 + S, y0 + a); ctx.stroke(); ctx.restore();
  txt(ctx, "μ²", x0 + a / 2, y0 + a / 2 + 5, { color: c.ink, size: 14, align: "center", w: "700" });
  txt(ctx, "(x − μ)²", x0 + a + b / 2, y0 + a + b / 2 + 4, { color: c.ink, size: 10, align: "center", w: "700" });
  txt(ctx, "μ", x0 + a / 2, y0 - 6, { color: c.muted, size: 12, align: "center", it: true });
  txt(ctx, "x − μ", x0 + a + b / 2, y0 - 6, { color: c.muted, size: 11, align: "center" });
  txt(ctx, "μ", x0 - 6, y0 + a / 2 + 4, { color: c.muted, size: 12, align: "right", it: true });
  txt(ctx, "x − μ", x0 - 6, y0 + a + b / 2 + 4, { color: c.muted, size: 11, align: "right" });
});
fig("d6b", HS, (ctx, w, h, c) => {
  const Q = new Plot(ctx, c, stripBox(w, h), [0.4, 6.6], [-0.5, 0.5]), vals = range(1, 6).map(k => (k - 3.5) / 6);
  line(ctx, [[Q.X(0.4), Q.Y(0)], [Q.X(6.6), Q.Y(0)]], c.muted, 1.4);
  vals.forEach((v, i) => { const k = i + 1, y0 = Q.Y(0), y1 = Q.Y(v); alpha(ctx, 0.75, () => { ctx.fillStyle = c.miss; ctx.fillRect(Q.X(k - 0.3), Math.min(y0, y1), Q.X(k + 0.3) - Q.X(k - 0.3), Math.abs(y1 - y0)); }); txt(ctx, String(k), Q.X(k), Q.Y(-0.5) + 14, { color: c.muted, size: 10.5, align: "center", mono: true }); });
  txt(ctx, "−5/12", Q.X(1.34), Q.Y(vals[0]) + 4, { color: c.miss, size: 10.5, mono: true });   // 막대 2가 더 짧아 그 아래가 비어 있다 / bar 2 is shorter, so the space below it is free
  Q.label(6, vals[5], "5/12", { color: "miss", dy: -5, align: "center", size: 10.5, mono: true });
  txt(ctx, tr("합 = 0", "sum = 0"), 18, 58, { color: c.ink, size: 12, w: "700" });
});
fig("d6c", HS, (ctx, w, h, c) => {
  const L = 20, W = w - 40, tot = 91 / 6, X = v => L + W * v / tot, y = Math.round(h / 2) - 6, bh = 34;
  alpha(ctx, 0.5, () => { ctx.fillStyle = c.vio; ctx.fillRect(X(0), y, X(49 / 4) - X(0), bh); });
  alpha(ctx, 0.6, () => { ctx.fillStyle = c.fa; ctx.fillRect(X(49 / 4), y, X(tot) - X(49 / 4), bh); });
  ctx.save(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1; ctx.strokeRect(X(0), y, X(tot) - X(0), bh); ctx.restore();
  txt(ctx, "μ² = 49/4", (X(0) + X(49 / 4)) / 2, y + bh / 2 + 4, { color: c.ink, size: 12, align: "center", w: "700" });
  txt(ctx, "Var = 35/12", X(tot), y + bh + 18, { color: c.fa, size: 11.5, align: "right", w: "700" });
  txt(ctx, "E[X²] = 91/6", X(0), y - 10, { color: c.ink, size: 12.5, w: "700" });
});

/* ---------- §7 binomial·geometric의 평균과 μ ± σ / the mean and μ ± σ of the binomial and geometric ---------- */
const S7 = { v: "bin", n: 20, p: 0.25 };
const F7 = fig("cv7", w => H(w, 0.5, 300, 380), (ctx, w, h, c) => {
  const geo = S7.v === "geom", p = S7.p, n = S7.n, D = geo ? Dist.geom(p) : Dist.binom(n, p), mu = D.mean, sd = Math.sqrt(D.var);
  let k0 = geo ? 1 : 0, k1 = geo ? 1 : n;
  if (geo) { while (k1 < 80 && 1 - D.cdf(k1) > 0.002) k1++; k1 = Math.max(k1, 6); }
  else { while (k0 < n && D.pmf(k0) < 1e-4 && k0 < mu - 2) k0++; while (k1 > 0 && D.pmf(k1) < 1e-4 && k1 > mu + 2) k1--; }
  const xs = range(k0, k1), ps = xs.map(k => D.pmf(k)), ymax = Math.max(...ps) * 1.25;
  const B = plotBox(w, h, { l: 54, t: 30, b: 44, r: 16 }), Q = new Plot(ctx, c, B, [k0 - 0.6, k1 + 0.6], [0, ymax]);
  Q.axes({ xt: xs.length <= 21 ? xs : niceTicks(k0, k1, 10), yt: niceTicks(0, ymax, 4), xlabel: geo ? tr("전송 횟수 k", "transmissions k") : tr("오류 개수 k", "number of errors k") });
  Q.clip(() => alpha(ctx, 0.13, () => { ctx.fillStyle = c.vio; ctx.fillRect(Q.X(mu - sd), B.t, Q.X(mu + sd) - Q.X(mu - sd), B.h); }));
  Q.bars(xs, ps, { color: k => (Math.abs(k - mu) <= sd + 1e-9 ? c.ok : c.sig), w: Math.min(0.7, 0.7), alpha: 0.85 });
  Q.vline(mu, { color: "vio", dash: null, lw: 2.2 });
  Q.label(mu, ymax, ` μ = ${fx(mu, 3)}`, { color: "vio", dy: 14, size: 12, w: "700" });
  txt(ctx, geo ? `Geom(${fx(p, 2)})` : `Bin(${n}, ${fx(p, 2)})`, B.l, 18, { color: c.ink, size: 12.5, w: "600" });
  legend(ctx, c, B.l + B.w - 170, B.t + 6, [[c.ok, tr("|k − μ| ≤ σ인 막대", "bars with |k − μ| ≤ σ")], [c.vio, tr("μ와 μ ± σ 띠", "μ and the μ ± σ band")]]);
});
function upd7() {
  const geo = S7.v === "geom", p = S7.p, n = S7.n, D = geo ? Dist.geom(p) : Dist.binom(n, p), mu = D.mean, sd = Math.sqrt(D.var);
  let inside = 0; for (let k = Math.max(geo ? 1 : 0, Math.ceil(mu - sd - 1e-9)); k <= Math.floor(mu + sd + 1e-9); k++) inside += D.pmf(k);
  setTex("r7", geo ? `E[X] = \\tfrac1p = ${fx(mu, 3)},\\ \\ \\mathrm{Var} = \\tfrac{1-p}{p^2} = ${fx(D.var, 3)},\\ \\ \\sigma = ${fx(sd, 3)},\\ \\ P(|X - \\mu| \\le \\sigma) = ${fx(inside, 4)}`
    : `E[X] = np = ${fx(mu, 3)},\\ \\ \\mathrm{Var} = np(1-p) = ${fx(D.var, 3)},\\ \\ \\sigma = ${fx(sd, 3)},\\ \\ P(|X - \\mu| \\le \\sigma) = ${fx(inside, 4)}`);
  F7.repaint();
}
bindSeg("i7v", v => { S7.v = v; upd7(); });
bindRange("i7n", "o7n", String, v => { S7.n = v; upd7(); });
bindRange("i7p", "o7p", v => fx(v, 2), v => { S7.p = v; upd7(); });
upd7();
// 유도 띠: 첫 전송 tree → E[X] = 1/p → μ ± σ / derivation strip: first-transmission tree → E[X] = 1/p → μ ± σ
fig("d7a", HS, (ctx, w, h, c) => {
  const x0 = 34, y0 = h / 2 + 8, x1 = w * 0.52, yS = 58, yF = h - 40;
  dot(ctx, x0, y0, 6, c.ink);
  arrow(ctx, x0 + 6, y0 - 4, x1 - 14, yS + 4, c.ok, 2, 8); arrow(ctx, x0 + 6, y0 + 4, x1 - 14, yF - 4, c.fa, 2, 8);
  txt(ctx, "p", (x0 + x1) / 2 - 14, (y0 + yS) / 2 - 8, { color: c.ok, size: 13, w: "700", it: true });
  txt(ctx, "1 − p", (x0 + x1) / 2 - 22, (y0 + yF) / 2 + 26, { color: c.fa, size: 12.5, w: "700", align: "center" });
  dot(ctx, x1, yS, 12, c.ok); txt(ctx, "S", x1, yS + 4.5, { color: "#fff", size: 12, align: "center", w: "700" });
  dot(ctx, x1, yF, 12, c.fa); txt(ctx, "F", x1, yF + 4.5, { color: "#fff", size: 12, align: "center", w: "700" });
  txt(ctx, "X = 1", x1 + 18, yS + 4, { color: c.ok, size: 12, w: "700", mono: true });
  txt(ctx, "X = 1 + X′", x1 + 18, yF + 4, { color: c.fa, size: 12, w: "700", mono: true });
  line(ctx, [[x1, yF - 14], [x1 + 16, y0 + 6], [x0 + 16, y0 + 6]], c.muted, 1.2, [4, 3]);
  txt(ctx, tr("처음부터 다시", "start over"), x1 + 20, y0 + 10, { color: c.muted, size: 10.5 });
});
fig("d7b", HS, (ctx, w, h, c) => {
  const Q = new Plot(ctx, c, { l: 34, t: 40, w: w - 48, h: h - 70 }, [0, 1], [0, 10.5]);
  Q.axes({ xt: [0, 0.25, 0.5, 1], yt: [0, 4, 8], grid: false });
  Q.curve(p => 1 / p, 0.095, 1, { color: "vio", lw: 2.2 });
  Q.seg(0.25, 0, 0.25, 4, { color: "muted", lw: 1, dash: [4, 3] }); Q.seg(0, 4, 0.25, 4, { color: "muted", lw: 1, dash: [4, 3] });
  dot(ctx, Q.X(0.25), Q.Y(4), 5, c.vio);
  Q.label(0.25, 4, "p = 0.25 → 4", { color: "vio", dx: 8, dy: -6, size: 11.5, w: "700" });
  Q.label(0.62, 1 / 0.62, "E[X] = 1/p", { color: "vio", dx: 4, dy: -10, size: 11.5 });
});
fig("d7c", HS, (ctx, w, h, c) => {
  const p = 0.25, D = Dist.geom(p), mu = 4, sd = Math.sqrt(12), xs = range(1, 14), Q = new Plot(ctx, c, stripBox(w, h), [0.4, 14.6], [0, 0.3]);
  Q.axes({ xt: [1, 4, 7, 10, 13], yt: [], grid: false });
  alpha(ctx, 0.13, () => { ctx.fillStyle = c.vio; ctx.fillRect(Q.X(mu - sd), Q.b.t, Q.X(mu + sd) - Q.X(mu - sd), Q.b.h); });
  Q.bars(xs, xs.map(k => D.pmf(k)), { color: k => (Math.abs(k - mu) <= sd ? c.ok : c.sig), w: 0.62 });
  Q.vline(mu, { color: "vio", dash: null, lw: 2 });
  txt(ctx, "μ = 4, σ = 3.4641", w - 10, 52, { color: c.vio, size: 11.5, align: "right", w: "700", mono: true });
});

/* ---------- §8 DC + AC power (움직임) / DC + AC power (animated) ---------- */
const NZ8 = [[-2, 1 / 16], [-1, 4 / 16], [0, 6 / 16], [1, 4 / 16], [2, 1 / 16]];   // 평균 0, variance 1인 noise / noise with mean 0, variance 1
const S8 = { mu: 2, s: 1, R: rng(88), v: [], n: 0, sq: 0, t: 0 };
function reset8() { S8.R.reseed(88); S8.v = []; S8.n = 0; S8.sq = 0; S8.t = 0; }
function sample8() {
  const u = S8.R.u(); let acc = 0, z = 2; for (const [val, pr] of NZ8) { acc += pr; if (u < acc) { z = val; break; } }
  const x = S8.mu + S8.s * z; S8.v.push(x); if (S8.v.length > 90) S8.v.shift(); S8.n++; S8.sq += x * x;
}
const F8 = fig("cv8", w => (w >= 640 ? H(w, 0.42, 300, 380) : H(w, 1.1, 560, 700)), (ctx, w, h, c) => {
  const wide = w >= 640, L = wide ? { x: 0, y: 0, w: w * 0.64, h } : { x: 0, y: 0, w, h: h * 0.55 }, R = wide ? { x: w * 0.64 + 18, y: 0, w: w * 0.36 - 18, h } : { x: 0, y: h * 0.55 + 10, w, h: h * 0.45 - 10 };
  const { mu, s } = S8, BL = pbox(L, { l: 46, t: 30, b: 40, r: 10 }), Q = new Plot(ctx, c, BL, [0, 91], [-6.5, 7.5]);
  Q.axes({ xt: [], yt: [-6, -4, -2, 0, 2, 4, 6], xlabel: tr("시간 (sample 순서) →", "time (sample order) →") });
  alpha(ctx, 0.13, () => { ctx.fillStyle = c.vio; ctx.fillRect(BL.l, Q.Y(mu + s), BL.w, Q.Y(mu - s) - Q.Y(mu + s)); });
  Q.hline(0, { color: "muted", dash: null, lw: 1 });
  Q.hline(mu, { color: "vio", dash: null, lw: 2.2 });
  if (S8.v.length > 1) Q.clip(() => line(ctx, S8.v.map((v, i) => [Q.X(i + 1), Q.Y(v)]), c.miss, 1, null));
  S8.v.forEach((v, i) => dot(ctx, Q.X(i + 1), Q.Y(v), 2.6, c.miss));
  txt(ctx, tr(`V = μ + noise (주황), DC level μ = ${fx(mu, 2)} (보라), 띠 μ ± σ`, `V = μ + noise (orange), DC level μ = ${fx(mu, 2)} (violet), band μ ± σ`), BL.l, L.y + 16, { color: c.ink, size: 12, w: "600" });
  const dc = mu * mu, ac = s * s, tot = dc + ac, est = S8.n ? S8.sq / S8.n : null, ymax = Math.max(1, tot * 1.3, est ? est * 1.1 : 0);
  const BR = pbox(R, { l: 44, t: 30, b: 40, r: 10 }), P = new Plot(ctx, c, BR, [0, 1], [0, ymax]);
  P.axes({ xt: [], yt: niceTicks(0, ymax, 4), grid: true });
  const bx = P.X(0.18), bw = P.X(0.58) - P.X(0.18);
  alpha(ctx, 0.55, () => { ctx.fillStyle = c.vio; ctx.fillRect(bx, P.Y(dc), bw, P.Y(0) - P.Y(dc)); });
  alpha(ctx, 0.6, () => { ctx.fillStyle = c.sig; ctx.fillRect(bx, P.Y(tot), bw, P.Y(dc) - P.Y(tot)); });
  if (dc > ymax * 0.06) txt(ctx, `DC ${fx(dc, 2)}`, bx + bw / 2, (P.Y(0) + P.Y(dc)) / 2 + 4, { color: c.ink, size: 11.5, align: "center", w: "700" });
  if (ac > ymax * 0.06) txt(ctx, `AC ${fx(ac, 2)}`, bx + bw / 2, (P.Y(dc) + P.Y(tot)) / 2 + 4, { color: c.ink, size: 11.5, align: "center", w: "700" });
  txt(ctx, `E[V²] = ${fx(tot, 3)}`, bx + bw / 2, P.Y(tot) - 6, { color: c.ink, size: 11.5, align: "center", w: "700" });
  if (est !== null) { line(ctx, [[bx - 8, P.Y(est)], [bx + bw + 8, P.Y(est)]], c.miss, 2.4); txt(ctx, fx(est, 3), bx + bw + 10, P.Y(est) + 4, { color: c.miss, size: 11, mono: true }); }
  txt(ctx, tr("평균 power (1 Ω)", "average power (1 Ω)"), BR.l, R.y + 16, { color: c.ink, size: 12, w: "600" });
});
function read8() {
  const { mu, s } = S8, dc = mu * mu, ac = s * s, tot = dc + ac;
  const parts = [{ tex: `E[V^2] = \\mu^2 + \\sigma^2 = ${fx(dc, 4)} + ${fx(ac, 4)} = ${fx(tot, 4)},\\quad V_{\\text{rms}} = ${fx(Math.sqrt(tot), 4)}` }];
  if (S8.n) parts.push({ br: true }, tr(`sample ${S8.n.toLocaleString()}개의 V² 평균 = ${fx(S8.sq / S8.n, 3)}`, `mean of V² over ${S8.n.toLocaleString()} samples = ${fx(S8.sq / S8.n, 3)}`));
  readMix("r8", parts);
}
bindRange("i8m", "o8m", v => fx(v, 2), v => { S8.mu = v; reset8(); read8(); F8.repaint(); });
bindRange("i8s", "o8s", v => fx(v, 1), v => { S8.s = v; reset8(); read8(); F8.repaint(); });
anim({ play: "b8p", reset: "b8r", target: "cv8",
  step: dt => { S8.t += dt; while (S8.t > 0.05) { S8.t -= 0.05; sample8(); } read8(); return S8.n < 1e6; },
  onReset: () => { reset8(); read8(); }, draw: () => F8.repaint() });
read8();
