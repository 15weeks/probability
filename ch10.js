/* 10장 joint, marginal, conditional distribution: 그림 code (pr.js, pr3d.js, prob.js 다음에 읽는다)
   Chapter 10, joint, marginal and conditional distributions: figure code (loaded after pr.js, pr3d.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation = 주황 (c.miss), 지금 구하는 event·slice = 초록 (c.ok), 오류·threshold = 빨강 (c.fa), 평균 = 보라 (c.vio)
   참고: pr3d.js의 animation 도구는 anim3d로 이름을 바꿨다 (2026-12-08); 이제 prob.js의 anim({…})과 겹치지 않아 script 순서와 상관없다
   Note: pr3d.js's animation helper was renamed anim3d (2026-12-08), so it no longer clashes with prob.js's anim({…}) and script order does not matter */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const side2 = (w, gap = 22) => w >= 600 + gap;                   // panels(w, h, 2, gap, 300)이 나란히 놓는 폭 / width at which panels(…, 2, gap, 300) goes side by side
const side3 = w => w >= 3 * 252 + 32;                            // panels(w, h, 3, 16, 252)
const alpha = (ctx, a, fn) => { ctx.save(); ctx.globalAlpha = a; fn(); ctx.restore(); };
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const d4 = v => (Math.abs(v) < 5e-5 ? "0" : v.toFixed(4)).replace(/^-/, "−");   // 표의 숫자는 늘 소수 넷째 자리 / table numbers always to 4 decimals
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const fr = (v, d, reduce = true) => { const k = Math.round(v * d); if (!k) return "0"; const g = reduce ? gcd(k, d) : 1; return `${k / g}/${d / g}`; };
const rowSums = P => P.map(r => r.reduce((a, b) => a + b, 0));
const colSums = P => P[0].map((_, j) => P.reduce((a, r) => a + r[j], 0));
const phi = (r, m, s) => Math.exp(-0.5 * ((r - m) / s) ** 2) / (s * 2.5066282746310002);
function hexRGB(s) {
  s = String(s).trim(); let m = s.match(/^#([0-9a-f]{6})$/i);
  if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^#([0-9a-f]{3})$/i); if (m) return [...m[1]].map(h => parseInt(h + h, 16));
  m = s.match(/rgba?\(([^)]+)\)/i); if (m) return m[1].split(",").slice(0, 3).map(Number);
  return [128, 128, 128];
}
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/* ---------- 표 그리기 도구 / table helpers ---------- */
// 칸 하나: 진하기 = 값 / vmax (파랑), 가운데에 글 / one cell: shade = value / vmax (blue), text in the middle
function heatCell(ctx, c, x, y, w, h, v, vmax, label, o = {}) {
  const t = vmax > 0 ? clamp(v / vmax, 0, 1) : 0, a = v > 1e-12 ? 0.1 + 0.72 * t : 0;
  if (a) alpha(ctx, a * (o.dim ? 0.35 : 1), () => { ctx.fillStyle = o.color || c.sig; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); });
  ctx.save(); ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.restore();
  if (label !== undefined && label !== null && label !== "") {
    const sz = o.size || clamp(Math.min(w * 0.21, h * 0.36), 8.5, 12.5);
    txt(ctx, label, x + w / 2, y + h / 2 + sz * 0.36, { color: o.dim ? c.muted : (a * (o.dim ? 0.35 : 1) > 0.55 ? c.bg : (v > 1e-12 ? c.ink : c.muted)), size: sz, align: "center", mono: true });
  }
}
function outline(ctx, x, y, w, h, color, lw = 3) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.strokeRect(x + lw / 2 + 1, y + lw / 2 + 1, w - lw - 2, h - lw - 2); ctx.restore(); }
// 움직이는 칩 (가장자리로 가는 칸의 값) / a moving chip (a cell value on its way to the margin)
function chip(ctx, c, x, y, s, w = 40, h = 18) {
  ctx.save(); ctx.fillStyle = c.bg; ctx.strokeStyle = c.ok; ctx.lineWidth = 1.6; rrect(ctx, x - w / 2, y - h / 2, w, h, 5); ctx.fill(); ctx.stroke(); ctx.restore();
  txt(ctx, s, x, y + 4, { color: c.ok, size: 10.5, align: "center", mono: true, w: "600" });
}

/* ---------- 예의 표 / the example tables ---------- */
const TH = [-Infinity, -1, 0, 1, Infinity];                       // quantizer thresholds
// 보낸 bit X (가로줄)와 level Y (세로줄)의 joint PMF / joint PMF of the sent bit X (rows) and the level Y (columns)
function chanTable(sig, p) {
  return [0, 1].map(x => { const s = 2 * x - 1, pr = x ? p : 1 - p; return [0, 1, 2, 3].map(y => pr * (Num.Phi((TH[y + 1] - s) / sig) - Num.Phi((TH[y] - s) / sig))); });
}
// 주사위 두 개의 min (가로줄)과 max (세로줄) / min (rows) and max (columns) of two dice
const MM = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => (j > i ? 2 / 36 : j === i ? 1 / 36 : 0)));
const ONE6 = ["1", "2", "3", "4", "5", "6"];

/* ---------- §1 joint PMF: channel과 표 / §1 joint PMF: the channel and its table ---------- */
const EV1 = {
  x1: (x, y) => x === 1, y3: (x, y) => y === 3, dec1: (x, y) => y >= 2,
  wrong: (x, y) => (x === 0 && y >= 2) || (x === 1 && y <= 1), cw: (x, y) => (x === 0 && y === 3) || (x === 1 && y === 0)
};
const EVN1 = { x1: ["X = 1 (1을 보냄)", "X = 1 (a 1 was sent)"], y3: ["Y = 3", "Y = 3"], dec1: ["Y ≥ 2 (1로 판정)", "Y ≥ 2 (decide 1)"], wrong: ["판정이 틀림", "wrong decision"], cw: ["자신 있게 틀림", "confidently wrong"] };
const S1 = { sig: 1, p: 0.5, sel: new Set(), ev: "wrong", cells: [] };
function setEv1(k) { S1.ev = k; S1.sel = new Set(); for (let x = 0; x < 2; x++) for (let y = 0; y < 4; y++) if (EV1[k](x, y)) S1.sel.add(x * 4 + y); }
// 왼쪽: 두 곡선을 threshold로 자른 조각 / left: the two curves cut at the thresholds
function chanPicture(ctx, c, b, sig, p, sel, title) {
  const pk = Math.max(p, 1 - p) * phi(0, 0, sig), ymax = Math.max(pk * 1.3, 0.05);
  const Q = new Plot(ctx, c, { l: b.x + 46, t: b.y + 42, w: b.w - 58, h: b.h - 86 }, [-4, 4], [0, ymax]);
  Q.axes({ xt: [-3, -2, -1, 0, 1, 2, 3], yt: niceTicks(0, ymax, 3), xlabel: tr("받은 값 r", "received value r") });
  for (let x = 0; x < 2; x++) for (let y = 0; y < 4; y++) if (sel.has(x * 4 + y)) {
    const pr = x ? p : 1 - p, m = 2 * x - 1;
    Q.area(r => pr * phi(r, m, sig), Math.max(-4, TH[y]), Math.min(4, TH[y + 1]), { color: "ok", alpha: 0.42 });
  }
  Q.curve(r => (1 - p) * phi(r, -1, sig), -4, 4, { color: "sig", dash: [6, 4] });
  Q.curve(r => p * phi(r, 1, sig), -4, 4, { color: "sig", lw: 2.4 });
  [-1, 0, 1].forEach(t => Q.vline(t, { color: "muted", dash: [3, 3], lw: 1.2 }));
  [-2.5, -0.5, 0.5, 2.5].forEach((m, y) => txt(ctx, `Y = ${y}`, Q.X(m), b.y + 36, { color: c.muted, size: 11, align: "center" }));
  txt(ctx, title, b.x + 4, b.y + 14, { color: c.ink, size: 12, w: "600" });
  Q.label(-1, (1 - p) * phi(-1, -1, sig), tr("X = 0 (점선)", "X = 0 (dashed)"), { color: "sig", dx: -6, dy: -6, align: "right", size: 11.5, w: "600" });
  Q.label(1, p * phi(1, 1, sig), "X = 1", { color: "sig", dx: 6, dy: -6, align: "left", size: 11.5, w: "600" });
}
// 2 × 4 표 (보낸 bit × level) / the 2 × 4 table (sent bit × level)
function chanGrid(ctx, c, b, J, o = {}) {
  const hw = 52, hh = 22, cw = Math.min(86, (b.w - hw - 10) / 4), ch = Math.min(o.chMax || 62, (b.h - hh - (o.foot ?? 56) - (o.top ?? 30)) / 2);
  const tx = b.x + hw + Math.max(0, (b.w - hw - 10 - 4 * cw) / 2), ty = b.y + (o.top ?? 30) + hh, vmax = Math.max(...J.flat()), cells = [];
  for (let y = 0; y < 4; y++) txt(ctx, `Y = ${y}`, tx + y * cw + cw / 2, ty - 7, { color: c.muted, size: 11, align: "center" });
  for (let x = 0; x < 2; x++) {
    txt(ctx, `X = ${x}`, tx - 8, ty + x * ch + ch / 2 + 4, { color: c.muted, size: 11.5, align: "right" });
    for (let y = 0; y < 4; y++) {
      const cx = tx + y * cw, cy = ty + x * ch, dim = o.dim ? o.dim(x, y) : false;
      heatCell(ctx, c, cx, cy, cw, ch, J[x][y], vmax, d4(J[x][y]), { dim });
      if (o.on && o.on(x, y)) outline(ctx, cx, cy, cw, ch, c.ok, 3);
      cells.push([cx, cy, cw, ch, x * 4 + y]);
    }
  }
  return { tx, ty, cw, ch, cells };
}
const F1 = fig("cv1", w => (side2(w) ? H(w, 0.42, 300, 360) : H(w, 1.25, 560, 680)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), J = chanTable(S1.sig, S1.p);
  chanPicture(ctx, c, P[0], S1.sig, S1.p, S1.sel, tr("channel: 곡선을 자른 조각의 넓이 = 표의 칸", "channel: areas of the cut pieces = table cells"));
  const b1 = P[1];
  txt(ctx, tr("joint PMF p_{X,Y}(x, y) (칸을 누르면 넣고 뺌)", "joint PMF p_{X,Y}(x, y) (click a cell to add or remove)"), b1.x + 4, b1.y + 14, { color: c.ink, size: 12, w: "600" });
  const g = chanGrid(ctx, c, b1, J, { on: (x, y) => S1.sel.has(x * 4 + y) });
  S1.cells = g.cells;
  const tot = [...S1.sel].reduce((a, k) => a + J[k >> 2][k & 3], 0), all = J.flat().reduce((a, b) => a + b, 0);
  txt(ctx, tr(`8칸의 합 = ${d4(all)}`, `sum of all 8 cells = ${d4(all)}`), g.tx, g.ty + 2 * g.ch + 20, { color: c.muted, size: 11.5 });
  txt(ctx, tr(`초록 칸의 합 = ${d4(tot)}`, `sum of the green cells = ${d4(tot)}`), g.tx, g.ty + 2 * g.ch + 40, { color: c.ok, size: 12.5, w: "700" });
  const q = J[1][2] / S1.p;
  txt(ctx, tr("칸 = P(X = x) × P(Y = y | X = x)", "cell = P(X = x) × P(Y = y | X = x)"), g.tx, g.ty + 2 * g.ch + 66, { color: c.ink, size: 11.5 });
  txt(ctx, tr(`예: p(1, 2) = ${fx(S1.p, 2)} × ${d4(q)} = ${d4(J[1][2])}`, `e.g. p(1, 2) = ${fx(S1.p, 2)} × ${d4(q)} = ${d4(J[1][2])}`), g.tx, g.ty + 2 * g.ch + 84, { color: c.muted, size: 11.5, mono: true });
});
F1.cv.addEventListener("pointerdown", ev => {
  const r = F1.cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  const hit = S1.cells.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]);
  if (!hit) return;
  S1.sel.has(hit[4]) ? S1.sel.delete(hit[4]) : S1.sel.add(hit[4]); S1.ev = null;
  $("i1v").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false"));
  upd1();
});
function upd1() {
  const J = chanTable(S1.sig, S1.p), ks = [...S1.sel].sort((a, b) => a - b), vals = ks.map(k => J[k >> 2][k & 3]);
  const tot = vals.reduce((a, b) => a + b, 0), name = S1.ev ? tr(...EVN1[S1.ev]) : tr("직접 고른 칸", "cells you chose");
  $("r1").textContent = ks.length
    ? `${name}: P = ${vals.map(d4).join(" + ")} = ${d4(tot)}` + (S1.ev === "wrong" ? tr(`  (= Q(1/σ) = ${d4(Num.Q(1 / S1.sig))}, P(X = 1)과 상관없음)`, `  (= Q(1/σ) = ${d4(Num.Q(1 / S1.sig))}, whatever P(X = 1) is)`) : "")
    : tr("고른 칸이 없습니다. 표의 칸을 누르거나 event button을 고르세요.", "No cells chosen. Click cells of the table or pick an event button.");
  F1.repaint();
}
bindRange("i1s", "o1s", v => fx(v, 2), v => { S1.sig = v; upd1(); });
bindRange("i1p", "o1p", v => fx(v, 2), v => { S1.p = v; upd1(); });
bindSeg("i1v", v => { setEv1(v); upd1(); });
setEv1("wrong"); upd1();

