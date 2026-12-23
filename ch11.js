/* 11장 covariance, correlation, Gaussian vector: 그림 code (pr.js, pr3d.js, prob.js 다음에 읽는다)
   Chapter 11, covariance, correlation and Gaussian vectors: figure code (loaded after pr.js, pr3d.js and prob.js)
   색 약속 / colour code: 이론·타원 = 파랑 (c.sig), simulation 점 = 주황 (c.miss), + 넓이·지금 구하는 것 = 초록 (c.ok), − 넓이·오차·바닥 = 빨강 (c.fa), 평균·추정 = 보라 (c.vio)
   참고: pr3d.js의 animation 도구는 anim3d로 이름을 바꿨다 (2026-12-08); 이제 prob.js의 anim({…})과 겹치지 않아 script 순서와 상관없다
   Note: pr3d.js's animation helper was renamed anim3d (2026-12-08), so it no longer clashes with prob.js's anim({…}) and script order does not matter */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const side2 = (w, gap = 22) => w >= 600 + gap;                   // panels(w, h, 2, gap, 300)이 나란히 놓는 폭 / width at which two panels sit side by side
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const d4 = v => (Math.abs(v) < 5e-5 ? "0" : v.toFixed(4)).replace(/^-/, "−");
// 넷째 자리에서 정확하면 '=', 아니면 '≈' / '=' when exact at 4 decimals, otherwise '≈'
const eqs = v => (Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-9 ? "=" : "≈");
const tn = v => (Math.abs(v) < 5e-5 ? "0" : String(+v.toFixed(4)));          // TeX 안의 숫자 (ASCII −) / a number inside TeX (ASCII minus)
const bm = A => "\\begin{bmatrix}" + A.map(r => r.map(tn).join(" & ")).join(" \\\\ ") + "\\end{bmatrix}";
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/* ---------- 2 × 2 matrix 도구 / 2 × 2 matrix helpers ---------- */
const M2 = {
  mul: (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]],
  T: A => [[A[0][0], A[1][0]], [A[0][1], A[1][1]]],
  v: (A, x) => [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]],
  inv: A => { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]]; },
  chol: S => { const l11 = Math.sqrt(Math.max(1e-12, S[0][0])), l21 = S[1][0] / l11; return [[l11, 0], [l21, Math.sqrt(Math.max(0, S[1][1] - l21 * l21))]]; },
  sand: (A, S) => M2.mul(M2.mul(A, S), M2.T(A)),                // A S Aᵀ
  lerp: (A, B, t) => A.map((r, i) => r.map((v, j) => v + (B[i][j] - v) * t)),
  eig: S => { const a = S[0][0], b = S[0][1], d = S[1][1], m = (a + d) / 2, r = Math.sqrt(Math.max(0, ((a - d) / 2) ** 2 + b * b)); return { l1: m + r, l2: m - r, ang: 0.5 * Math.atan2(2 * b, a - d) }; }
};
const I2 = [[1, 0], [0, 1]];
// sample covariance (n − 1) / sample covariance (n − 1)
function scov(P) {
  const n = P.length; let mx = 0, my = 0; P.forEach(p => { mx += p[0]; my += p[1]; }); mx /= n; my /= n;
  let a = 0, b = 0, d = 0; P.forEach(p => { const u = p[0] - mx, v = p[1] - my; a += u * u; b += u * v; d += v * v; });
  return [[a / (n - 1), b / (n - 1)], [b / (n - 1), d / (n - 1)]];
}
// Σ의 k σ 타원 위의 점: L × (단위 원) / points of the k σ ellipse of Σ: L × (unit circle)
function ellPts(S, k, n = 140) { const L = M2.chol(S); return Array.from({ length: n + 1 }, (_, i) => { const t = 2 * Math.PI * i / n; return M2.v(L, [k * Math.cos(t), k * Math.sin(t)]); }); }
function ellipse(ctx, Q, S, k, color, lw = 2, dash = null) { Q.clip(() => line(ctx, ellPts(S, k).map(p => [Q.X(p[0]), Q.Y(p[1])]), color, lw, dash)); }
function dots(ctx, Q, P, color, r = 2.2, a = 0.55) { Q.clip(() => { ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = a; P.forEach(p => { ctx.beginPath(); ctx.arc(Q.X(p[0]), Q.Y(p[1]), r, 0, 6.2832); ctx.fill(); }); ctx.restore(); }); }
// 정사각형 그림 상자 (가로·세로 같은 축척) / a square plot box (same scale on both axes)
function sqBox(b, mL = 44, mT = 30, mB = 40) { const s = Math.min(b.w - mL - 12, b.h - mT - mB); return { l: b.x + mL + Math.max(0, (b.w - mL - 12 - s) / 2), t: b.y + mT, w: s, h: s }; }
// 정해 둔 standard normal 쌍 (page가 늘 같은 그림으로 시작) / fixed standard Gaussian pairs (the page always starts with the same picture)
const ZR = rng(11), ZZ = Array.from({ length: 900 }, () => [ZR.norm(), ZR.norm()]);
const TK = v => [v, fx(v, 2)];

/* ---------- §1 covariance: 부호 있는 사각형의 평균 (움직임) / §1 covariance: the average signed rectangle (animated) ---------- */
const S1 = { rho: 0.6, sy: 1, R: rng(1), z: [] };
const N1 = 1500;
const pt1 = z => [z[0], S1.sy * (S1.rho * z[0] + Math.sqrt(1 - S1.rho * S1.rho) * z[1])];
const F1 = fig("cv1", w => (side2(w) ? H(w, 0.44, 300, 380) : H(w, 1.3, 560, 700)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), pts = S1.z.map(pt1), n = pts.length, ym = 3.6 * Math.max(1, S1.sy);
  const b0 = P[0], box = sqBox(b0), Q = new Plot(ctx, c, box, [-3.6, 3.6], [-ym, ym]);
  // 사분면 바탕: + 초록, − 빨강 / quadrant wash: + green, − red
  [[1, 1, c.ok], [-1, -1, c.ok], [1, -1, c.fa], [-1, 1, c.fa]].forEach(([sx, sy, col]) => alpha(ctx, 0.07, () => { ctx.fillStyle = col; const x0 = Q.X(0), y0 = Q.Y(0); ctx.fillRect(Math.min(x0, Q.X(sx * 3.6)), Math.min(y0, Q.Y(sy * ym)), Math.abs(Q.X(sx * 3.6) - x0), Math.abs(Q.Y(sy * ym) - y0)); }));
  Q.axes({ xt: [-3, -2, -1, 0, 1, 2, 3].map(TK), yt: niceTicks(-ym, ym, 6), grid: false, xlabel: "x" });
  txt(ctx, "y", box.l - 34, box.t + box.h / 2 + 4, { color: c.muted, size: 12, align: "center" });
  [["+", 1, 1], ["+", -1, -1], ["−", 1, -1], ["−", -1, 1]].forEach(([s, sx, sy]) => txt(ctx, s, Q.X(sx * 3.2), Q.Y(sy * ym * 0.86) + 5, { color: s === "+" ? c.ok : c.fa, size: 18, align: "center", w: "700" }));
  // 최근 사각형 8개 / the last 8 rectangles
  for (let k = Math.max(0, n - 8); k < n; k++) {
    const [x, y] = pts[k], col = x * y >= 0 ? c.ok : c.fa, age = (n - 1 - k) / 8;
    Q.clip(() => {
      alpha(ctx, 0.32 * (1 - age) + 0.05, () => { ctx.fillStyle = col; ctx.fillRect(Math.min(Q.X(0), Q.X(x)), Math.min(Q.Y(0), Q.Y(y)), Math.abs(Q.X(x) - Q.X(0)), Math.abs(Q.Y(y) - Q.Y(0))); });
      if (k === n - 1) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(Math.min(Q.X(0), Q.X(x)), Math.min(Q.Y(0), Q.Y(y)), Math.abs(Q.X(x) - Q.X(0)), Math.abs(Q.Y(y) - Q.Y(0))); ctx.restore(); }
    });
  }
  dots(ctx, Q, pts, c.miss, 2.1, 0.55);
  if (n) { const [x, y] = pts[n - 1]; dot(ctx, Q.X(x), Q.Y(y), 4.5, c.miss, c.bg); }
  line(ctx, [[Q.X(-0.45), Q.Y(0)], [Q.X(0.45), Q.Y(0)]], c.vio, 2.4); line(ctx, [[Q.X(0), Q.Y(-0.45 * Math.max(1, S1.sy))], [Q.X(0), Q.Y(0.45 * Math.max(1, S1.sy))]], c.vio, 2.4);
  txt(ctx, tr("점 (주황)과 평균점 (보라 +)의 사각형", "rectangle between a point (orange) and the mean (violet +)"), b0.x + 4, b0.y + 15, { color: c.ink, size: 12, w: "600" });
  // 오른쪽: 넓이의 평균이 Cov로 / right: the average area settles at Cov
  const b1 = P[1], cov = S1.rho * S1.sy, yr = 1.3 * Math.max(1, S1.sy);
  const R = new Plot(ctx, c, { l: b1.x + 50, t: b1.y + 30, w: b1.w - 62, h: b1.h - 72 }, [0, N1], [-yr, yr]);
  R.axes({ xt: [0, 500, 1000, 1500], yt: niceTicks(-yr, yr, 4), xlabel: tr("점의 수 n", "number of points n") });
  R.hline(0, { color: "muted", dash: [2, 3], lw: 1 });
  R.hline(cov, { color: "sig", dash: [7, 4], lw: 2 });
  if (n > 1) { let s = 0; const path = pts.map((p, i) => { s += p[0] * p[1]; return [R.X(i + 1), R.Y(s / (i + 1))]; }); R.clip(() => line(ctx, path, c.miss, 2)); }
  R.legend([["sig", `Cov = ρ σ_X σ_Y = ${fx(cov, 2)}`], ["miss", tr("부호 있는 넓이의 평균", "average signed area")]], { w: 200 });
  txt(ctx, tr("simulation: 넓이의 평균 → covariance", "simulation: average area → covariance"), b1.x + 4, b1.y + 15, { color: c.ink, size: 12, w: "600" });
});
function read1() {
  const pts = S1.z.map(pt1), n = pts.length, cov = S1.rho * S1.sy, m = n ? pts.reduce((s, p) => s + p[0] * p[1], 0) / n : 0;
  $("r1").textContent = (n ? tr(`n = ${n}: 부호 있는 넓이의 평균 ≈ ${d4(m)}`, `n = ${n}: average signed area ≈ ${d4(m)}`) : tr("'▶ 재생'을 누르면 점이 찍힙니다.", "Press '▶ Play' to drop points.")) +
    tr(`\nCov = ρ σ_X σ_Y = ${fx(S1.rho, 2)} × 1 × ${fx(S1.sy, 2)} = ${d4(cov)}`, `\nCov = ρ σ_X σ_Y = ${fx(S1.rho, 2)} × 1 × ${fx(S1.sy, 2)} = ${d4(cov)}`);
}
anim({ play: "b1p", once: "b1o", reset: "b1r", target: "cv1",
  step: (dt, once) => { const m = once ? 50 : 2; for (let i = 0; i < m && S1.z.length < N1; i++) S1.z.push([S1.R.norm(), S1.R.norm()]); read1(); return S1.z.length < N1; },
  onReset: () => { S1.R.reseed(1); S1.z = []; read1(); }, draw: () => F1.repaint() });
bindRange("i1r", "o1r", v => fx(v, 2), v => { S1.rho = v; read1(); F1.repaint(); });
bindRange("i1s", "o1s", v => fx(v, 2), v => { S1.sy = v; read1(); F1.repaint(); });
read1();

/* ---------- §2 ρ: 가장 좋은 직선과 남은 오차 / §2 ρ: the best line and the error left over ---------- */
const S2 = { rho: 0.8, u: "V" };
const Z2 = ZZ.slice(0, 300);
const F2 = fig("cv2", w => (side2(w) ? H(w, 0.44, 300, 380) : H(w, 1.25, 540, 680)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), r = S2.rho, s = Math.sqrt(1 - r * r), k = S2.u === "mV" ? 1000 : 1;
  const pts = Z2.map(z => [z[0], r * z[0] + s * z[1]]);
  const b0 = P[0], box = sqBox(b0, 58), Q = new Plot(ctx, c, box, [-3.5, 3.5], [-3.5, 3.5]);
  Q.axes({ xt: [-3, -2, -1, 0, 1, 2, 3].map(TK), yt: [-3, -2, -1, 0, 1, 2, 3].map(v => [v, fx(v * k, 0)]), grid: false, xlabel: "X (V)" });
  txt(ctx, `Y (${S2.u})`, b0.x + 4, b0.y + 15, { color: c.muted, size: 12 });
  Q.clip(() => pts.slice(0, 80).forEach(p => line(ctx, [[Q.X(p[0]), Q.Y(p[1])], [Q.X(p[0]), Q.Y(r * p[0])]], c.fa, 1, null)));
  dots(ctx, Q, pts, c.miss, 2.2, 0.6);
  Q.seg(-3.5, -3.5 * r, 3.5, 3.5 * r, { color: "sig", lw: 2.8 });
  Q.label(-3.3, r >= 0 ? 3.05 : -3.25, tr(`파랑 = 가장 좋은 직선, 기울기 ${fx(r, 2)}`, `blue = best line, slope ${fx(r, 2)}`), { color: "sig", size: 11.5, w: "700" });
  Q.label(-3.3, r >= 0 ? 2.6 : -2.8, tr("빨강 = 남은 오차", "red = error left over"), { color: "fa", size: 11.5, w: "700" });
  // 오른쪽: Var(Y) = ρ² + (1 − ρ²) / right: Var(Y) = ρ² + (1 − ρ²)
  const b1 = P[1], R = new Plot(ctx, c, { l: b1.x + 50, t: b1.y + 40, w: Math.min(b1.w - 62, 330), h: b1.h - 84 }, [0, 1], [0, 1.08]);
  R.axes({ xt: [], yt: [0, 0.25, 0.5, 0.75, 1].map(v => [v, fx(v, 2)]), grid: false });
  const r2 = r * r, bx0 = R.X(0.12), bx1 = R.X(0.42);
  alpha(ctx, 0.72, () => { ctx.fillStyle = c.sig; ctx.fillRect(bx0, R.Y(r2), bx1 - bx0, R.Y(0) - R.Y(r2)); });
  alpha(ctx, 0.5, () => { ctx.fillStyle = c.fa; ctx.fillRect(bx0, R.Y(1), bx1 - bx0, R.Y(r2) - R.Y(1)); });
  ctx.save(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1; ctx.strokeRect(bx0, R.Y(1), bx1 - bx0, R.Y(0) - R.Y(1)); ctx.restore();
  txt(ctx, tr(`ρ² = ${fx(r2, 4)}: 직선이 설명`, `ρ² = ${fx(r2, 4)}: explained by the line`), bx1 + 10, R.Y(r2 / 2) + 4, { color: c.sig, size: 12, w: "700" });
  txt(ctx, tr(`1 − ρ² = ${fx(1 - r2, 4)}: 남은 오차`, `1 − ρ² = ${fx(1 - r2, 4)}: error left`), bx1 + 10, R.Y((1 + r2) / 2) + 4, { color: c.fa, size: 12, w: "700" });
  txt(ctx, k === 1 ? tr("Var(Y) = 1 V²의 두 부분", "the two parts of Var(Y) = 1 V²") : tr("Var(Y) = 1,000,000 mV²의 두 부분", "the two parts of Var(Y) = 1,000,000 mV²"), b1.x + 4, b1.y + 15, { color: c.ink, size: 12, w: "600" });
});
function upd2() {
  const r = S2.rho, s = Math.sqrt(1 - r * r), k = S2.u === "mV" ? 1000 : 1, pts = Z2.map(z => [z[0], r * z[0] + s * z[1]]);
  const sr = Stat.corr(pts.map(p => p[0]), pts.map(p => p[1])), u = k === 1 ? "V²" : "V·mV";
  $("r2").textContent = `Cov = ${fx(r * k, 4)} ${u},  σ_X = 1 V,  σ_Y = ${k === 1 ? "1 V" : "1000 mV"},  ρ = ${fx(r, 2)} (${tr("sample", "sample")} ${d4(sr)})` +
    tr(`\n직선의 기울기 = Cov/σ_X² = ${fx(r * k, 4)} ${S2.u}/V;  남은 오차의 variance = σ_Y²(1 − ρ²) = ${fx((1 - r * r) * k * k, 4)} ${S2.u}²`, `\nslope of the line = Cov/σ_X² = ${fx(r * k, 4)} ${S2.u}/V;  error variance left = σ_Y²(1 − ρ²) = ${fx((1 - r * r) * k * k, 4)} ${S2.u}²`);
  F2.repaint();
}
bindRange("i2r", "o2r", v => fx(v, 2), v => { S2.rho = v; upd2(); });
bindSeg("i2u", v => { S2.u = v; upd2(); });
upd2();