/* ---------- §2 marginal: 칸이 가장자리로 미끄러진다 (움직임) / §2 marginals: cells slide to the margins (animated) ---------- */
const T2 = {
  mm: { P: MM, rl: ONE6, cl: ONE6, corner: ["가로줄 X = min ↓   세로줄 Y = max →", "rows X = min ↓   columns Y = max →"], fmt: v => fr(v, 36, false), hw: 50, cmax: 70, rmax: 44 },
  ch: { P: chanTable(1, 0.5), rl: ["X = 0", "X = 1"], cl: ["Y = 0", "Y = 1", "Y = 2", "Y = 3"], corner: ["가로줄 X = 보낸 bit ↓   세로줄 Y = level → (σ = 1, P(X = 1) = 1/2)", "rows X = sent bit ↓   columns Y = level → (σ = 1, P(X = 1) = 1/2)"], fmt: d4, hw: 58, cmax: 100, rmax: 46 }
};
const S2 = { key: "mm", t: 0 };
const TOT2 = () => T2[S2.key].P.length + T2[S2.key].P[0].length;
const F2 = fig("cv2", w => (S2.key === "mm" ? H(w, 0.5, 350, 400) : H(w, 0.4, 270, 320)), (ctx, w, h, c) => {
  const T = T2[S2.key], P = T.P, nr = P.length, nc = P[0].length, px = rowSums(P), py = colSums(P), vmax = Math.max(...P.flat());
  const top = 30, hh = 22, gap = 16, foot = 12;
  const cw = Math.min(T.cmax, (w - 20 - T.hw - gap) / (nc + 1.35)), ch = Math.min(T.rmax, (h - top - hh - gap - foot) / (nr + 1));
  const x0 = 10 + T.hw + Math.max(0, (w - 20 - T.hw - gap - cw * (nc + 1.35)) / 2), y0 = top + hh, mx = x0 + nc * cw + gap, my = y0 + nr * ch + gap, mw = cw * 1.35;
  txt(ctx, tr(...T.corner), 10, 16, { color: c.ink, size: 12, w: "600" });
  for (let j = 0; j < nc; j++) txt(ctx, T.cl[j], x0 + j * cw + cw / 2, y0 - 7, { color: c.muted, size: 11, align: "center" });
  for (let i = 0; i < nr; i++) txt(ctx, T.rl[i], x0 - 8, y0 + i * ch + ch / 2 + 4, { color: c.muted, size: 11, align: "right" });
  txt(ctx, "p_X(x)", mx + mw / 2, y0 - 7, { color: c.sig, size: 11.5, align: "center", w: "700" });
  txt(ctx, "p_Y(y)", x0 - 8, my + ch / 2 + 4, { color: c.sig, size: 11.5, align: "right", w: "700" });
  const pr = i => clamp(S2.t - i, 0, 1), pc = j => clamp(S2.t - nr - j, 0, 1);
  for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) heatCell(ctx, c, x0 + j * cw, y0 + i * ch, cw, ch, P[i][j], vmax, T.fmt(P[i][j]));
  // 지금 옮기는 줄 / the line being moved
  for (let i = 0; i < nr; i++) if (pr(i) > 0 && pr(i) < 1) outline(ctx, x0, y0 + i * ch, nc * cw, ch, c.ok, 2.4);
  for (let j = 0; j < nc; j++) if (pc(j) > 0 && pc(j) < 1) outline(ctx, x0 + j * cw, y0, cw, nr * ch, c.ok, 2.4);
  // 가장자리 칸 / margin cells
  const pxm = Math.max(...px), pym = Math.max(...py);
  for (let i = 0; i < nr; i++) {
    const x = mx, y = y0 + i * ch, done = pr(i) >= 1;
    ctx.save(); ctx.strokeStyle = done ? c.sig : c.line; ctx.setLineDash(done ? [] : [4, 3]); ctx.strokeRect(x + 0.5, y + 1.5, mw - 1, ch - 3); ctx.restore();
    if (done) { alpha(ctx, 0.28, () => { ctx.fillStyle = c.sig; ctx.fillRect(x + 2, y + 3, (mw - 4) * px[i] / pxm, ch - 6); }); txt(ctx, T.fmt(px[i]), x + mw / 2, y + ch / 2 + 4, { color: c.ink, size: clamp(ch * 0.34, 9, 12), align: "center", mono: true, w: "600" }); }
  }
  for (let j = 0; j < nc; j++) {
    const x = x0 + j * cw, y = my, done = pc(j) >= 1;
    ctx.save(); ctx.strokeStyle = done ? c.sig : c.line; ctx.setLineDash(done ? [] : [4, 3]); ctx.strokeRect(x + 1.5, y + 0.5, cw - 3, ch - 1); ctx.restore();
    if (done) { const bh = (ch - 6) * py[j] / pym; alpha(ctx, 0.28, () => { ctx.fillStyle = c.sig; ctx.fillRect(x + 3, y + ch - 3 - bh, cw - 6, bh); }); txt(ctx, T.fmt(py[j]), x + cw / 2, y + ch / 2 + 4, { color: c.ink, size: clamp(Math.min(cw * 0.2, ch * 0.34), 8.5, 12), align: "center", mono: true, w: "600" }); }
  }
  // 움직이는 칩 / moving chips
  const chw = Math.min(46, cw * 0.9), chh = Math.min(18, ch * 0.6);
  for (let i = 0; i < nr; i++) { const t = pr(i); if (t > 0 && t < 1) for (let j = 0; j < nc; j++) if (P[i][j] > 0) { const sx = x0 + j * cw + cw / 2, e = ease(t); chip(ctx, c, sx + (mx + mw / 2 - sx) * e, y0 + i * ch + ch / 2, T.fmt(P[i][j]), chw, chh); } }
  for (let j = 0; j < nc; j++) { const t = pc(j); if (t > 0 && t < 1) for (let i = 0; i < nr; i++) if (P[i][j] > 0) { const sy = y0 + i * ch + ch / 2, e = ease(t); chip(ctx, c, x0 + j * cw + cw / 2, sy + (my + ch / 2 - sy) * e, T.fmt(P[i][j]), chw, chh); } }
});
function read2() {
  const T = T2[S2.key], P = T.P, nr = P.length, nc = P[0].length, px = rowSums(P), py = colSums(P), k = Math.floor(S2.t + 1e-9);
  const a = px.slice(0, Math.min(nr, k)).map(T.fmt), b = py.slice(0, clamp(k - nr, 0, nc)).map(T.fmt);
  $("r2").textContent = (S2.t <= 0 ? tr("'▶ 재생'이나 '한 줄씩'을 누르세요.\n", "Press '▶ Play' or 'One line'.\n") : "") +
    `p_X(x) = ${tr("가로줄의 합", "row sums")}: ${a.length ? a.join(", ") : "…"}${a.length === nr ? tr("  (합 1)", "  (total 1)") : ""}\n` +
    `p_Y(y) = ${tr("세로줄의 합", "column sums")}: ${b.length ? b.join(", ") : "…"}${b.length === nc ? tr("  (합 1)", "  (total 1)") : ""}`;
}
anim({ play: "b2p", once: "b2o", reset: "b2r", target: "cv2",
  step: (dt, once) => {
    if (once) { if (S2.t >= TOT2()) S2.t = 0; S2.t = Math.min(TOT2(), Math.floor(S2.t + 1e-9) + 1); } else S2.t = Math.min(TOT2(), S2.t + dt / 0.75);
    read2(); return S2.t < TOT2();
  },
  onReset: () => { S2.t = 0; read2(); }, draw: () => F2.repaint() });
$("b2p").addEventListener("click", () => { if (S2.t >= TOT2()) S2.t = 0; });   // 끝난 뒤 재생 = 처음부터 / play after the end restarts
bindSeg("i2t", v => { S2.key = v; S2.t = 0; F2.w = 0; read2(); F2.repaint(); });
read2();

/* ---------- §2 marginal 유도 띠 / derivation strip ---------- */
fig("d2a", HS, (ctx, w, h, c) => {
  const cell = Math.min((w - 84) / 6, (h - 66) / 6), x0 = Math.max(48, (w - 6 * cell) / 2 + 12), y0 = 42;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const k = Math.round(MM[i][j] * 36);
    heatCell(ctx, c, x0 + j * cell, y0 + i * cell, cell, cell, MM[i][j], 2 / 36, k ? String(k) : "", { dim: j !== 3 });
  }
  outline(ctx, x0 + 3 * cell, y0, cell, 4 * cell, c.ok, 2.6);
  for (let j = 0; j < 6; j++) txt(ctx, String(j + 1), x0 + j * cell + cell / 2, y0 - 5, { color: j === 3 ? c.ok : c.muted, size: 10, align: "center", mono: true, w: j === 3 ? "700" : "400" });
  for (let i = 0; i < 6; i++) txt(ctx, String(i + 1), x0 - 6, y0 + i * cell + cell / 2 + 3.5, { color: c.muted, size: 10, align: "right", mono: true });
  txt(ctx, tr("max →", "max →"), w - 8, 16, { color: c.muted, size: 10.5, align: "right" });
  txt(ctx, tr("min ↓ · 칸 × 1/36", "min ↓ · cells × 1/36"), x0, y0 + 6 * cell + 15, { color: c.muted, size: 10.5 });
});
fig("d2b", HS, (ctx, w, h, c) => {
  const base = h - 26, unit = (h - 76) / 7, bw = 44, bx = Math.max(52, w / 2 - 50);
  let y = base;
  [[1, 2], [2, 2], [3, 2], [4, 1]].forEach(([x, k], i) => {
    const hh = k * unit;
    alpha(ctx, 0.3 + 0.1 * i, () => { ctx.fillStyle = c.ok; ctx.fillRect(bx, y - hh, bw, hh); });
    ctx.save(); ctx.strokeStyle = c.ok; ctx.lineWidth = 1.2; ctx.strokeRect(bx + 0.5, y - hh + 0.5, bw - 1, hh - 1); ctx.restore();
    txt(ctx, `(${x}, 4)  ${k}/36`, bx + bw + 10, y - hh / 2 + 4, { color: c.ink, size: 11, mono: true });
    y -= hh;
  });
  line(ctx, [[bx - 14, base], [bx + bw + 14, base]], c.muted, 1.2);
  txt(ctx, "= 7/36", bx + bw / 2, y - 10, { color: c.sig, size: 13, align: "center", w: "700", mono: true });
  txt(ctx, "p_Y(4)", bx - 8, base - 3.5 * unit + 4, { color: c.sig, size: 11.5, align: "right", w: "700" });
});
fig("d2c", HS, (ctx, w, h, c) => {
  const py = colSums(MM), P = new Plot(ctx, c, { l: 40, t: 46, w: w - 52, h: h - 82 }, [0.4, 6.6], [0, 12.6 / 36]);
  P.axes({ xt: [1, 2, 3, 4, 5, 6], yt: [], xlabel: tr("y (max)", "y (max)"), grid: false });
  P.bars([1, 2, 3, 4, 5, 6], py, { color: x => (x === 4 ? c.ok : c.sig), w: 0.64, alpha: 0.78 });
  py.forEach((v, j) => P.label(j + 1, v, String(Math.round(v * 36)), { color: j === 3 ? "ok" : "sig", dy: -5, align: "center", size: 11, w: "700", mono: true }));
  txt(ctx, tr("/36, 합 = 36/36 = 1", "/36, total 36/36 = 1"), w - 8, 18, { color: c.muted, size: 11, align: "right" });
});

/* ---------- §3 conditional: 한 줄을 잘라 합으로 나누기 / §3 conditionals: slice one line, divide by its sum ---------- */
const S3 = { sig: 1, p: 0.5, sel: "y2" };
const F3 = fig("cv3", w => (side2(w) ? H(w, 0.4, 290, 340) : H(w, 1.1, 500, 600)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 22, 300), J = chanTable(S3.sig, S3.p), isY = S3.sel[0] === "y", k = +S3.sel[1];
  const onLine = (x, y) => (isY ? y === k : x === k);
  const b0 = P[0];
  txt(ctx, tr(`joint 표: ${isY ? "세로줄" : "가로줄"} ${isY ? "Y" : "X"} = ${k}만 남긴다`, `joint table: keep only the ${isY ? "column" : "row"} ${isY ? "Y" : "X"} = ${k}`), b0.x + 4, b0.y + 14, { color: c.ink, size: 12, w: "600" });
  const g = chanGrid(ctx, c, b0, J, { on: onLine, dim: (x, y) => !onLine(x, y), foot: 60 });
  const vals = isY ? [J[0][k], J[1][k]] : J[k].slice(), s = vals.reduce((a, b) => a + b, 0);
  txt(ctx, tr(`초록 줄의 합 = ${isY ? "p_Y" : "p_X"}(${k}) = ${d4(s)}`, `sum of the green line = ${isY ? "p_Y" : "p_X"}(${k}) = ${d4(s)}`), g.tx, g.ty + 2 * g.ch + 22, { color: c.ok, size: 12, w: "700" });
  txt(ctx, `÷ ${d4(s)} → (${vals.map(v => d4(v / s)).join(", ")})`, g.tx, g.ty + 2 * g.ch + 42, { color: c.sig, size: 11.5, mono: true, w: "600" });
  // 오른쪽: 칸 (초록)과 conditional (파랑) / right: the cells (green) and the conditional (blue)
  const b1 = P[1], n = vals.length, Q = new Plot(ctx, c, { l: b1.x + 44, t: b1.y + 48, w: b1.w - 56, h: b1.h - 92 }, [-0.6, n - 0.4], [0, 1.08]);
  Q.axes({ xt: vals.map((_, i) => [i, isY ? `X = ${i}` : `Y = ${i}`]), yt: [0, 0.25, 0.5, 0.75, 1], grid: true });
  const xs = vals.map((_, i) => i);
  Q.bars(xs.map(x => x - 0.18), vals, { color: "ok", w: 0.32, alpha: 0.7 });
  Q.bars(xs.map(x => x + 0.18), vals.map(v => v / s), { color: "sig", w: 0.32, alpha: 0.8 });
  vals.forEach((v, i) => { Q.label(i - 0.18, v, d4(v), { color: "ok", dy: -5, align: "center", size: 10, mono: true }); Q.label(i + 0.18, v / s, d4(v / s), { color: "sig", dy: -5, align: "center", size: 10, mono: true, w: "700" }); });
  txt(ctx, isY ? tr(`P(X = x | Y = ${k}) = 칸 ÷ ${d4(s)}`, `P(X = x | Y = ${k}) = cell ÷ ${d4(s)}`) : tr(`P(Y = y | X = ${k}) = 칸 ÷ ${d4(s)} (channel)`, `P(Y = y | X = ${k}) = cell ÷ ${d4(s)} (the channel)`), b1.x + 4, b1.y + 14, { color: c.ink, size: 12, w: "600" });
  const lx = b1.x + 48;
  alpha(ctx, 0.75, () => { ctx.fillStyle = c.ok; ctx.fillRect(lx, b1.y + 24, 11, 10); ctx.fillStyle = c.sig; ctx.fillRect(lx + 120, b1.y + 24, 11, 10); });
  txt(ctx, tr("칸 (joint)", "cell (joint)"), lx + 15, b1.y + 33, { color: c.ink, size: 11 });
  txt(ctx, "conditional", lx + 135, b1.y + 33, { color: c.ink, size: 11 });
});
function upd3() {
  const J = chanTable(S3.sig, S3.p), isY = S3.sel[0] === "y", k = +S3.sel[1];
  if (isY) {
    const s = J[0][k] + J[1][k], q = J[1][k] / s;
    $("r3").textContent = tr(`P(X = 1 | Y = ${k}) = ${d4(J[1][k])} / ${d4(s)} = ${d4(q)},  P(X = 0 | Y = ${k}) = ${d4(1 - q)}  → MAP 판정: ${q > 0.5 ? 1 : 0}`,
      `P(X = 1 | Y = ${k}) = ${d4(J[1][k])} / ${d4(s)} = ${d4(q)},  P(X = 0 | Y = ${k}) = ${d4(1 - q)}  → MAP decision: ${q > 0.5 ? 1 : 0}`);
  } else {
    const s = J[k].reduce((a, b) => a + b, 0);
    $("r3").textContent = tr(`P(Y = y | X = ${k}), y = 0…3: ${J[k].map(v => d4(v / s)).join(", ")}  (가로줄 합 p_X(${k}) = ${d4(s)}으로 나눔)`,
      `P(Y = y | X = ${k}), y = 0…3: ${J[k].map(v => d4(v / s)).join(", ")}  (divided by the row sum p_X(${k}) = ${d4(s)})`);
  }
  F3.repaint();
}
bindSeg("i3c", v => { S3.sel = v; upd3(); });
bindRange("i3s", "o3s", v => fx(v, 2), v => { S3.sig = v; upd3(); });
bindRange("i3p", "o3p", v => fx(v, 2), v => { S3.p = v; upd3(); });
upd3();