/* ---------- §2 유도 띠: standardize한 구름의 합·차 방향 퍼짐 / derivation strip: spread of the standardized cloud along the sum and the difference ---------- */
const Z2s = ZZ.slice(300, 520).map(z => [z[0], 0.6 * z[0] + 0.8 * z[1]]);
function stripCloud(id, fn) {
  fig(id, HS, (ctx, w, h, c) => {
    const s = Math.min(w - 64, h - 62), box = { l: Math.max(44, (w - s) / 2 + 8), t: 40, w: s, h: s }, Q = new Plot(ctx, c, box, [-3, 3], [-3, 3]);
    Q.axes({ xt: [], yt: [], grid: false });
    Q.label(3, 0, "X*", { color: "muted", dx: -14, dy: 14, size: 11, it: true }); Q.label(0, 3, "Y*", { color: "muted", dx: -6, dy: 10, align: "right", size: 11, it: true });
    fn(ctx, c, Q, w, h);
  });
}
function spreadAlong(ctx, c, Q, u, sd, color, label) {
  dots(ctx, Q, Z2s, c.miss, 1.7, 0.35);
  Q.clip(() => line(ctx, [[Q.X(-3 * u[0]), Q.Y(-3 * u[1])], [Q.X(3 * u[0]), Q.Y(3 * u[1])]], c.muted, 1, [4, 3]));
  const a = [-sd * u[0], -sd * u[1]], b = [sd * u[0], sd * u[1]];
  line(ctx, [[Q.X(a[0]), Q.Y(a[1])], [Q.X(b[0]), Q.Y(b[1])]], color, 5);
  [a, b].forEach(p => dot(ctx, Q.X(p[0]), Q.Y(p[1]), 4, color));
  txt(ctx, label, Q.b.l + Q.b.w, Q.b.t + Q.b.h + 15, { color, size: 11, align: "right", w: "700" });
}
stripCloud("d2a", (ctx, c, Q) => spreadAlong(ctx, c, Q, [Math.SQRT1_2, Math.SQRT1_2], Math.sqrt(1.6), c.miss, tr("X* + Y* 방향: 넓음 (2 + 2ρ)", "along X* + Y*: wide (2 + 2ρ)")));
stripCloud("d2b", (ctx, c, Q) => spreadAlong(ctx, c, Q, [Math.SQRT1_2, -Math.SQRT1_2], Math.sqrt(0.4), c.ok, tr("X* − Y* 방향: 좁음 (2 − 2ρ)", "along X* − Y*: narrow (2 − 2ρ)")));
stripCloud("d2c", (ctx, c, Q) => {
  const xs = Z2s.slice(0, 60).map(p => p[0]);
  dots(ctx, Q, xs.map(x => [x, x]), c.sig, 2.6, 0.8); dots(ctx, Q, xs.map(x => [x, -x]), c.muted, 2.6, 0.7);
  Q.label(0.25, 2.55, "ρ = 1", { color: "sig", size: 12, w: "700" }); Q.label(0.25, -2.75, "ρ = −1", { color: "muted", size: 12, w: "700" });
});