/* ---------- §3 conditional 유도 띠 (σ = 1, P(X = 1) = 1/2, Y = 2) / derivation strip ---------- */
const J0 = chanTable(1, 0.5);
fig("d3a", HS, (ctx, w, h, c) => {
  chanGrid(ctx, c, { x: 0, y: 14, w: w - 4, h: h - 14 }, J0, { on: (x, y) => y === 2, dim: (x, y) => y !== 2, foot: 18, top: 30, chMax: 52 });
});
function stripBars(ctx, c, w, h, vals, color, sumLabel, o = {}) {
  const P = new Plot(ctx, c, { l: 44, t: 44, w: w - 56, h: h - 74 }, [-0.6, 2.6], [0, 1.08]);
  P.axes({ xt: [[0, "X = 0"], [1, "X = 1"], [2, tr("합", "sum")]], yt: [0, 0.5, 1], grid: false });
  P.bars([0, 1], vals, { color, w: 0.5, alpha: 0.78 });
  vals.forEach((v, i) => P.label(i, v, d4(v), { color, dy: -5, align: "center", size: 10.5, mono: true, w: "700" }));
  const s = vals[0] + vals[1];
  ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = c.muted; ctx.strokeRect(P.X(1.75), P.Y(1), P.X(2.25) - P.X(1.75), P.Y(0) - P.Y(1)); ctx.restore();
  P.bars([2], [s], { color: o.sumColor || color, w: 0.5, alpha: 0.5 });
  P.label(2, s, sumLabel, { color: o.sumColor || color, dy: -5, align: "center", size: 10.5, mono: true, w: "700" });
}
fig("d3b", HS, (ctx, w, h, c) => stripBars(ctx, c, w, h, [J0[0][2], J0[1][2]], "ok", d4(J0[0][2] + J0[1][2])));
fig("d3c", HS, (ctx, w, h, c) => { const s = J0[0][2] + J0[1][2]; stripBars(ctx, c, w, h, [J0[0][2] / s, J0[1][2] / s], "sig", "1"); });

/* ---------- §4 independence: joint, 곱, 차이 / §4 independence: joint, product, difference ---------- */
const T4 = {
  dice: { P: Array.from({ length: 6 }, () => new Array(6).fill(1 / 36)), rl: ONE6, cl: ONE6, rn: ["첫째", "first"], cn: ["둘째", "second"], fmt: v => fr(v, 36), pfmt: v => fr(v, 36) },
  par: { P: Array.from({ length: 6 }, () => [1 / 12, 1 / 12]), rl: ONE6, cl: [["짝", "even"], ["홀", "odd"]], rn: ["첫째 눈", "first die"], cn: ["합의 홀짝", "parity of sum"], fmt: v => fr(v, 12), pfmt: v => fr(v, 12) },
  mm: { P: MM, rl: ONE6, cl: ONE6, rn: ["min", "min"], cn: ["max", "max"], fmt: v => fr(v, 36, false) },
  ch: { P: chanTable(1, 0.5), rl: ["0", "1"], cl: ["0", "1", "2", "3"], rn: ["X (bit)", "X (bit)"], cn: ["Y (level)", "Y (level)"], fmt: d4 }
};
let K4 = "dice";
const F4 = fig("cv4", w => (side3(w) ? H(w, 0.36, 290, 330) : H(w, 2.1, 900, 1000)), (ctx, w, h, c) => {
  const T = T4[K4], J = T.P, nr = J.length, nc = J[0].length, px = rowSums(J), py = colSums(J);
  const Pr = J.map((r, i) => r.map((_, j) => px[i] * py[j])), D = J.map((r, i) => r.map((v, j) => v - Pr[i][j]));
  const vmax = Math.max(...J.flat(), ...Pr.flat()), dmax = Math.max(...D.flat().map(Math.abs));
  const Pn = panels(w, h, 3, 16, 252);
  const titles = [tr("joint p(x, y)", "joint p(x, y)"), tr("곱 p_X(x) p_Y(y)", "product p_X(x) p_Y(y)"), tr("차이 = joint − 곱", "difference = joint − product")];
  Pn.forEach((b, k) => {
    txt(ctx, titles[k], b.x + 4, b.y + 15, { color: k === 2 ? c.fa : c.ink, size: 12, w: "600" });
    const hw = 30, hh = 46, cw = Math.min(nc === 2 ? 64 : 58, (b.w - hw - 10) / nc), ch = Math.min(44, (b.h - hh - 28) / nr), cell = nc === 2 ? null : Math.min(cw, ch);
    const CW = cell || cw, CH = cell || ch, tx = b.x + hw + Math.max(0, (b.w - hw - 10 - nc * CW) / 2), ty = b.y + hh;
    txt(ctx, `${tr(...T.rn)} ↓  ${tr(...T.cn)} →`, b.x + 4, b.y + 30, { color: c.muted, size: 10 });
    for (let j = 0; j < nc; j++) txt(ctx, Array.isArray(T.cl[j]) ? tr(...T.cl[j]) : T.cl[j], tx + j * CW + CW / 2, ty - 4, { color: c.muted, size: 9.5, align: "center" });
    for (let i = 0; i < nr; i++) txt(ctx, T.rl[i], tx - 6, ty + i * CH + CH / 2 + 3.5, { color: c.muted, size: 9.5, align: "right" });
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
      const x = tx + j * CW, y = ty + i * CH, show = CW >= 30;
      if (k === 0) heatCell(ctx, c, x, y, CW, CH, J[i][j], vmax, show ? T.fmt(J[i][j]) : "", { size: clamp(CW * 0.21, 8, 11) });
      else if (k === 1) heatCell(ctx, c, x, y, CW, CH, Pr[i][j], vmax, show ? (T.pfmt ? T.pfmt(Pr[i][j]) : d4(Pr[i][j]).replace(/^0\./, ".")) : "", { size: clamp(CW * 0.21, 8, 11) });
      else {
        const v = D[i][j], z = dmax > 1e-12 ? Math.abs(v) / dmax : 0;
        if (z > 1e-9) alpha(ctx, 0.12 + 0.7 * z, () => { ctx.fillStyle = v > 0 ? c.fa : c.sig; ctx.fillRect(x + 1, y + 1, CW - 2, CH - 2); });
        ctx.save(); ctx.strokeStyle = c.line; ctx.strokeRect(x + 0.5, y + 0.5, CW - 1, CH - 1); ctx.restore();
        const lab = Math.abs(v) < 5e-5 ? "0" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(3).replace(/^0\./, ".");
        if (show) txt(ctx, lab, x + CW / 2, y + CH / 2 + 3.5, { color: z > 0.65 ? c.bg : c.ink, size: clamp(CW * 0.2, 8, 11), align: "center", mono: true });
        if (J[i][j] === 0 && Pr[i][j] > 0) { ctx.save(); ctx.strokeStyle = c.fa; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + CW - 4, y + CH - 4); ctx.stroke(); ctx.restore(); }
      }
    }
    if (k === 2) txt(ctx, dmax < 1e-12 ? tr("모든 칸 0 → independent", "all cells 0 → independent") : tr("빨강: joint가 큼, 파랑: 작음, 사선: joint = 0", "red: joint larger, blue: smaller, slash: joint = 0"), b.x + 4, ty + nr * CH + 17, { color: dmax < 1e-12 ? c.ok : c.muted, size: 10.5, w: dmax < 1e-12 ? "700" : "400" });
  });
});
function upd4() {
  const T = T4[K4], J = T.P, px = rowSums(J), py = colSums(J);
  let best = [0, 0, 0], zero = null;
  J.forEach((r, i) => r.forEach((v, j) => { const d = Math.abs(v - px[i] * py[j]); if (d > best[0] + 1e-15) best = [d, i, j]; if (v === 0 && px[i] * py[j] > 0 && !zero) zero = [i, j]; }));
  const [d, i, j] = best, lab = (a, b) => `(${T.rl[a]}, ${Array.isArray(T.cl[b]) ? tr(...T.cl[b]) : T.cl[b]})`;
  if (d < 1e-12) $("r4").textContent = tr(`모든 칸에서 joint = 곱 (예: ${T.fmt(J[0][0])} = ${T.fmt(px[0])} × ${T.fmt(py[0])}) → independent`, `joint = product in every cell (e.g. ${T.fmt(J[0][0])} = ${T.fmt(px[0])} × ${T.fmt(py[0])}) → independent`);
  else $("r4").textContent = tr(`가장 큰 차이: 칸 ${lab(i, j)}에서 joint ${d4(J[i][j])}, 곱 ${d4(px[i] * py[j])}`, `largest difference: cell ${lab(i, j)}, joint ${d4(J[i][j])} vs product ${d4(px[i] * py[j])}`) +
    (zero ? tr(`; 칸 ${lab(...zero)}은 joint = 0인데 곱 = ${d4(px[zero[0]] * py[zero[1]])}`, `; cell ${lab(...zero)} has joint 0 but product ${d4(px[zero[0]] * py[zero[1]])}`) : "") + tr(" → dependent", " → dependent");
  F4.repaint();
}
bindSeg("i4t", v => { K4 = v; upd4(); });
upd4();

/* ---------- §5 joint PDF: heatmap + 3D surface + simulation (움직임) / heatmap + 3D surface + simulation (animated) ---------- */
const BG5 = Dist.binorm(0, 0, 1, Math.SQRT2, Math.SQRT1_2);
const D5 = {
  tri: { xr: [0, 1], yr: [0, 1], fmax: 2, f: (x, y) => (x >= 0 && y <= 1 && x <= y ? 2 : 0),
    F: (a, b) => { a = clamp(a, 0, 1); b = clamp(b, 0, 1); return a >= b ? b * b : 2 * a * b - a * a; },
    draw: R => { const u = R.u(), v = R.u(); return [Math.min(u, v), Math.max(u, v)]; }, ab: [0.3, 0.6], st: 0.01,
    fX: x => (x >= 0 && x <= 1 ? 2 * (1 - x) : 0), fY: y => (y >= 0 && y <= 1 ? 2 * y : 0),
    cY: x => [(x + 1) / 2, (1 - x) / Math.sqrt(12)], cX: y => [y / 2, y / Math.sqrt(12)] },
  gau: { xr: [-3, 3], yr: [-4, 4], fmax: 1 / (2 * Math.PI), f: (x, y) => BG5.pdf(x, y),
    F: (a, b) => Num.integrate(s => phi(s, 0, 1) * Num.Phi(b - s), -8, Math.max(-8, a), 1200),
    draw: R => { const x = R.norm(); return [x, x + R.norm()]; }, ab: [0, 0], st: 0.05,
    fX: x => phi(x, 0, 1), fY: y => phi(y, 0, Math.SQRT2), cY: x => [x, 1], cX: y => [y / 2, Math.SQRT1_2] },
  exp: { xr: [0, 4], yr: [0, 6], fmax: 0.5, f: (x, y) => (x >= 0 && y >= 0 ? Math.exp(-x) * 0.5 * Math.exp(-y / 2) : 0),
    F: (a, b) => (a <= 0 || b <= 0 ? 0 : (1 - Math.exp(-a)) * (1 - Math.exp(-b / 2))),
    draw: R => [R.expo(1), R.expo(0.5)], ab: [1, 1], st: 0.05,
    fX: x => (x >= 0 ? Math.exp(-x) : 0), fY: y => (y >= 0 ? 0.5 * Math.exp(-y / 2) : 0), cY: () => [2, 2], cX: () => [1, 1] }
};
// density를 위에서 본 그림 (한 번 그려 기억) / the density seen from above (drawn once, then cached)
const HEAT = new Map();
function heatImg(key, D, W, Hh, c) {
  const dpr = window.devicePixelRatio || 1; W = Math.max(2, Math.round(W * dpr)); Hh = Math.max(2, Math.round(Hh * dpr));
  const k = [key, W, Hh, c.sig, c.bg].join("|"); if (HEAT.has(k)) return HEAT.get(k);
  if (HEAT.size > 24) HEAT.clear();
  const cv = document.createElement("canvas"); cv.width = W; cv.height = Hh;
  const o = cv.getContext("2d"), img = o.createImageData(W, Hh), s = hexRGB(c.sig), b = hexRGB(c.bg);
  for (let j = 0; j < Hh; j++) {
    const y = D.yr[1] - (j + 0.5) / Hh * (D.yr[1] - D.yr[0]);
    for (let i = 0; i < W; i++) {
      const x = D.xr[0] + (i + 0.5) / W * (D.xr[1] - D.xr[0]), t = Math.min(1, D.f(x, y) / D.fmax) * 0.8, q = 4 * (j * W + i);
      img.data[q] = b[0] + (s[0] - b[0]) * t; img.data[q + 1] = b[1] + (s[1] - b[1]) * t; img.data[q + 2] = b[2] + (s[2] - b[2]) * t; img.data[q + 3] = 255;
    }
  }
  o.putImageData(img, 0, 0); HEAT.set(k, cv); return cv;
}
function heatPlot(ctx, c, key, box, labels = true) {
  const D = D5[key], P = new Plot(ctx, c, box, D.xr, D.yr);
  ctx.drawImage(heatImg(key, D, box.w, box.h, c), box.l, box.t, box.w, box.h);
  P.axes({ xt: labels ? niceTicks(D.xr[0], D.xr[1], 4) : [], yt: labels ? niceTicks(D.yr[0], D.yr[1], 4) : [], grid: false, xlabel: labels ? "x" : "" });
  if (labels) txt(ctx, "y", box.l - 36, box.t + box.h / 2 + 4, { color: c.muted, size: 12, align: "center" });
  if (key === "tri") line(ctx, [[P.X(0), P.Y(0)], [P.X(0), P.Y(1)], [P.X(1), P.Y(1)], [P.X(0), P.Y(0)]], c.sig, 1.3);
  return P;
}
const S5 = { d: "tri", a: 0.3, b: 0.6, R: rng(5), pts: [] };
const H5 = w => Math.round(clamp(w * 0.86, 280, 420));
const F5 = fig("cv5", H5, (ctx, w, h, c) => {
  const D = D5[S5.d], box = { l: 46, t: 30, w: w - 62, h: h - 74 };
  const P = heatPlot(ctx, c, S5.d, box);
  const ax = clamp(S5.a, D.xr[0], D.xr[1]), by = clamp(S5.b, D.yr[0], D.yr[1]);
  alpha(ctx, 0.16, () => { ctx.fillStyle = c.ok; ctx.fillRect(P.X(D.xr[0]), P.Y(by), P.X(ax) - P.X(D.xr[0]), P.Y(D.yr[0]) - P.Y(by)); });
  line(ctx, [[P.X(D.xr[0]), P.Y(by)], [P.X(ax), P.Y(by)], [P.X(ax), P.Y(D.yr[0])]], c.ok, 2.4);
  P.clip(() => { ctx.save(); ctx.fillStyle = c.miss; ctx.globalAlpha = 0.45; S5.pts.forEach(p => { ctx.beginPath(); ctx.arc(P.X(p[0]), P.Y(p[1]), 1.4, 0, 6.2832); ctx.fill(); }); ctx.restore(); });
  dot(ctx, P.X(ax), P.Y(by), 5, c.ok, c.bg);
  P.label(ax, by, "(a, b)", { color: "ok", dx: 7, dy: -7, size: 12, w: "700" });
  txt(ctx, tr("위에서 본 density (진할수록 큼)", "density from above (darker = larger)"), box.l, 16, { color: c.ink, size: 12, w: "600" });
});
// 3D surface. 세계 좌표 [−1, 1]² 위, 높이 = f / fmax / world square [−1, 1]², height = f / fmax
const F5s = fig3("cv5s", H5, (S, c) => {
  const D = D5[S5.d], [x0, x1] = D.xr, [y0, y1] = D.yr, zk = 0.9 / D.fmax;
  const U = x => -1 + 2 * (x - x0) / (x1 - x0), V = y => -1 + 2 * (y - y0) / (y1 - y0), ux = u => x0 + (u + 1) / 2 * (x1 - x0), vy = v => y0 + (v + 1) / 2 * (y1 - y0);
  const inR = (x, y) => x <= S5.a && y <= S5.b;
  S.curve([[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], [-1, -1, 0]], { color: c.line, lw: 1 });
  S.arrow([-1, -1, 0], [1.3, -1, 0], { color: c.muted, lw: 1.2, head: 8 }); S.arrow([1, -1, 0], [1, 1.3, 0], { color: c.muted, lw: 1.2, head: 8 });
  S.label([1.36, -1, 0], "x", { color: c.ink, it: true, size: 13 }); S.label([1, 1.36, 0], "y", { color: c.ink, it: true, size: 13 });
  niceTicks(x0, x1, 2).forEach(t => S.label([U(t), -1.14, 0], fx(t, 2), { color: c.muted, size: 10, w: "400", dx: -6, dy: 12 }));
  niceTicks(y0, y1, 2).filter(t => t > y0).forEach(t => S.label([1.14, V(t), 0], fx(t, 2), { color: c.muted, size: 10, w: "400", dx: 4, dy: 8 }));
  S.text2d(10, 18, tr(`높이 = density f(x, y) (가장 높은 곳 ${fx(D.fmax, 4)})`, `height = density f(x, y) (peak ${fx(D.fmax, 4)})`), { color: c.ink, size: 12 });
  const am = Math.min(S5.a, x1), bm = Math.min(S5.b, y1), Ua = U(clamp(am, x0, x1)), Vb = V(clamp(bm, y0, y1));
  if (S5.d === "tri") {
    // 높이 2인 '삼각 cake': 윗면 + 옆벽 세 개 / a triangular 'cake' of height 2: top plus three walls
    const n = 24, hz = 2 * zk, du = 2 / n;
    for (let i = 0; i < n; i++) for (let j = i; j < n; j++) {
      const u0 = -1 + i * du, u1 = u0 + du, v0 = -1 + j * du, v1 = v0 + du, xc = ux((u0 + u1) / 2), yc = vy((v0 + v1) / 2), col = inR(xc, yc) ? c.ok : c.sig;
      if (i === j) S.poly([[u0, v0, hz], [u0, v1, hz], [u1, v1, hz]], { fill: col, alpha: 0.9 });
      else S.poly([[u0, v0, hz], [u1, v0, hz], [u1, v1, hz], [u0, v1, hz]], { fill: col, alpha: 0.9 });
    }
    for (let i = 0; i < n; i++) {
      const s0 = -1 + i * du, s1 = s0 + du, m = (s0 + s1) / 2;
      S.poly([[-1, s0, 0], [-1, s1, 0], [-1, s1, hz], [-1, s0, hz]], { fill: inR(0, vy(m)) ? c.ok : c.sig, alpha: 0.5 });
      S.poly([[s0, 1, 0], [s1, 1, 0], [s1, 1, hz], [s0, 1, hz]], { fill: inR(ux(m), 1) ? c.ok : c.sig, alpha: 0.5 });
      S.poly([[s0, s0, 0], [s1, s1, 0], [s1, s1, hz], [s0, s0, hz]], { fill: inR(ux(m), vy(m)) ? c.ok : c.sig, alpha: 0.55 });
    }
    if (am < bm && am > 0) S.curve([[Ua, Math.max(Ua, -1), hz], [Ua, Vb, hz]], { color: c.ok, lw: 2.6, bias: 0.05 });
    if (bm > 0) S.curve([[-1, Vb, hz], [Math.min(Ua, Vb), Vb, hz]], { color: c.ok, lw: 2.6, bias: 0.05 });
  } else {
    const f = (u, v) => D.f(ux(u), vy(v)) * zk;
    S.surface(f, [-1, 1], [-1, 1], { n: 34, color: c.ok, alpha: 0.92, mesh: 0, domain: (u, v) => inR(ux(u), vy(v)) });
    S.surface(f, [-1, 1], [-1, 1], { n: 34, color: c.sig, alpha: 0.88, mesh: 0, domain: (u, v) => !inR(ux(u), vy(v)) });
    if (am > x0) S.curve(Array.from({ length: 41 }, (_, i) => { const y = y0 + (Math.min(bm, y1) - y0) * i / 40; return [Ua, V(y), D.f(clamp(am, x0, x1), y) * zk]; }), { color: c.ok, lw: 2.4, bias: 0.05 });
    if (bm > y0) S.curve(Array.from({ length: 41 }, (_, i) => { const x = x0 + (Math.min(am, x1) - x0) * i / 40; return [U(x), Vb, D.f(x, clamp(bm, y0, y1)) * zk]; }), { color: c.ok, lw: 2.4, bias: 0.05 });
  }
  if (am > x0 && bm > y0) S.curve([[-1, -1, 0.002], [Ua, -1, 0.002], [Ua, Vb, 0.002], [-1, Vb, 0.002], [-1, -1, 0.002]], { color: c.ok, lw: 1.6, dash: [5, 4] });
}, { az: -58, el: 38, range: 1.85, offy: 12 });
function read5() {
  const D = D5[S5.d], Fv = D.F(S5.a, S5.b), n = S5.pts.length, k = S5.pts.reduce((s, p) => s + (p[0] <= S5.a && p[1] <= S5.b ? 1 : 0), 0);
  $("r5").textContent = `F_{X,Y}(a, b) = P(X ≤ ${fx(S5.a, 2)}, Y ≤ ${fx(S5.b, 2)}) = ${d4(Fv)}  (${tr("초록 부피", "green volume")})` +
    (n ? tr(`\nsimulation: ${n.toLocaleString()}쌍 중 ${k.toLocaleString()}개가 영역 안 → ${d4(k / n)}`, `\nsimulation: ${k.toLocaleString()} of ${n.toLocaleString()} pairs inside the region → ${d4(k / n)}`) : tr("\n'▶ 재생'을 누르면 (X, Y) 쌍을 뽑아 점으로 찍습니다.", "\nPress '▶ Play' to draw (X, Y) pairs as dots."));
}
function setDens5(key) {
  const D = D5[key]; S5.d = key; S5.a = D.ab[0]; S5.b = D.ab[1]; S5.pts = []; S5.R.reseed(5);
  [["i5a", "o5a", D.xr, S5.a], ["i5b", "o5b", D.yr, S5.b]].forEach(([id, out, r, v]) => { const el = $(id); el.min = r[0]; el.max = r[1]; el.step = D.st; el.value = v; $(out).textContent = fx(v, 2); });
  read5(); F5.repaint(); F5s.repaint();
}
bindRange("i5a", "o5a", v => fx(v, 2), v => { S5.a = v; read5(); F5.repaint(); F5s.repaint(); });
bindRange("i5b", "o5b", v => fx(v, 2), v => { S5.b = v; read5(); F5.repaint(); F5s.repaint(); });
bindSeg("i5d", v => setDens5(v));
anim({ play: "b5p", once: "b5o", reset: "b5r", target: "cv5",
  step: (dt, once) => { const D = D5[S5.d], m = once ? 200 : 20; for (let i = 0; i < m; i++) S5.pts.push(D.draw(S5.R)); read5(); return S5.pts.length < 3000; },
  onReset: () => { S5.R.reseed(5); S5.pts = []; read5(); }, draw: () => F5.repaint() });