/* ---------- §3 uncorrelated이지만 dependent: Y = (X − a)² / §3 uncorrelated but dependent ---------- */
const S3 = { a: 0 };
const X3 = ZZ.slice(300, 500).flatMap(z => [z[0], -z[0]]);   // ±x 쌍: a = 0에서 sample Cov도 정확히 0 / ±x pairs: the sample Cov is exactly 0 at a = 0
function heatCell(ctx, c, x, y, w, h, v, vmax, label, sub) {
  const a = v > 1e-12 ? 0.12 + 0.6 * clamp(v / vmax, 0, 1) : 0;
  if (a) alpha(ctx, a, () => { ctx.fillStyle = c.sig; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); });
  ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.restore();
  txt(ctx, label, x + w / 2, y + h / 2 + (sub ? -1 : 5), { color: a > 0.5 ? c.bg : c.ink, size: 13, align: "center", mono: true, w: "600" });
  if (sub) txt(ctx, sub, x + w / 2, y + h / 2 + 15, { color: a > 0.5 ? c.bg : c.muted, size: 10, align: "center" });
}
const F3 = fig("cv3", w => (side2(w) ? H(w, 0.44, 300, 380) : H(w, 1.25, 560, 700)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), a = S3.a, pts = X3.map(x => [x, (x - a) ** 2]);
  const b0 = P[0], Q = new Plot(ctx, c, { l: b0.x + 44, t: b0.y + 30, w: b0.w - 56, h: b0.h - 72 }, [-3.5, 3.5], [-1, 12]);
  Q.axes({ xt: [-3, -2, -1, 0, 1, 2, 3].map(TK), yt: [0, 4, 8, 12], xlabel: "X" });
  Q.curve(x => (x - a) ** 2, -3.5, 3.5, { color: "muted", dash: [5, 4], lw: 1.6 });
  dots(ctx, Q, pts, c.miss, 2.2, 0.6);
  Q.curve(x => 1 + a * a - 2 * a * x, -3.5, 3.5, { color: "sig", lw: 2.8 });
  Q.label(-3.3, 1 + a * a + 6.6 * a, tr(`가장 좋은 직선 (기울기 ${fx(-2 * a, 2)})`, `best line (slope ${fx(-2 * a, 2)})`), { color: "sig", dy: a > 0.05 ? 18 : -8, size: 11.5, w: "700" });
  txt(ctx, tr(`Y = (X − ${fx(a, 2)})²: 점선 = 정확한 관계`, `Y = (X − ${fx(a, 2)})²: dashed = the exact relation`), b0.x + 4, b0.y + 15, { color: c.ink, size: 12, w: "600" });
  // 오른쪽: X ∈ {−1, 0, 1}, Y = X²의 표 / right: the table of X ∈ {−1, 0, 1}, Y = X²
  const b1 = P[1], hw = 54, cw = Math.min(96, (b1.w - hw - 20) / 2), ch = Math.min(52, (b1.h - 120) / 3), tx0 = b1.x + hw + Math.max(0, (b1.w - hw - 20 - 2 * cw) / 2), ty0 = b1.y + 52;
  txt(ctx, tr("이산 예: X ∈ {−1, 0, 1}, Y = X²", "discrete case: X ∈ {−1, 0, 1}, Y = X²"), b1.x + 4, b1.y + 15, { color: c.ink, size: 12, w: "600" });
  ["Y = 0", "Y = 1"].forEach((s, j) => txt(ctx, s, tx0 + j * cw + cw / 2, ty0 - 8, { color: c.muted, size: 11, align: "center" }));
  const J = [[0, 1 / 3], [1 / 3, 0], [0, 1 / 3]], pr = [[1 / 9, 2 / 9], [1 / 9, 2 / 9], [1 / 9, 2 / 9]], fr3 = v => (v === 0 ? "0" : v === 1 / 3 ? "1/3" : v === 1 / 9 ? "1/9" : "2/9");
  [-1, 0, 1].forEach((x, i) => {
    txt(ctx, `X = ${x}`.replace("-", "−"), tx0 - 8, ty0 + i * ch + ch / 2 + 4, { color: c.muted, size: 11, align: "right" });
    for (let j = 0; j < 2; j++) heatCell(ctx, c, tx0 + j * cw, ty0 + i * ch, cw, ch, J[i][j], 1 / 3, fr3(J[i][j]), tr(`곱 ${fr3(pr[i][j])}`, `product ${fr3(pr[i][j])}`));
  });
  ctx.save(); ctx.strokeStyle = c.fa; ctx.lineWidth = 3; ctx.strokeRect(tx0 + 2.5, ty0 + ch + 2.5, cw - 5, ch - 5); ctx.restore();
  txt(ctx, "Cov = E[X³] − E[X]E[X²] = 0", tx0 - hw + 8, ty0 + 3 * ch + 24, { color: c.sig, size: 12, w: "700" });
  txt(ctx, tr("칸 (0, 0): joint 1/3 ≠ 곱 1/9 → dependent", "cell (0, 0): joint 1/3 ≠ product 1/9 → dependent"), tx0 - hw + 8, ty0 + 3 * ch + 44, { color: c.fa, size: 12, w: "700" });
});
function upd3() {
  const a = S3.a, ys = X3.map(x => (x - a) ** 2), sc = Stat.cov(X3, ys), sr = Stat.corr(X3, ys), th = -2 * a / Math.sqrt(2 + 4 * a * a);
  $("r3").textContent = tr(`a = ${fx(a, 2)}: Cov(X, Y) = −2a = ${d4(-2 * a)} (sample ${d4(sc)}),  ρ ${eqs(th)} ${d4(th)} (sample ${d4(sr)})\nY는 여전히 X로 정확히 정해집니다: ρ와 상관없이 dependent`,
    `a = ${fx(a, 2)}: Cov(X, Y) = −2a = ${d4(-2 * a)} (sample ${d4(sc)}),  ρ ${eqs(th)} ${d4(th)} (sample ${d4(sr)})\nY is still exactly determined by X: dependent, whatever ρ is`);
  F3.repaint();
}
bindRange("i3a", "o3a", v => fx(v, 2), v => { S3.a = v; upd3(); });
upd3();

/* ---------- §4 covariance matrix: 방향마다의 variance / §4 covariance matrix: the variance in each direction ---------- */
const SIG4 = { a: [[2.25, 0.9], [0.9, 1]], b: [[2, 0], [0, 0.5]], c: [[1, 0], [0, 1]], d: [[1, -0.8], [-0.8, 1]] };
const S4 = { m: "a", th: 30 };
const Z4 = ZZ.slice(0, 400);
const v4 = (S, th) => { const t = th * Math.PI / 180, a = [Math.cos(t), Math.sin(t)]; return a[0] * a[0] * S[0][0] + 2 * a[0] * a[1] * S[0][1] + a[1] * a[1] * S[1][1]; };
const F4 = fig("cv4", w => (side2(w) ? H(w, 0.44, 300, 380) : H(w, 1.25, 560, 700)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), S = SIG4[S4.m], L = M2.chol(S), pts = Z4.map(z => M2.v(L, z)), t = S4.th * Math.PI / 180, a = [Math.cos(t), Math.sin(t)], E = M2.eig(S);
  const b0 = P[0], box = sqBox(b0), Q = new Plot(ctx, c, box, [-4.5, 4.5], [-4.5, 4.5]);
  Q.axes({ xt: [-4, -2, 0, 2, 4].map(TK), yt: [-4, -2, 0, 2, 4].map(TK), grid: false, xlabel: "X₁" });
  txt(ctx, "X₂", box.l - 34, box.t + box.h / 2 + 4, { color: c.muted, size: 12, align: "center" });
  [E.ang, E.ang + Math.PI / 2].forEach(g => Q.clip(() => line(ctx, [[Q.X(-5 * Math.cos(g)), Q.Y(-5 * Math.sin(g))], [Q.X(5 * Math.cos(g)), Q.Y(5 * Math.sin(g))]], c.muted, 1, [3, 4])));
  dots(ctx, Q, pts, c.miss, 2, 0.45);
  ellipse(ctx, Q, S, 1, c.sig, 1.6, [5, 3]);
  Q.clip(() => line(ctx, [[Q.X(-5 * a[0]), Q.Y(-5 * a[1])], [Q.X(5 * a[0]), Q.Y(5 * a[1])]], c.sig, 1.6));
  // 선 위로 내린 위치에 짧은 눈금 / short ticks at the projected positions
  const nx = -a[1], ny = a[0];
  Q.clip(() => { ctx.save(); ctx.strokeStyle = c.miss; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.beginPath(); pts.forEach(p => { const s = p[0] * a[0] + p[1] * a[1], X = Q.X(s * a[0]), Y = Q.Y(s * a[1]); ctx.moveTo(X - 5 * nx, Y + 5 * ny); ctx.lineTo(X + 5 * nx, Y - 5 * ny); }); ctx.stroke(); ctx.restore(); });
  arrow(ctx, Q.X(0), Q.Y(0), Q.X(1.6 * a[0]), Q.Y(1.6 * a[1]), c.sig, 3, 11);
  Q.label(1.6 * a[0], 1.6 * a[1], "a", { color: "sig", dx: 6, dy: -4, size: 14, w: "700", it: true });
  txt(ctx, tr("구름, 방향 a, 선 위로 내린 위치 (눈금)", "cloud, direction a, projected positions (ticks)"), b0.x + 4, b0.y + 15, { color: c.ink, size: 12, w: "600" });
  // 오른쪽: θ에 따른 aᵀΣa / right: aᵀΣa against θ
  const b1 = P[1], ymax = E.l1 * 1.25, R = new Plot(ctx, c, { l: b1.x + 48, t: b1.y + 30, w: b1.w - 60, h: b1.h - 72 }, [0, 180], [0, ymax]);
  R.axes({ xt: [0, 45, 90, 135, 180].map(v => [v, v + "°"]), yt: niceTicks(0, ymax, 4), xlabel: tr("방향 θ", "direction θ") });
  R.curve(th => v4(S, th), 0, 180, { color: "sig", lw: 2.6 });
  const deg = g => ((g * 180 / Math.PI) % 180 + 180) % 180;
  [[deg(E.ang), E.l1, "λ₁"], [deg(E.ang + Math.PI / 2), E.l2, "λ₂"]].forEach(([d, l, nm]) => { if (Math.abs(E.l1 - E.l2) > 1e-9) { dot(ctx, R.X(d), R.Y(l), 4, c.sig); R.label(d, l, `${nm} = ${fx(l, 4)}`, { color: "sig", dx: d > 120 ? -6 : 6, dy: nm === "λ₁" ? -8 : 16, align: d > 120 ? "right" : "left", size: 11.5, w: "700" }); } });
  R.vline(S4.th, { color: "muted", dash: [4, 3], lw: 1.2 });
  dot(ctx, R.X(S4.th), R.Y(v4(S, S4.th)), 5.5, c.sig, c.bg);
  const sv = Stat.var(pts.map(p => p[0] * a[0] + p[1] * a[1]));
  dot(ctx, R.X(S4.th), R.Y(sv), 4, c.miss);
  R.legend([["sig", "aᵀΣa"], ["miss", tr("선 위로 내린 위치의 sample variance", "sample variance of projections")]], { w: 210 });
  txt(ctx, tr("방향마다의 variance", "variance in each direction"), b1.x + 4, b1.y + 15, { color: c.ink, size: 12, w: "600" });
});
function upd4() {
  const S = SIG4[S4.m], E = M2.eig(S), L = M2.chol(S), t = S4.th * Math.PI / 180, a = [Math.cos(t), Math.sin(t)];
  const sv = Stat.var(Z4.map(z => M2.v(L, z)).map(p => p[0] * a[0] + p[1] * a[1]));
  readMix("r4", [{ tex: `\\Sigma = ${bm(S)}` }, ",   ", { tex: `\\theta = ${S4.th}^\\circ:\\ a^{\\mathsf T}\\Sigma a = ${tn(v4(S, S4.th))}` },
    tr(` (sample ${d4(sv)})`, ` (sample ${d4(sv)})`), { br: true },
    tr("eigenvalue: ", "eigenvalues: "), { tex: `\\lambda_1 = ${tn(E.l1)},\\ \\lambda_2 = ${tn(E.l2)}` }, tr(`   (긴축 방향 ${fx(((E.ang * 180 / Math.PI) % 180 + 180) % 180, 2)}°)`, `   (long axis at ${fx(((E.ang * 180 / Math.PI) % 180 + 180) % 180, 2)}°)`)]);
  F4.repaint();
}
bindRange("i4t", "o4t", v => v + "°", v => { S4.th = v; upd4(); });
bindSeg("i4m", v => { S4.m = v; upd4(); });
upd4();

/* ---------- §5 linear transformation: x → Ax (움직임) / §5 linear transformation: x → Ax (animated) ---------- */
const SIG5 = [[1, 0.6], [0.6, 1]], L5 = M2.chol(SIG5);
const A5 = { sd: [[1, 1], [1, -1]], rot: [[Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2]], sc: [[2, 0], [0, 0.5]], sh: [[1, 0], [-0.6, 1]] };
const S5 = { a: "sd", t: 0 };
const X5 = ZZ.slice(400, 800).map(z => M2.v(L5, z));
const TRK5 = [3, 17, 42];
const F5 = fig("cv5", w => (side2(w) ? H(w, 0.48, 320, 420) : H(w, 1.4, 600, 760)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), A = A5[S5.a], e = ease(S5.t), M = M2.lerp(I2, A, e), Sg = M2.sand(M, SIG5), cur = X5.map(x => M2.v(M, x)), rng5 = [-5, 5];
  const draw = (b, pts, S, title, track) => {
    const box = sqBox(b), Q = new Plot(ctx, c, box, rng5, rng5);
    Q.axes({ xt: [-4, -2, 0, 2, 4].map(TK), yt: [-4, -2, 0, 2, 4].map(TK), grid: false });
    dots(ctx, Q, pts, c.miss, 2, 0.5);
    ellipse(ctx, Q, S, 1, c.sig, 2.4);
    if (track) TRK5.forEach(i => { const p0 = X5[i], p = pts[i]; Q.clip(() => line(ctx, [[Q.X(p0[0]), Q.Y(p0[1])], [Q.X(p[0]), Q.Y(p[1])]], c.fa, 1.2, [3, 3])); dot(ctx, Q.X(p[0]), Q.Y(p[1]), 4.5, c.fa, c.bg); });
    else TRK5.forEach(i => dot(ctx, Q.X(pts[i][0]), Q.Y(pts[i][1]), 4.5, c.fa, c.bg));
    txt(ctx, title, b.x + 4, b.y + 15, { color: c.ink, size: 12, w: "600" });
  };
  draw(P[0], X5, SIG5, tr("X: Σ_X의 1σ 타원", "X with the 1σ ellipse of Σ_X"), false);
  draw(P[1], cur, Sg, S5.t <= 0 ? tr("'▶ 재생': x가 Ax로 미끄러진다", "'▶ Play': x slides to Ax") : S5.t >= 1 ? tr("Y = AX: AΣAᵀ의 1σ 타원", "Y = AX with the 1σ ellipse of AΣAᵀ") : tr("움직이는 중…", "moving…"), true);
});
function upd5() {
  const A = A5[S5.a], Sg = M2.sand(A, SIG5), cur = X5.map(x => M2.v(M2.lerp(I2, A, ease(S5.t)), x)), sc = scov(cur);
  readMix("r5", [{ tex: `A = ${bm(A)},\\quad \\Sigma_X = ${bm(SIG5)},\\quad A\\Sigma_X A^{\\mathsf T} = ${bm(Sg)}` }, { br: true },
    tr(S5.t >= 1 ? "끝난 구름의 sample covariance: " : "지금 구름의 sample covariance: ", S5.t >= 1 ? "sample covariance of the final cloud: " : "sample covariance of the current cloud: "), { tex: bm(sc) }]);
}
anim({ play: "b5p", reset: "b5r", target: "cv5",
  step: dt => { S5.t = Math.min(1, S5.t + dt / 1.8); upd5(); return S5.t < 1; },
  onReset: () => { S5.t = 0; upd5(); }, draw: () => F5.repaint() });
$("b5p").addEventListener("click", () => { if (S5.t >= 1) S5.t = 0; });
bindSeg("i5a", v => { S5.a = v; S5.t = 0; upd5(); F5.repaint(); });
upd5();