setDens5("tri");

/* ---------- §6 PDF 자르기: slice, marginal, conditional / §6 slicing a PDF ---------- */
const R6 = { tri: { x: [0.02, 0.9, 0.01, 0.4], y: [0.1, 0.98, 0.01, 0.8] }, gau: { x: [-2.5, 2.5, 0.05, 1], y: [-3, 3, 0.05, 1.2] }, exp: { x: [0, 3, 0.05, 1], y: [0, 5, 0.05, 1] } };
const S6 = { d: "tri", w: "x", v: 0.4 };
function slice6() {   // 자른 단면의 함수들 / functions of the cross-section
  const D = D5[S6.d], cutX = S6.w === "x", v = S6.v, r = cutX ? D.yr : D.xr;
  const s = t => (cutX ? D.f(v, t) : D.f(t, v)), A = cutX ? D.fX(v) : D.fY(v), m = cutX ? D.fY : D.fX, [cm, cs] = cutX ? D.cY(v) : D.cX(v);
  return { D, cutX, v, r, s, A, m, cm, cs, cond: t => (A > 0 ? s(t) / A : 0) };
}
const F6 = fig("cv6", w => (side2(w, 24) ? H(w, 0.46, 320, 400) : H(w, 1.45, 620, 760)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 24, 300), G = slice6(), D = G.D;
  const b0 = P[0], bw0 = Math.min(b0.w - 58, b0.h - 72), box = { l: b0.x + 46 + Math.max(0, (b0.w - 60 - bw0) / 2), t: b0.y + 30, w: bw0, h: b0.h - 72 };
  const Q = heatPlot(ctx, c, S6.d, box);
  if (G.cutX) line(ctx, [[Q.X(G.v), Q.Y(D.yr[0])], [Q.X(G.v), Q.Y(D.yr[1])]], c.ok, 2.6); else line(ctx, [[Q.X(D.xr[0]), Q.Y(G.v)], [Q.X(D.xr[1]), Q.Y(G.v)]], c.ok, 2.6);
  txt(ctx, G.cutX ? tr(`X = ${fx(G.v, 2)}에서 자르기`, `cut at X = ${fx(G.v, 2)}`) : tr(`Y = ${fx(G.v, 2)}에서 자르기`, `cut at Y = ${fx(G.v, 2)}`), b0.x + 4, b0.y + 16, { color: c.ok, size: 12, w: "700" });
  // 오른쪽: slice (초록), conditional (파랑), marginal (회색 점선), 평균 (보라) / right: slice, conditional, marginal, mean
  const b1 = P[1], ts = Array.from({ length: 301 }, (_, i) => G.r[0] + (G.r[1] - G.r[0]) * i / 300);
  const ymax = Math.max(...ts.map(t => Math.max(G.s(t), G.cond(t), G.m(t)))) * 1.15 || 1;
  const R = new Plot(ctx, c, { l: b1.x + 46, t: b1.y + 66, w: b1.w - 58, h: b1.h - 108 }, G.r, [0, ymax]);
  const nm = G.cutX ? "y" : "x";
  R.axes({ xt: niceTicks(G.r[0], G.r[1], 5), yt: niceTicks(0, ymax, 4), xlabel: nm });
  R.area(G.s, G.r[0], G.r[1], { color: "ok", alpha: 0.3, n: 400 });
  R.curve(G.s, G.r[0], G.r[1], { color: "ok", lw: 1.6, n: 400 });
  R.curve(G.m, G.r[0], G.r[1], { color: "muted", dash: [5, 4], lw: 1.6 });
  R.curve(G.cond, G.r[0], G.r[1], { color: "sig", lw: 2.6, n: 400 });
  R.vline(G.cm, { color: "vio", dash: [6, 3], lw: 2 });
  const sv = fx(G.v, 2), items = G.cutX
    ? [["ok", `slice f(${sv}, y): ${tr("넓이", "area")} = f_X(${sv})`], ["sig", `f_{Y|X}(y | ${sv})`], ["muted", `marginal f_Y(y)`], ["vio", `E[Y | X = ${sv}]`]]
    : [["ok", `slice f(x, ${sv}): ${tr("넓이", "area")} = f_Y(${sv})`], ["sig", `f_{X|Y}(x | ${sv})`], ["muted", `marginal f_X(x)`], ["vio", `E[X | Y = ${sv}]`]];
  const half = (b1.w - 8) / 2;
  items.forEach(([k, s], i) => { const lx = b1.x + 4 + (i % 2) * half, ly = b1.y + 30 + Math.floor(i / 2) * 17; alpha(ctx, 0.85, () => { ctx.fillStyle = c[k]; ctx.fillRect(lx, ly, 12, 10); }); txt(ctx, s, lx + 17, ly + 9, { color: c.ink, size: 11.5 }); });
  txt(ctx, tr("단면: 넓이로 나누면 conditional", "cross-section: divide by its area for the conditional"), b1.x + 4, b1.y + 16, { color: c.ink, size: 12, w: "600" });
});
function upd6() {
  const G = slice6(), sv = fx(G.v, 2);
  $("r6").textContent = G.cutX
    ? tr(`f_X(${sv}) = ${d4(G.A)} (초록 넓이) → f_{Y|X}(y | ${sv}) = slice ÷ ${d4(G.A)}; E[Y | X = ${sv}] = ${d4(G.cm)}, standard deviation ${d4(G.cs)}`, `f_X(${sv}) = ${d4(G.A)} (green area) → f_{Y|X}(y | ${sv}) = slice ÷ ${d4(G.A)}; E[Y | X = ${sv}] = ${d4(G.cm)}, standard deviation ${d4(G.cs)}`)
    : tr(`f_Y(${sv}) = ${d4(G.A)} (초록 넓이) → f_{X|Y}(x | ${sv}) = slice ÷ ${d4(G.A)}; E[X | Y = ${sv}] = ${d4(G.cm)}, standard deviation ${d4(G.cs)}`, `f_Y(${sv}) = ${d4(G.A)} (green area) → f_{X|Y}(x | ${sv}) = slice ÷ ${d4(G.A)}; E[X | Y = ${sv}] = ${d4(G.cm)}, standard deviation ${d4(G.cs)}`);
  F6.repaint();
}
function setRange6() {
  const [lo, hi, st, v0] = R6[S6.d][S6.w], el = $("i6v");
  el.min = lo; el.max = hi; el.step = st; el.value = v0; S6.v = v0; $("o6v").textContent = fx(v0, 2);
}
bindRange("i6v", "o6v", v => fx(v, 2), v => { S6.v = v; upd6(); });
bindSeg("i6d", v => { S6.d = v; setRange6(); upd6(); });
bindSeg("i6w", v => { S6.w = v; setRange6(); upd6(); });
setRange6(); upd6();

/* ---------- §6 유도 띠: 삼각형을 x = 0.4에서 / derivation strip: the triangle at x = 0.4 ---------- */
fig("d6a", HS, (ctx, w, h, c) => {
  const s = Math.min(w - 70, h - 62), box = { l: Math.max(46, (w - s) / 2 + 8), t: 40, w: s, h: s };
  const P = heatPlot(ctx, c, "tri", box, false);
  line(ctx, [[P.X(0.4), P.Y(0)], [P.X(0.4), P.Y(1)]], c.ok, 2.6);
  P.label(0.4, 0, "x = 0.4", { color: "ok", dy: 14, align: "center", size: 11, w: "700" });
  P.label(0, 1, "y = 1", { color: "muted", dx: -6, dy: 4, align: "right", size: 10 }); P.label(1, 0, "x = 1", { color: "muted", dy: 14, align: "center", size: 10 });
  P.label(0.25, 0.8, "f = 2", { color: "bg", size: 11.5, w: "700", align: "center" });
});
function stripSlice(ctx, c, w, h, fn) {
  const P = new Plot(ctx, c, { l: 44, t: 42, w: w - 56, h: h - 80 }, [0, 1], [0, 2.5]);
  P.axes({ xt: [[0, "0"], [0.4, "0.4"], [0.7, "0.7"], [1, "1"]], yt: [0, 1, 2], grid: false, xlabel: "y" });
  fn(P);
}
fig("d6b", HS, (ctx, w, h, c) => stripSlice(ctx, c, w, h, P => {
  alpha(ctx, 0.35, () => { ctx.fillStyle = c.ok; ctx.fillRect(P.X(0.4), P.Y(2), P.X(1) - P.X(0.4), P.Y(0) - P.Y(2)); });
  line(ctx, [[P.X(0.4), P.Y(0)], [P.X(0.4), P.Y(2)], [P.X(1), P.Y(2)], [P.X(1), P.Y(0)]], c.ok, 2);
  P.label(0.7, 1, tr("넓이 = 2 × 0.6", "area = 2 × 0.6"), { color: "ok", align: "center", size: 11, w: "700" });
  P.label(0.7, 1, "= 1.2", { color: "ok", dy: 15, align: "center", size: 11.5, w: "700", mono: true });
}));
fig("d6c", HS, (ctx, w, h, c) => stripSlice(ctx, c, w, h, P => {
  line(ctx, [[P.X(0.4), P.Y(0)], [P.X(0.4), P.Y(2)], [P.X(1), P.Y(2)], [P.X(1), P.Y(0)]], c.ok, 1.3, [4, 3]);
  alpha(ctx, 0.3, () => { ctx.fillStyle = c.sig; ctx.fillRect(P.X(0.4), P.Y(1 / 0.6), P.X(1) - P.X(0.4), P.Y(0) - P.Y(1 / 0.6)); });
  line(ctx, [[P.X(0.4), P.Y(0)], [P.X(0.4), P.Y(1 / 0.6)], [P.X(1), P.Y(1 / 0.6)], [P.X(1), P.Y(0)]], c.sig, 2.4);
  P.vline(0.7, { color: "vio", dash: [5, 3], lw: 2 });
  P.label(0.4, 1 / 0.6, "1/0.6", { color: "sig", dx: -4, dy: -6, align: "right", size: 10.5, w: "700", mono: true });
}));