/* ---------- §5 유도 띠 / derivation strip ---------- */
function stripPlot(id, R, fn) {
  fig(id, HS, (ctx, w, h, c) => {
    const s = Math.min(w - 64, h - 52), box = { l: Math.max(44, (w - s) / 2 + 8), t: 40, w: s, h: s }, Q = new Plot(ctx, c, box, [-R, R], [-R, R]);
    Q.axes({ xt: [], yt: [], grid: false, cross: true });
    fn(ctx, c, Q);
  });
}
stripPlot("d5a", 3, (ctx, c, Q) => {
  const d = [1.2, 0.4], Ad = M2.v(A5.sd, d);
  arrow(ctx, Q.X(0), Q.Y(0), Q.X(d[0]), Q.Y(d[1]), c.miss, 2.6, 10); arrow(ctx, Q.X(0), Q.Y(0), Q.X(Ad[0]), Q.Y(Ad[1]), c.sig, 2.6, 10);
  Q.label(d[0], d[1], "d = x − μ", { color: "miss", dx: 4, dy: 14, size: 11.5, w: "700" });
  Q.label(Ad[0], Ad[1], "A d", { color: "sig", dx: 4, dy: -4, size: 11.5, w: "700" });
});
stripPlot("d5b", 4.5, (ctx, c, Q) => { dots(ctx, Q, X5.slice(0, 220), c.miss, 1.7, 0.45); ellipse(ctx, Q, SIG5, 1, c.sig, 2.2); Q.label(4.3, -4.1, "Σ_X", { color: "sig", align: "right", size: 12, w: "700" }); });
stripPlot("d5c", 4.5, (ctx, c, Q) => { dots(ctx, Q, X5.slice(0, 220).map(x => M2.v(A5.sd, x)), c.miss, 1.7, 0.45); ellipse(ctx, Q, M2.sand(A5.sd, SIG5), 1, c.sig, 2.2); Q.label(4.3, -4.1, "A Σ_X Aᵀ", { color: "sig", align: "right", size: 12, w: "700" }); });

/* ---------- §6 bivariate Gaussian: 등고선 타원 + 3D bell / §6 bivariate Gaussian: contour ellipses + 3D bell ---------- */
const S6 = { sx: 1, sy: 1, rho: 0.6 };
const Z6 = ZZ.slice(0, 800);
const Sig6 = () => [[S6.sx * S6.sx, S6.rho * S6.sx * S6.sy], [S6.rho * S6.sx * S6.sy, S6.sy * S6.sy]];
const H6 = w => Math.round(clamp(w * 0.9, 300, 420));
const F6 = fig("cv6", H6, (ctx, w, h, c) => {
  const S = Sig6(), L = M2.chol(S), pts = Z6.map(z => M2.v(L, z)), E = M2.eig(S), box = sqBox({ x: 0, y: 0, w, h }, 44, 30, 44), Q = new Plot(ctx, c, box, [-5, 5], [-5, 5]);
  Q.axes({ xt: [-4, -2, 0, 2, 4].map(TK), yt: [-4, -2, 0, 2, 4].map(TK), grid: false, xlabel: "x" });
  txt(ctx, "y", box.l - 34, box.t + box.h / 2 + 4, { color: c.muted, size: 12, align: "center" });
  dots(ctx, Q, pts, c.miss, 1.8, 0.4);
  [3, 2, 1].forEach(k => ellipse(ctx, Q, S, k, c.sig, k === 1 ? 2.6 : 1.8));
  Q.clip(() => line(ctx, [[Q.X(-6 * Math.cos(E.ang)), Q.Y(-6 * Math.sin(E.ang))], [Q.X(6 * Math.cos(E.ang)), Q.Y(6 * Math.sin(E.ang))]], c.muted, 1.4, [6, 4]));
  const b = S6.rho * S6.sy / S6.sx;
  Q.clip(() => line(ctx, [[Q.X(-5), Q.Y(-5 * b)], [Q.X(5), Q.Y(5 * b)]], c.vio, 2.4));
  [1, 2, 3].forEach(k => { const p = ellPts(S, k, 180).reduce((a, q) => (q[1] > a[1] ? q : a)); Q.label(p[0], p[1], `k = ${k}`, { color: "sig", dy: -5, align: "center", size: 10.5, w: "700" }); });
  txt(ctx, tr("보라 = regression line, 점선 = 긴축", "violet = regression line, dashed = long axis"), box.l, 16, { color: c.ink, size: 12, w: "600" });
});
const F6s = fig3("cv6s", H6, (S3d, c) => {
  const S = Sig6(), D = Dist.binorm(0, 0, S6.sx, S6.sy, S6.rho), peak = 1 / (2 * Math.PI * S6.sx * S6.sy * Math.sqrt(1 - S6.rho * S6.rho)), k3 = 1.25 / peak, sc = 2.6;
  const W = u => u * sc;   // 세계 좌표 [−1.6, 1.6] → 값 [−4.16, 4.16] / world → value
  S3d.curve([[-1.6, -1.6, 0], [1.6, -1.6, 0], [1.6, 1.6, 0], [-1.6, 1.6, 0], [-1.6, -1.6, 0]], { color: c.line, lw: 1 });
  S3d.arrow([-1.6, -1.6, 0], [1.95, -1.6, 0], { color: c.muted, lw: 1.2, head: 8 }); S3d.arrow([1.6, -1.6, 0], [1.6, 1.95, 0], { color: c.muted, lw: 1.2, head: 8 });
  S3d.label([2.02, -1.6, 0], "x", { color: c.ink, it: true, size: 13 }); S3d.label([1.6, 2.02, 0], "y", { color: c.ink, it: true, size: 13 });
  S3d.surface((u, v) => D.pdf(W(u), W(v)) * k3, [-1.6, 1.6], [-1.6, 1.6], { n: 40, color: c.sig, alpha: 0.9, mesh: 5, colorBy: "z" });
  [1, 2].forEach(k => {
    const ring = ellPts(S, k, 90).map(p => [p[0] / sc, p[1] / sc]);
    S3d.curve(ring.map(p => [p[0], p[1], 0.004]), { color: c.sig, lw: 1.4, dash: [4, 3] });
    S3d.curve(ring.map(p => [p[0], p[1], Math.exp(-k * k / 2) * 1.25 + 0.01]), { color: c.ok, lw: 2.2, bias: 0.03 });
  });
  S3d.text2d(10, 18, tr(`높이 = density (꼭대기 ${fx(peak, 4)})`, `height = density (peak ${fx(peak, 4)})`), { color: c.ink, size: 12 });
  S3d.text2d(10, 36, tr("초록 고리 = k = 1, 2 타원의 높이", "green rings = the k = 1, 2 ellipses at their height"), { color: c.ok, size: 11.5 });
}, { az: -58, el: 30, range: 2.55, offy: 18 });
function upd6() {
  const S = Sig6(), E = M2.eig(S), r2 = Z6.map(z => z[0] * z[0] + z[1] * z[1]), n = r2.length, fr = k => r2.filter(v => v <= k * k).length / n, peak = 1 / (2 * Math.PI * S6.sx * S6.sy * Math.sqrt(1 - S6.rho * S6.rho));
  $("r6").textContent = tr(`타원 안 점의 비율 (k = 1, 2, 3): ${d4(fr(1))}, ${d4(fr(2))}, ${d4(fr(3))}   (이론 0.3935, 0.8647, 0.9889)`, `fraction of points inside (k = 1, 2, 3): ${d4(fr(1))}, ${d4(fr(2))}, ${d4(fr(3))}   (theory 0.3935, 0.8647, 0.9889)`) +
    tr(`\nregression line 기울기 ρσ_Y/σ_X ${eqs(S6.rho * S6.sy / S6.sx)} ${d4(S6.rho * S6.sy / S6.sx)},  긴축 기울기 ${eqs(Math.tan(E.ang))} ${d4(Math.tan(E.ang))},  꼭대기 높이 ${eqs(peak)} ${d4(peak)}`, `\nregression slope ρσ_Y/σ_X ${eqs(S6.rho * S6.sy / S6.sx)} ${d4(S6.rho * S6.sy / S6.sx)},  long-axis slope ${eqs(Math.tan(E.ang))} ${d4(Math.tan(E.ang))},  peak height ${eqs(peak)} ${d4(peak)}`) +
    tr(`\nX = 1을 알면 Y ~ N(${d4(S6.rho * S6.sy / S6.sx)}, ${d4(S6.sy * S6.sy * (1 - S6.rho * S6.rho))})`, `\ngiven X = 1, Y ~ N(${d4(S6.rho * S6.sy / S6.sx)}, ${d4(S6.sy * S6.sy * (1 - S6.rho * S6.rho))})`);
  F6.repaint(); F6s.repaint();
}
bindRange("i6x", "o6x", v => fx(v, 2), v => { S6.sx = v; upd6(); });
bindRange("i6y", "o6y", v => fx(v, 2), v => { S6.sy = v; upd6(); });
bindRange("i6r", "o6r", v => fx(v, 2), v => { S6.rho = v; upd6(); });
upd6();

/* ---------- §7 Cholesky와 whitening: Z → LZ → L⁻¹X (움직임) / §7 Cholesky and whitening (animated) ---------- */
const S7 = { rho: 0.6, sy: 1.5, t: 0 };
const Z7 = ZZ.slice(100, 500), TRK7 = 11;
const Sig7 = () => [[1, S7.rho * S7.sy], [S7.rho * S7.sy, S7.sy * S7.sy]];
const M7 = () => { const L = M2.chol(Sig7()); return S7.t <= 1 ? M2.lerp(I2, L, ease(S7.t)) : M2.lerp(L, I2, ease(S7.t - 1)); };
function miniCloud(ctx, c, b, M, on, title) {
  const s = Math.min(b.w, b.h - 22), box = { l: b.x + (b.w - s) / 2, t: b.y + 20, w: s, h: s }, Q = new Plot(ctx, c, box, [-4.5, 4.5], [-4.5, 4.5]);
  ctx.save(); ctx.strokeStyle = on ? c.ok : c.line; ctx.lineWidth = on ? 2.4 : 1; ctx.strokeRect(box.l, box.t, box.w, box.h); ctx.restore();
  dots(ctx, Q, Z7.slice(0, 160).map(z => M2.v(M, z)), c.miss, 1.3, 0.45);
  ellipse(ctx, Q, M2.mul(M, M2.T(M)), 1, c.sig, 1.4);
  txt(ctx, title, b.x + b.w / 2, b.y + 13, { color: on ? c.ok : c.ink, size: 11.5, align: "center", w: "700" });
}
const F7 = fig("cv7", w => (side2(w) ? H(w, 0.46, 320, 400) : H(w, 1.0, 500, 640)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), M = M7(), pts = Z7.map(z => M2.v(M, z)), L = M2.chol(Sig7());
  const b0 = P[0], box = sqBox(b0), Q = new Plot(ctx, c, box, [-5, 5], [-5, 5]);
  Q.axes({ xt: [-4, -2, 0, 2, 4].map(TK), yt: [-4, -2, 0, 2, 4].map(TK), grid: false });
  ellipse(ctx, Q, I2, 1, c.muted, 1.2, [4, 3]);
  dots(ctx, Q, pts, c.miss, 2, 0.5);
  ellipse(ctx, Q, M2.mul(M, M2.T(M)), 1, c.sig, 2.4);
  const tr0 = Z7[TRK7];
  Q.clip(() => line(ctx, Array.from({ length: 41 }, (_, i) => { const tt = (S7.t <= 1 ? Math.min(S7.t, 1) : 1) * i / 40, Mi = M2.lerp(I2, L, ease(tt)); return M2.v(Mi, tr0); }).map(p => [Q.X(p[0]), Q.Y(p[1])]), c.fa, 1.2, [3, 3]));
  const pr = M2.v(M, tr0); dot(ctx, Q.X(pr[0]), Q.Y(pr[1]), 5, c.fa, c.bg);
  const stage = S7.t < 0.5 ? 0 : S7.t < 1.5 ? 1 : 2;
  txt(ctx, [tr("Z: 둥근 구름 (Cov = I)", "Z: round cloud (Cov = I)"), tr("X = LZ: correlated (Cov = Σ)", "X = LZ: correlated (Cov = Σ)"), tr("W = L⁻¹X: 다시 둥글게 (Cov = I)", "W = L⁻¹X: round again (Cov = I)")][stage], b0.x + 4, b0.y + 15, { color: c.ink, size: 12, w: "600" });
  // 오른쪽: Z → ×L → X → ×L⁻¹ → W / right: the pipeline
  const b1 = P[1], cw = (b1.w - 60) / 3, bh = Math.min(cw + 22, b1.h - 40), y0 = b1.y + (b1.h - bh) / 2;
  [[I2, "Z"], [L, "X = LZ"], [I2, "W = L⁻¹X"]].forEach(([Mm, nm], i) => miniCloud(ctx, c, { x: b1.x + i * (cw + 30), y: y0, w: cw, h: bh }, Mm, i === stage, nm));
  [["× L", 0], ["× L⁻¹", 1]].forEach(([s, i]) => { const x = b1.x + (i + 1) * cw + i * 30 + 3, y = y0 + 20 + (bh - 22) / 2; arrow(ctx, x, y, x + 24, y, c.muted, 1.6, 8); txt(ctx, s, x + 12, y - 8, { color: c.ink, size: 11, align: "center", w: "700" }); });
});
function upd7() {
  const S = Sig7(), L = M2.chol(S), M = M7(), sc = scov(Z7.map(z => M2.v(M, z)));
  readMix("r7", [{ tex: `L = ${bm(L)},\\quad L^{-1} = ${bm(M2.inv(L))},\\quad \\Sigma = LL^{\\mathsf T} = ${bm(S)}` }, { br: true },
    tr("지금 구름의 sample covariance: ", "sample covariance of the current cloud: "), { tex: bm(sc) }]);
}
anim({ play: "b7p", reset: "b7r", target: "cv7",
  step: dt => { S7.t = Math.min(2, S7.t + dt / 1.7); upd7(); return S7.t < 2; },
  onReset: () => { S7.t = 0; upd7(); }, draw: () => F7.repaint() });
$("b7p").addEventListener("click", () => { if (S7.t >= 2) S7.t = 0; });
bindRange("i7r", "o7r", v => fx(v, 2), v => { S7.rho = v; upd7(); F7.repaint(); });
bindRange("i7s", "o7s", v => fx(v, 2), v => { S7.sy = v; upd7(); F7.repaint(); });
upd7();

/* ---------- §7 유도 띠 (ρ = 0.6, σ_Y = 1.5) / derivation strip ---------- */
const L7 = M2.chol([[1, 0.9], [0.9, 2.25]]);
stripPlot("d7a", 4.5, (ctx, c, Q) => { dots(ctx, Q, Z7.slice(0, 220), c.miss, 1.7, 0.45); ellipse(ctx, Q, I2, 1, c.sig, 2.2); Q.label(4.3, -4.1, "Cov = I", { color: "sig", align: "right", size: 12, w: "700" }); });
stripPlot("d7b", 4.5, (ctx, c, Q) => { dots(ctx, Q, Z7.slice(0, 220).map(z => M2.v(L7, z)), c.miss, 1.7, 0.45); ellipse(ctx, Q, M2.mul(L7, M2.T(L7)), 1, c.sig, 2.2); Q.label(4.3, -4.1, "Cov = Σ", { color: "sig", align: "right", size: 12, w: "700" }); });
stripPlot("d7c", 4.5, (ctx, c, Q) => { dots(ctx, Q, Z7.slice(0, 220).map(z => M2.v(M2.inv(L7), M2.v(L7, z))), c.miss, 1.7, 0.45); ellipse(ctx, Q, I2, 1, c.sig, 2.2); Q.label(4.3, -4.1, "Cov = I", { color: "sig", align: "right", size: 12, w: "700" }); });