/* ---------- §7 2D LOTUS: g 값의 표 + simulation 평균 (움직임) / g on the table + simulated running average (animated) ---------- */
const G7 = {
  xy: { f: (x, y) => x * y, E: 49 / 4, Es: "49/4", gE: 14651 / 1296, yr: [6, 20] },
  gap: { f: (x, y) => y - x, E: 35 / 18, Es: "35/18", gE: 35 / 18, yr: [0, 4] },
  sum: { f: (x, y) => x + y, E: 7, Es: "7", gE: 7, yr: [4, 10] },
  gap2: { f: (x, y) => (y - x) ** 2, E: 35 / 6, Es: "35/6", gE: 1225 / 324, yr: [0, 12] },
  ind: { f: (x, y) => (y - x >= 3 ? 1 : 0), E: 1 / 3, Es: "12/36 = 1/3", gE: 0, yr: [0, 1] }
};
const S7 = { g: "xy", R: rng(7), n: 0, sum: 0, path: [] };
const N7 = 20000;
function throw7(m) {
  const G = G7[S7.g];
  for (let i = 0; i < m && S7.n < N7; i++) {
    const a = S7.R.int(1, 6), b = S7.R.int(1, 6); S7.sum += G.f(Math.min(a, b), Math.max(a, b)); S7.n++;
    if (S7.n <= 200) S7.path.push([Math.log10(S7.n), S7.sum / S7.n]);
  }
  if (S7.n > 200) S7.path.push([Math.log10(S7.n), S7.sum / S7.n]);
}
const F7 = fig("cv7", w => (side2(w, 24) ? H(w, 0.44, 300, 380) : H(w, 1.3, 560, 680)), (ctx, w, h, c) => {
  const Pn = panels(w, h, 2, 24, 300), G = G7[S7.g];
  // 왼쪽: g(x, y)가 적힌 표, 진하기 = 확률 / left: table with g(x, y), shade = probability
  const b0 = Pn[0], hw = 26, hh = 40, cell = Math.min((b0.w - hw - 12) / 6, (b0.h - hh - 34) / 6), tx = b0.x + hw + Math.max(0, (b0.w - hw - 12 - 6 * cell) / 2), ty = b0.y + hh;
  txt(ctx, tr("칸의 숫자 = g(x, y), 진하기 = 확률", "number = g(x, y), shade = probability"), b0.x + 4, b0.y + 15, { color: c.ink, size: 12, w: "600" });
  txt(ctx, tr("min ↓  max →", "min ↓  max →"), b0.x + 4, b0.y + 31, { color: c.muted, size: 10.5 });
  for (let j = 0; j < 6; j++) txt(ctx, String(j + 1), tx + j * cell + cell / 2, ty - 5, { color: c.muted, size: 10, align: "center", mono: true });
  for (let i = 0; i < 6; i++) {
    txt(ctx, String(i + 1), tx - 6, ty + i * cell + cell / 2 + 3.5, { color: c.muted, size: 10, align: "right", mono: true });
    for (let j = 0; j < 6; j++) {
      const p = MM[i][j], v = G.f(i + 1, j + 1);
      heatCell(ctx, c, tx + j * cell, ty + i * cell, cell, cell, p, 2 / 36, p > 0 ? String(+v.toFixed(2)) : "", { size: clamp(cell * 0.3, 8.5, 12) });
    }
  }
  txt(ctx, `E[g] = Σ g·p = ${G.Es}`, tx, ty + 6 * cell + 20, { color: c.sig, size: 12, w: "700" });
  // 오른쪽: 평균의 경로 (log 축) / right: running average on a log axis
  const b1 = Pn[1], L = Math.log10(N7), Q = new Plot(ctx, c, { l: b1.x + 48, t: b1.y + 30, w: b1.w - 60, h: b1.h - 72 }, [0, L], G.yr);
  Q.axes({ xt: [[0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10⁴"]], yt: niceTicks(G.yr[0], G.yr[1], 4), xlabel: tr("던진 횟수 n (log)", "throws n (log)") });
  Q.hline(G.E, { color: "sig", dash: [7, 4], lw: 2 });
  if (Math.abs(G.gE - G.E) > 1e-9) Q.hline(G.gE, { color: "vio", dash: [3, 3], lw: 1.6 });
  if (S7.path.length > 1) Q.clip(() => line(ctx, S7.path.map(p => [Q.X(p[0]), Q.Y(p[1])]), c.miss, 2));
  Q.legend([["sig", `E[g] = ${G.Es}`], ["vio", `g(E[X], E[Y]) = ${fx(G.gE, 4)}`], ["miss", tr("simulation 평균", "simulated average")]], { w: 190 });
  txt(ctx, tr("simulation: g의 평균이 E[g]로", "simulation: the average of g settles at E[g]"), b1.x + 4, b1.y + 16, { color: c.ink, size: 12, w: "600" });
});
function read7() {
  const G = G7[S7.g];
  $("r7").textContent = `E[g(X, Y)] = Σ g(x, y) p(x, y) = ${G.Es} = ${d4(G.E)};  g(E[X], E[Y]) = ${d4(G.gE)}` +
    (S7.n ? tr(`\nsimulation ${S7.n.toLocaleString()}번: 평균 ${d4(S7.sum / S7.n)}`, `\nsimulation, ${S7.n.toLocaleString()} throws: average ${d4(S7.sum / S7.n)}`) : tr("\n'▶ 재생'으로 주사위를 던집니다.", "\nPress '▶ Play' to throw the dice."));
}
anim({ play: "b7p", once: "b7o", reset: "b7r", target: "cv7",
  step: (dt, once) => { throw7(once ? 100 : 25); read7(); return S7.n < N7; },
  onReset: () => { S7.R.reseed(7); S7.n = 0; S7.sum = 0; S7.path = []; read7(); }, draw: () => F7.repaint() });
bindSeg("i7g", v => { S7.g = v; S7.R.reseed(7); S7.n = 0; S7.sum = 0; S7.path = []; read7(); F7.repaint(); });
read7();

/* ---------- §8 보낸 bit와 받은 값: density, histogram, posterior (움직임) / §8 sent bit and received value (animated) ---------- */
const S8 = { sig: 1, p: 0.5, R: rng(8), n: 0, err: 0, hist: new Array(64).fill(0), c0: new Array(32).fill(0), c1: new Array(32).fill(0) };
const thr8 = () => (S8.sig * S8.sig / 2) * Math.log((1 - S8.p) / S8.p);
const pe8 = () => { const t = thr8(); return (1 - S8.p) * Num.Q((1 + t) / S8.sig) + S8.p * Num.Q((1 - t) / S8.sig); };
const post8 = r => 1 / (1 + (1 - S8.p) / S8.p * Math.exp(-2 * r / (S8.sig * S8.sig)));
function sim8(m) {
  const t = thr8();
  for (let i = 0; i < m; i++) {
    const x = S8.R.u() < S8.p ? 1 : 0, r = 2 * x - 1 + S8.sig * S8.R.norm();
    S8.n++; if ((r > t ? 1 : 0) !== x) S8.err++;
    if (r >= -4 && r < 4) { S8.hist[Math.floor((r + 4) / 0.125)]++; const k = Math.floor((r + 4) / 0.25); if (x) S8.c1[k]++; else S8.c0[k]++; }
  }
}
function reset8() { S8.R.reseed(8); S8.n = 0; S8.err = 0; S8.hist.fill(0); S8.c0.fill(0); S8.c1.fill(0); }
const F8 = fig("cv8", w => H(w, 0.74, 450, 580), (ctx, w, h, c) => {
  const sg = S8.sig, p = S8.p, t = thr8(), g0 = r => (1 - p) * phi(r, -1, sg), g1 = r => p * phi(r, 1, sg), mix = r => g0(r) + g1(r);
  const top = { l: 52, t: 30, w: w - 66, h: (h - 118) * 0.58 }, bot = { l: 52, t: 30 + (h - 118) * 0.58 + 56, w: w - 66, h: (h - 118) * 0.42 };
  let ymax = 0; for (let r = -4; r <= 4; r += 0.02) ymax = Math.max(ymax, mix(r)); ymax *= 1.3;
  const P = new Plot(ctx, c, top, [-4, 4], [0, ymax]);
  P.axes({ xt: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yt: niceTicks(0, ymax, 3) });
  P.area(g0, t, 4, { color: "fa", alpha: 0.3 }); P.area(g1, -4, t, { color: "fa", alpha: 0.3 });
  if (S8.n) P.hist(Array.from({ length: 65 }, (_, i) => -4 + i * 0.125), S8.hist.map(k => k / (S8.n * 0.125)), { color: "miss", alpha: 0.5 });
  P.curve(g0, -4, 4, { color: "sig", dash: [6, 4], lw: 1.8 }); P.curve(g1, -4, 4, { color: "sig", lw: 1.8 }); P.curve(mix, -4, 4, { color: "sig", lw: 3 });
  P.vline(t, { color: "fa", dash: [6, 3], lw: 2 });
  txt(ctx, tr("X = 0: (1 − p) f(r | 0), 점선", "X = 0: (1 − p) f(r | 0), dashed"), P.X(-1), P.Y(g0(-1) * 0.55), { color: c.sig, size: 11, align: "center", w: "600", halo: c.bg });
  txt(ctx, "X = 1: p f(r | 1)", P.X(1), P.Y(g1(1) * 0.55), { color: c.sig, size: 11, align: "center", w: "600", halo: c.bg });
  P.legend([["sig", tr("f_R = 두 곡선의 합 (굵은 선)", "f_R = sum of the two (thick)")], ["miss", tr(`받은 값 histogram (${S8.n.toLocaleString()}개)`, `histogram of received values (${S8.n.toLocaleString()})`)], ["fa", tr("error 넓이, threshold", "error areas, threshold")]], { w: 230 });
  txt(ctx, tr("joint의 두 가로줄 (곡선)과 marginal", "the two rows of the joint (curves) and the marginal"), 12, 16, { color: c.ink, size: 12, w: "600" });
  // 아래: posterior / bottom: posterior
  const Q = new Plot(ctx, c, bot, [-4, 4], [0, 1]);
  Q.axes({ xt: [-4, -3, -2, -1, 0, 1, 2, 3, 4], yt: [0, 0.5, 1], xlabel: tr("받은 값 r", "received value r") });
  Q.hline(0.5, { color: "muted", dash: [3, 3], lw: 1.2 });
  Q.curve(post8, -4, 4, { color: "sig", lw: 2.6 });
  Q.vline(t, { color: "fa", dash: [6, 3], lw: 2 });
  for (let k = 0; k < 32; k++) { const m = S8.c0[k] + S8.c1[k]; if (m >= 15) dot(ctx, Q.X(-4 + (k + 0.5) * 0.25), Q.Y(S8.c1[k] / m), 3.6, c.miss); }
  Q.label(t, 1, `r* = ${fx(t, 4)}`, { color: "fa", dx: 6, dy: 12, size: 11.5, w: "700" });
  txt(ctx, tr("posterior P(X = 1 | R = r): 파란 곡선 = 계산, 주황 점 = simulation", "posterior P(X = 1 | R = r): blue = computed, orange = simulation"), 12, bot.t - 12, { color: c.ink, size: 12, w: "600" });
});
function read8() {
  const t = thr8();
  $("r8").textContent = tr(`threshold r* = ${d4(t)},  P_e (계산) = ${d4(pe8())}`, `threshold r* = ${d4(t)},  P_e (computed) = ${d4(pe8())}`) +
    (S8.n ? tr(`;  simulation ${S8.n.toLocaleString()}개: 틀린 판정 비율 ${d4(S8.err / S8.n)}`, `;  simulation, ${S8.n.toLocaleString()} bits: fraction decided wrong ${d4(S8.err / S8.n)}`) : "") +
    tr(`\nP(X = 1 | R = 0.5) = ${d4(post8(0.5))},  P(X = 1 | R = 1) = ${d4(post8(1))}`, `\nP(X = 1 | R = 0.5) = ${d4(post8(0.5))},  P(X = 1 | R = 1) = ${d4(post8(1))}`);
}
anim({ play: "b8p", once: "b8o", reset: "b8r", target: "cv8",
  step: (dt, once) => { sim8(once ? 500 : 60); read8(); return S8.n < 40000; },
  onReset: () => { reset8(); read8(); }, draw: () => F8.repaint() });
bindRange("i8s", "o8s", v => fx(v, 2), v => { S8.sig = v; reset8(); read8(); F8.repaint(); });
bindRange("i8p", "o8p", v => fx(v, 2), v => { S8.p = v; reset8(); read8(); F8.repaint(); });
read8();