/* ---------- §8 receiver M개의 평균 (움직임) / §8 averaging M receivers (animated) ---------- */
const MMAX8 = 8, NT8 = 160;
const S8 = { rho: 0.5, R: rng(8), n: 0, s2: new Array(MMAX8 + 1).fill(0), tr: [], L: null, mv: MMAX8 };
function cholN(S) {
  const n = S.length, L = S.map(r => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = S[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    if (i === j) { if (s <= 1e-9) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j];
  }
  return L;
}
function setup8() {   // 가능한 가장 큰 M과 그 Cholesky / the largest valid M and its Cholesky factor
  S8.mv = MMAX8;
  while (S8.mv > 1 && 1 + (S8.mv - 1) * S8.rho <= 1e-9) S8.mv--;
  const Sm = Array.from({ length: S8.mv }, (_, i) => Array.from({ length: S8.mv }, (_, j) => (i === j ? 1 : S8.rho)));
  S8.L = cholN(Sm); S8.n = 0; S8.s2.fill(0); S8.tr = []; S8.R.reseed(8);
}
function sim8(m) {
  const k = S8.mv, L = S8.L;
  for (let t = 0; t < m; t++) {
    const z = Array.from({ length: k }, () => S8.R.norm()), N = L.map(row => row.reduce((s, v, j) => s + v * z[j], 0));
    let run = 0; for (let M = 1; M <= k; M++) { run += N[M - 1]; S8.s2[M] += (run / M) ** 2; }
    S8.n++; S8.tr.push([N[0], k > 1 ? N[1] : N[0]]); if (S8.tr.length > NT8) S8.tr.shift();
  }
}
const v8 = M => (1 + (M - 1) * S8.rho) / M;
const F8 = fig("cv8", w => H(w, 0.72, 460, 580), (ctx, w, h, c) => {
  const top = { l: 50, t: 30, w: w - 64, h: (h - 126) * 0.45 }, bot = { l: 50, t: 30 + (h - 126) * 0.45 + 58, w: w - 64, h: (h - 126) * 0.55 };
  const P = new Plot(ctx, c, top, [0, NT8], [-3.6, 3.6]);
  P.axes({ xt: [], yt: [-3, 0, 3], grid: false });
  P.hline(0, { color: "muted", dash: [2, 3], lw: 1 });
  if (S8.tr.length > 1) {
    const x0 = NT8 - S8.tr.length;
    P.clip(() => {
      line(ctx, S8.tr.map((p, i) => [P.X(x0 + i), P.Y(p[0])]), c.miss, 1.3);
      line(ctx, S8.tr.map((p, i) => [P.X(x0 + i), P.Y(p[1])]), c.miss, 1.3, [4, 3]);
      line(ctx, S8.tr.map((p, i) => [P.X(x0 + i), P.Y((p[0] + p[1]) / 2)]), c.vio, 2.6);
    });
  }
  P.legend([["miss", tr("receiver 1 (실선), 2 (점선)", "receiver 1 (solid), 2 (dashed)")], ["vio", tr("두 noise의 평균", "average of the two")]], { w: 200 });
  txt(ctx, tr(`noise 파형 (σ = 1, ρ = ${fx(S8.rho, 2)})`, `noise traces (σ = 1, ρ = ${fx(S8.rho, 2)})`), 12, 16, { color: c.ink, size: 12, w: "600" });
  // 아래: M에 따른 평균의 variance / bottom: variance of the average against M
  const Q = new Plot(ctx, c, bot, [0.5, MMAX8 + 0.5], [0, 1.1]);
  Q.axes({ xt: [1, 2, 3, 4, 5, 6, 7, 8], yt: [0, 0.25, 0.5, 0.75, 1].map(TK), xlabel: tr("평균한 receiver 수 M", "number of receivers averaged, M") });
  Q.curve(M => 1 / M, 1, MMAX8, { color: "muted", dash: [5, 4], lw: 1.4 });
  if (S8.rho > 0) Q.hline(S8.rho, { color: "fa", dash: [6, 4], lw: 1.8 });
  const Ms = Array.from({ length: S8.mv }, (_, i) => i + 1);
  Q.clip(() => line(ctx, Ms.map(M => [Q.X(M), Q.Y(v8(M))]), c.sig, 2.4));
  Ms.forEach(M => dot(ctx, Q.X(M), Q.Y(v8(M)), 4, c.sig));
  for (let M = S8.mv + 1; M <= MMAX8; M++) txt(ctx, "×", Q.X(M), Q.Y(0.06), { color: c.muted, size: 13, align: "center" });
  if (S8.n > 20) Ms.forEach(M => dot(ctx, Q.X(M) + 7, Q.Y(S8.s2[M] / S8.n), 3.6, c.miss));
  Q.legend([["sig", "(1 + (M − 1)ρ)/M"], ["miss", tr("simulation", "simulation")], ["muted", tr("independent면 1/M", "1/M if independent")], ["fa", tr("바닥 ρ", "floor ρ")]], { w: 170 });
  txt(ctx, tr("평균한 noise의 variance ÷ σ²", "variance of the averaged noise ÷ σ²"), 12, bot.t - 12, { color: c.ink, size: 12, w: "600" });
  if (S8.mv < MMAX8) txt(ctx, tr(`× : ρ = ${fx(S8.rho, 2)}에서는 M ≤ ${S8.mv}만 가능`, `× : with ρ = ${fx(S8.rho, 2)} only M ≤ ${S8.mv} is possible`), bot.l + bot.w, bot.t + bot.h + 30, { color: c.muted, size: 11, align: "right" });
});
function read8() {
  const v2 = v8(2), g = 1 / v2;
  $("r8").textContent = tr(`ρ = ${fx(S8.rho, 2)}: M = 2 → Var(평균) = ${d4(v2)}σ², gain ${d4(g)} (${fx(10 * Math.log10(g), 2)} dB);  Var(N₁ − N₂) = 2(1 − ρ)σ² = ${d4(2 * (1 - S8.rho))}σ²`,
    `ρ = ${fx(S8.rho, 2)}: M = 2 → Var(average) = ${d4(v2)}σ², gain ${d4(g)} (${fx(10 * Math.log10(g), 2)} dB);  Var(N₁ − N₂) = 2(1 − ρ)σ² = ${d4(2 * (1 - S8.rho))}σ²`) +
    (S8.mv >= 8 ? tr(`\nM = 8 → Var(평균) ${eqs(v8(8))} ${d4(v8(8))}σ², gain ${fx(10 * Math.log10(1 / v8(8)), 2)} dB`, `\nM = 8 → Var(average) ${eqs(v8(8))} ${d4(v8(8))}σ², gain ${fx(10 * Math.log10(1 / v8(8)), 2)} dB`) : "") +
    (S8.n ? tr(`;  simulation ${S8.n.toLocaleString()}개: M = 2 → ${d4(S8.s2[2] / S8.n)}`, `;  simulation, ${S8.n.toLocaleString()} samples: M = 2 → ${d4(S8.s2[2] / S8.n)}`) : tr("\n'▶ 재생'으로 noise를 흘립니다.", "\nPress '▶ Play' to run the noise."));
}
anim({ play: "b8p", once: "b8o", reset: "b8r", target: "cv8",
  step: (dt, once) => { sim8(once ? 200 : 3); read8(); return S8.n < 30000; },
  onReset: () => { setup8(); read8(); }, draw: () => F8.repaint() });
bindRange("i8r", "o8r", v => fx(v, 2), v => { S8.rho = v; setup8(); read8(); F8.repaint(); });
setup8(); read8();
