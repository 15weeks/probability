/* 3장 independence와 sequential experiment: 그림 code (pr.js, prob.js 다음에 읽는다)
   Chapter 3, independence and sequential experiments: figure code (loaded after pr.js and prob.js)
   색 약속 / colour code: 이론 = 파랑 (c.sig), simulation = 주황 (c.miss), 지금 구하는 event·동작하는 길 = 초록 (c.ok), 오류·고장·threshold = 빨강 (c.fa), 비교 대상 = 보라 (c.vio);
   주사위 그림에서 A = 주황, B = 초록 / in the dice figures A is orange and B is green */
"use strict";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = (w, k = 0.55, lo = 260, hi = 420) => Math.round(clamp(w * k, lo, hi));
const HS = w => Math.round(clamp(w * 0.8, 170, 220));           // 유도 띠 그림 높이 / derivation-strip picture height
const sum = a => a.reduce((s, v) => s + v, 0);
function fillR(ctx, color, x, y, w, h, a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.restore(); }
function strokeR(ctx, color, x, y, w, h, lw = 1, dash = null) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.strokeRect(x, y, w, h); ctx.restore(); }
function ring(ctx, x, y, r, color, lw = 2.5) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
const pop = i => { let k = 0; while (i) { k += i & 1; i >>= 1; } return k; };   // 1의 개수 / number of 1 bits

/* ---------- §1 independence: 주사위 36칸과 넓이 그림 / independence: the 36 dice cells and the area picture ---------- */
const DICE = Array.from({ length: 36 }, (_, i) => [Math.floor(i / 6) + 1, (i % 6) + 1]);
const EVA1 = { ev: d => d[0] % 2 === 0, f6: d => d[0] === 6, s7: d => d[0] + d[1] === 7 };
const EVB1 = { o2: d => d[1] % 2 === 1, dbl: d => d[0] === d[1], s7: d => d[0] + d[1] === 7, s9: d => d[0] + d[1] >= 9 };
const S1 = { a: "ev", b: "s7" };
function counts1() {
  const A = EVA1[S1.a], B = EVB1[S1.b]; let nA = 0, nB = 0, nAB = 0;
  DICE.forEach(d => { const a = A(d), b = B(d); if (a) nA++; if (b) nB++; if (a && b) nAB++; });
  return { nA, nB, nAB };
}
// 넓이 그림: 폭이 P(B), P(Bᶜ)인 두 줄 안에서 A의 높이 / area picture: the height of A inside the columns of widths P(B) and P(Bᶜ)
function mosaicAB(ctx, c, x, y, s, pB, hB, hBc, pA, o = {}) {
  const wB = pB * s;
  fillR(ctx, c.ok, x, y, wB, s, 0.14);
  fillR(ctx, c.miss, x, y + s - hB * s, wB, hB * s, 0.6);
  fillR(ctx, c.miss, x + wB, y + s - hBc * s, s - wB, hBc * s, 0.32);
  if (o.hiAB) fillR(ctx, c.ok, x, y + s - hB * s, wB, hB * s, 0.7);
  line(ctx, [[x + wB, y], [x + wB, y + s]], c.ok, 1.8);
  strokeR(ctx, c.muted, x, y, s, s, 1.3);
  line(ctx, [[x, y + s - pA * s], [x + s, y + s - pA * s]], c.sig, 1.6, [6, 4]);
  return wB;
}
const s1n = w => Math.min((w - 40) / 6, 46);   // 좁은 화면의 칸 크기 / cell size on narrow screens
const F1 = fig("cv1", w => (w >= 640 ? H(w, 0.46, 330, 400) : Math.round(6 * s1n(w) + 86 + 300)), (ctx, w, h, c) => {
  const h0 = Math.round(6 * s1n(w) + 86), P = w >= 640 ? panels(w, h, 2, 26, 300) : [{ x: 0, y: 0, w, h: h0 }, { x: 0, y: h0, w, h: h - h0 }];
  const A = EVA1[S1.a], B = EVB1[S1.b], { nA, nB, nAB } = counts1();
  // 왼쪽: 36칸 / left: the 36 cells
  const p0 = P[0], s0 = Math.min((p0.w - 40) / 6, (p0.h - 84) / 6), gx = p0.x + 26 + (p0.w - 30 - 6 * s0) / 2, gy = p0.y + 42;
  txt(ctx, tr("Ω: 주사위 두 개의 36칸", "Ω: the 36 cells of two dice"), p0.x + 4, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  DICE.forEach((d, i) => {
    const x = gx + (i % 6) * s0, y = gy + Math.floor(i / 6) * s0, a = A(d), b = B(d);
    if (b) fillR(ctx, c.ok, x + 1, y + 1, s0 - 2, s0 - 2, 0.22);
    if (a && b) fillR(ctx, c.miss, x + 1, y + 1, s0 - 2, s0 - 2, 0.55);
    strokeR(ctx, c.line, x + 0.5, y + 0.5, s0 - 1, s0 - 1);
    if (b) strokeR(ctx, c.ok, x + 1.5, y + 1.5, s0 - 3, s0 - 3, 2);
    if (a) strokeR(ctx, c.miss, x + 5, y + 5, s0 - 10, s0 - 10, 2);
    txt(ctx, String(d[0] + d[1]), x + s0 / 2, y + s0 / 2 + 4, { color: a && b ? c.ink : c.muted, size: Math.min(11.5, s0 * 0.32), align: "center", mono: true });
  });
  for (let j = 0; j < 6; j++) txt(ctx, String(j + 1), gx + j * s0 + s0 / 2, gy - 6, { color: c.muted, size: 10.5, align: "center", mono: true });
  for (let r = 0; r < 6; r++) txt(ctx, String(r + 1), gx - 8, gy + r * s0 + s0 / 2 + 4, { color: c.muted, size: 10.5, align: "right", mono: true });
  txt(ctx, tr("행 = 첫째, 열 = 둘째, 칸의 숫자 = 합", "row = first die, column = second, number = sum"), p0.x + 4, gy + 6 * s0 + 18, { color: c.muted, size: 10.5 });
  txt(ctx, tr(`A ${nA}칸 · B ${nB}칸 · A ∩ B ${nAB}칸`, `A: ${nA} cells · B: ${nB} cells · A ∩ B: ${nAB} cells`), p0.x + 4, gy + 6 * s0 + 33, { color: c.ink, size: 10.5 });
  // 오른쪽: 넓이 그림 / right: the area picture
  const p1 = P[1], s = Math.min(p1.w - 70, p1.h - 100), x = p1.x + 40 + (p1.w - 56 - s) / 2, y = p1.y + 46;
  txt(ctx, tr("넓이: 폭 = P(B), P(Bᶜ) · 주황 높이 = 그 줄 안의 A", "area: widths P(B), P(Bᶜ) · orange height = A inside"), p1.x + 4, p1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const pB = nB / 36, hB = nAB / nB, hBc = (nA - nAB) / (36 - nB), pA = nA / 36, wB = mosaicAB(ctx, c, x, y, s, pB, hB, hBc, pA);
  txt(ctx, "B", x + wB / 2, y - 7, { color: c.ok, size: 12.5, align: "center", w: "700" });
  txt(ctx, "Bᶜ", x + wB + (s - wB) / 2, y - 7, { color: c.muted, size: 12.5, align: "center", w: "700" });
  const lab = (cx, hh, t, inside) => { let ly = y + s - hh * s - 6; let col = c.miss; if (ly < y + 14) { ly = y + s - hh * s + 15; col = c.ink; } txt(ctx, t, cx, ly, { color: col, size: 11.5, align: "center", mono: true, w: "700" }); };
  lab(x + wB / 2, hB, `${nAB}/${nB}`); lab(x + wB + (s - wB) / 2, hBc, `${nA - nAB}/${36 - nB}`);
  txt(ctx, `P(A) = ${nA}/36`, x - 4, y + s - pA * s + 4, { color: c.sig, size: 10.5, align: "right", mono: true });
  const indep = nAB * 36 === nA * nB;
  txt(ctx, tr(`폭: P(B) = ${nB}/36, P(Bᶜ) = ${36 - nB}/36`, `widths: P(B) = ${nB}/36, P(Bᶜ) = ${36 - nB}/36`), p1.x + 4, y + s + 20, { color: c.muted, size: 10.5 });
  txt(ctx, indep ? tr("두 높이가 점선 P(A)와 같음 → independent", "both heights equal the dashed P(A) → independent") : tr("두 높이가 다름 → dependent", "the two heights differ → dependent"),
    p1.x + 4, y + s + 38, { color: indep ? c.ok : c.fa, size: 12, w: "700" });
});
function upd1() {
  const { nA, nB, nAB } = counts1(), indep = nAB * 36 === nA * nB;
  readMix("r1", [{ tex: `P(A \\cap B) = ${nAB}/36 = ${fx(nAB / 36, 4)}` }, "   ", { tex: `P(A)\\,P(B) = (${nA}/36)(${nB}/36) = ${fx(nA * nB / 1296, 4)}` }, indep ? "  →  independent" : "  →  dependent", { br: true },
    { tex: `P(A \\mid B) = ${nAB}/${nB} = ${fx(nAB / nB, 4)}` }, ",   ", { tex: `P(A \\mid B^c) = ${nA - nAB}/${36 - nB} = ${fx((nA - nAB) / (36 - nB), 4)}` }, ",   ", { tex: `P(A) = ${fx(nA / 36, 4)}` }]);
  F1.repaint();
}
bindSeg("i1a", v => { S1.a = v; upd1(); });
bindSeg("i1b", v => { S1.b = v; upd1(); });
upd1();
// 유도 띠 (A = 첫째 짝수, B = 합 7) / derivation strip (A = first even, B = sum 7)
const strip1 = (w, h) => { const s = Math.min(w - 60, h - 52), x = Math.max(46, (w - s) / 2); return { s, x, y: 30 }; };
fig("d1a", HS, (ctx, w, h, c) => {
  const g = strip1(w, h), wB = mosaicAB(ctx, c, g.x, g.y, g.s, 1 / 6, 0.5, 0.5, 0.5);
  txt(ctx, "B", g.x + wB / 2, g.y - 6, { color: c.ok, size: 11.5, align: "center", w: "700" });
  txt(ctx, "Bᶜ", g.x + wB + (g.s - wB) / 2, g.y - 6, { color: c.muted, size: 11.5, align: "center", w: "700" });
  txt(ctx, "3/6", g.x + wB / 2, g.y + g.s / 2 - 6, { color: c.miss, size: 10.5, align: "center", mono: true, w: "700" });
  txt(ctx, "15/30", g.x + wB + (g.s - wB) / 2, g.y + g.s / 2 - 6, { color: c.miss, size: 10.5, align: "center", mono: true, w: "700" });
  txt(ctx, "1/2", g.x - 4, g.y + g.s / 2 + 4, { color: c.sig, size: 10.5, align: "right", mono: true });
});
fig("d1b", HS, (ctx, w, h, c) => {
  const g = strip1(w, h), wB = mosaicAB(ctx, c, g.x, g.y, g.s, 1 / 6, 0.5, 0.5, 0.5, { hiAB: true });
  line(ctx, [[g.x, g.y - 5], [g.x + wB, g.y - 5]], c.ok, 2.2);
  txt(ctx, "P(B) = 1/6", g.x, g.y - 9, { color: c.ok, size: 10.5, w: "700" });
  line(ctx, [[g.x - 5, g.y + g.s / 2], [g.x - 5, g.y + g.s]], c.miss, 2.2);
  txt(ctx, "1/2", g.x - 9, g.y + g.s * 0.75 + 4, { color: c.miss, size: 10.5, align: "right", mono: true, w: "700" });
  txt(ctx, "1/12", g.x + wB / 2, g.y + g.s + 14, { color: c.ok, size: 11, align: "center", mono: true, w: "700" });
});
fig("d1c", HS, (ctx, w, h, c) => {
  const g = strip1(w, h), wB = mosaicAB(ctx, c, g.x, g.y, g.s, 1 / 6, 0.5, 0.5, 0.5), cx = g.x + wB + (g.s - wB) / 2;
  txt(ctx, "A ∩ Bᶜ", cx, g.y + g.s * 0.75 - 2, { color: c.ink, size: 10.5, align: "center" });
  txt(ctx, "5/12", cx, g.y + g.s * 0.75 + 12, { color: c.ink, size: 10.5, align: "center", mono: true, w: "700" });
  txt(ctx, "Aᶜ ∩ Bᶜ", cx, g.y + g.s * 0.25 - 2, { color: c.muted, size: 10.5, align: "center" });
  txt(ctx, "5/12", cx, g.y + g.s * 0.25 + 12, { color: c.muted, size: 10.5, align: "center", mono: true, w: "700" });
  txt(ctx, tr("B 줄의 두 조각: 1/12, 1/12", "the two pieces in B: 1/12, 1/12"), g.x + g.s / 2, g.y + g.s + 15, { color: c.ok, size: 10.5, align: "center", w: "600" });
});

/* ---------- §2 pairwise vs mutual: 3 bit 정육면체 / pairwise vs mutual: the 3-bit cube ---------- */
const S2 = { mode: "par", ev: "12" };
const W2 = Array.from({ length: 8 }, (_, i) => [(i >> 2) & 1, (i >> 1) & 1, i & 1]);    // (x1, x2, x3)
const pr2 = b => (S2.mode === "ind" ? 1 / 8 : ((b[0] ^ b[1]) === b[2] ? 1 / 4 : 0));
const EV2 = { "12": [0, 1], "13": [0, 2], "23": [1, 2], "123": [0, 1, 2] };
const NM2 = { "12": "A₁ ∩ A₂", "13": "A₁ ∩ A₃", "23": "A₂ ∩ A₃", "123": "A₁ ∩ A₂ ∩ A₃" };
const fr8 = v => (Math.abs(v) < 1e-12 ? "0" : ({ 0.125: "1/8", 0.25: "1/4", 0.375: "3/8", 0.5: "1/2", 1: "1" })[v] || fx(v, 4));
const inEv2 = (b, k) => EV2[k].every(j => b[j] === 1);
const pEv2 = k => sum(W2.filter(b => inEv2(b, k)).map(pr2));
const F2 = fig("cv2", w => (w >= 680 ? H(w, 0.44, 330, 380) : H(w, 1.5, 640, 720)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 26, 320), p0 = P[0], p1 = P[1];
  txt(ctx, tr("3 bit word = 정육면체의 꼭짓점", "3-bit words = corners of a cube"), p0.x + 4, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const S = Math.min(p0.w * 0.46, (p0.h - 96) / 1.45), ox = p0.x + (p0.w - S * 1.5) / 2 + 6, oy = p0.y + p0.h - 50;
  const X = b => ox + b[0] * S + b[2] * S * 0.5, Y = b => oy - b[1] * S - b[2] * S * 0.42;
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (pop(i ^ j) === 1) line(ctx, [[X(W2[i]), Y(W2[i])], [X(W2[j]), Y(W2[j])]], c.line, 1.4);
  // 축 이름 / axis names
  txt(ctx, "X₁ →", (X([0, 0, 0]) + X([1, 0, 0])) / 2, oy + 32, { color: c.muted, size: 11.5, align: "center" });
  txt(ctx, "X₂ ↑", X([0, 0, 0]) - 26, (Y([0, 0, 0]) + Y([0, 1, 0])) / 2 + 4, { color: c.muted, size: 11.5, align: "right" });
  txt(ctx, "X₃ ↗", X([1, 0, 1]) + 26, Y([1, 0, 1]) + 22, { color: c.muted, size: 11.5 });
  const r = 20;
  W2.forEach(b => {
    const p = pr2(b), on = inEv2(b, S2.ev), x = X(b), y = Y(b);
    dot(ctx, x, y, r, p > 0 ? c.sigwash : c.bg, p > 0 ? c.sig : c.line);
    if (on && p > 0) { ctx.save(); ctx.globalAlpha = 0.45; dot(ctx, x, y, r, c.miss); ctx.restore(); }
    if (on) ring(ctx, x, y, r + 4, c.miss, 3);
    txt(ctx, b.join(""), x, y + 1, { color: p > 0 ? c.ink : c.muted, size: 11.5, align: "center", mono: true, w: "700" });
    txt(ctx, fr8(p), x, y + 13, { color: p > 0 ? c.sig : c.muted, size: 9.5, align: "center", mono: true });
  });
  // 오른쪽: 확인 표 / right: the check table
  txt(ctx, tr("곱이 되는지 확인 (P(A_i) = 1/2)", "does it factor? (P(A_i) = 1/2)"), p1.x + 4, p1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  const tw = p1.w - 12, cx = [p1.x + 8, p1.x + 8 + tw * 0.46, p1.x + 8 + tw * 0.66, p1.x + 8 + tw * 0.86], ty = p1.y + 52, rh = Math.min(44, (p1.h - 150) / 4);
  [["event", "left"], ["P", "center"], [tr("곱", "product"), "center"], ["", "center"]].forEach(([t, al], i) => txt(ctx, t, i ? cx[i] + tw * 0.08 : cx[i], ty, { color: c.muted, size: 11.5, align: al, w: "600" }));
  let pw = true;
  ["12", "13", "23", "123"].forEach((k, i) => {
    const y = ty + 14 + i * rh, pv = pEv2(k), pr = Math.pow(0.5, EV2[k].length), eq = Math.abs(pv - pr) < 1e-12;
    if (k !== "123" && !eq) pw = false;
    if (k === S2.ev) fillR(ctx, c.miss, p1.x + 4, y, tw, rh - 4, 0.14);
    txt(ctx, NM2[k], cx[0] + 2, y + rh / 2 + 2, { color: c.ink, size: 12.5 });
    txt(ctx, fr8(pv), cx[1] + tw * 0.08, y + rh / 2 + 2, { color: c.sig, size: 12.5, align: "center", mono: true, w: "700" });
    txt(ctx, fr8(pr), cx[2] + tw * 0.08, y + rh / 2 + 2, { color: c.ink, size: 12.5, align: "center", mono: true });
    txt(ctx, eq ? "=  ✓" : "≠  ✗", cx[3] + tw * 0.06, y + rh / 2 + 2, { color: eq ? c.ok : c.fa, size: 13, align: "center", w: "700" });
  });
  const mu = pw && Math.abs(pEv2("123") - 0.125) < 1e-12, vy = ty + 14 + 4 * rh + 18;
  txt(ctx, `pairwise: ${pw ? "✓" : "✗"}    mutual: ${mu ? "✓" : "✗"}`, p1.x + 8, vy, { color: mu ? c.ok : c.fa, size: 13, w: "700" });
  txt(ctx, S2.mode === "par" ? tr("X₃ = X₁ ⊕ X₂: 두 bit가 세 번째를 정함", "X₃ = X₁ ⊕ X₂: two bits fix the third") : tr("X₃는 X₁, X₂와 무관한 공정한 bit", "X₃ is a fair bit unrelated to X₁, X₂"), p1.x + 8, vy + 20, { color: c.muted, size: 11 });
});
function upd2() {
  const k = S2.ev, words = W2.filter(b => inEv2(b, k) && pr2(b) > 0).map(b => b.join("")), pv = pEv2(k), pr = Math.pow(0.5, EV2[k].length);
  $("r2").textContent = `${NM2[k]} = {${words.join(", ") || "∅"}}:  P = ${fr8(pv)},  ${tr("곱", "product")} (1/2)${EV2[k].length === 3 ? "³" : "²"} = ${fr8(pr)}  →  ${Math.abs(pv - pr) < 1e-12 ? tr("같음", "equal") : tr("다름", "different")}` +
    "\n" + (S2.mode === "par" ? tr("parity: 쌍은 모두 1/4로 곱이 되지만, 셋은 0 ≠ 1/8 → pairwise일 뿐 mutual이 아님", "parity: every pair gives 1/4 and factors, but the triple gives 0 ≠ 1/8 → pairwise, not mutual")
      : tr("independent bit: 쌍도 셋도 모두 곱 → mutually independent", "independent bit: pairs and the triple all factor → mutually independent"));
  F2.repaint();
}
bindSeg("i2x", v => { S2.mode = v; upd2(); });
bindSeg("i2e", v => { S2.ev = v; upd2(); });
upd2();

/* ---------- §3 conditional independence: 두 sensor / conditional independence: two sensors ---------- */
const S3 = { pf: 0.1, d: 0.9, f: 0.05 };
function sens3() {
  const { pf, d, f } = S3, p1 = pf * d + (1 - pf) * f, p12 = pf * d * d + (1 - pf) * f * f;
  return { p1, p12, prod: p1 * p1, g1: p1 > 0 ? p12 / p1 : NaN, g0: p1 < 1 ? (p1 - p12) / (1 - p1) : NaN };
}
// 상태를 알 때의 곱 그림: 가로 = S₁, 세로 = S₂, 초록 = 둘 다 / product square for a known state: across = S₁, up = S₂, green = both
function prodSq(ctx, c, x, y, s, a) {
  const ax = a * s, ay = a * s;
  fillR(ctx, c.sig, x, y + s - ay, s, ay, 0.12); fillR(ctx, c.sig, x, y, ax, s, 0.12);
  fillR(ctx, c.ok, x, y + s - ay, ax, ay, 0.65);
  strokeR(ctx, c.muted, x, y, s, s, 1.3);
  if (a > 0 && a < 1) { line(ctx, [[x + ax, y], [x + ax, y + s]], c.sig, 1.2, [4, 3]); line(ctx, [[x, y + s - ay], [x + s, y + s - ay]], c.sig, 1.2, [4, 3]); }
  txt(ctx, "S₁", x + Math.max(ax / 2, 8), y + s + 14, { color: c.sig, size: 11, align: "center", w: "700" });
  txt(ctx, "S₂", x - 5, y + s - Math.max(ay / 2, 8) + 4, { color: c.sig, size: 11, align: "right", w: "700" });
}
const F3 = fig("cv3", w => (w >= 760 ? H(w, 0.4, 310, 350) : H(w, 1.75, 740, 820)), (ctx, w, h, c) => {
  const P = panels(w, h, 3, 20, 236), { pf, d, f } = S3, q = sens3();
  const geo = p => { const s = Math.min(p.w - 60, p.h - 104); return { s, x: p.x + 34 + (p.w - 44 - s) / 2, y: p.y + 32 }; };
  [[P[0], d, tr("고장 (F)을 알 때", "known faulty (F)"), `${fx(d, 2)} × ${fx(d, 2)} = ${fx(d * d, 4)}`], [P[1], f, tr("정상 (N)을 알 때", "known normal (N)"), `${fx(f, 2)} × ${fx(f, 2)} = ${fx(f * f, 4)}`]].forEach(([p, a, title, val]) => {
    const g = geo(p);
    txt(ctx, title, p.x + 4, p.y + 16, { color: c.ink, size: 12.5, w: "600" });
    prodSq(ctx, c, g.x, g.y, g.s, a);
    txt(ctx, `P(S₁ ∩ S₂ | ${a === d ? "F" : "N"}) = ${val}`, p.x + 4, g.y + g.s + 34, { color: c.ok, size: 11.5, w: "700" });
    txt(ctx, tr("상태 안에서는 곱 (independent)", "inside the state: a product (independent)"), p.x + 4, g.y + g.s + 51, { color: c.muted, size: 10.5 });
  });
  // 섞은 그림: 폭 = P(S₁), P(S₁ᶜ), 초록 높이 = 그 줄 안의 S₂ / mixed: widths P(S₁), P(S₁ᶜ), green height = S₂ inside the column
  const p = P[2], g = geo(p), wS = q.p1 * g.s;
  txt(ctx, tr("상태를 모를 때 (섞음)", "state unknown (mixed)"), p.x + 4, p.y + 16, { color: c.ink, size: 12.5, w: "600" });
  fillR(ctx, c.sig, g.x, g.y, wS, g.s, 0.12);
  if (isFinite(q.g1)) fillR(ctx, c.ok, g.x, g.y + g.s - q.g1 * g.s, wS, q.g1 * g.s, 0.65);
  if (isFinite(q.g0)) fillR(ctx, c.ok, g.x + wS, g.y + g.s - q.g0 * g.s, g.s - wS, q.g0 * g.s, 0.35);
  line(ctx, [[g.x + wS, g.y], [g.x + wS, g.y + g.s]], c.sig, 1.6);
  strokeR(ctx, c.muted, g.x, g.y, g.s, g.s, 1.3);
  line(ctx, [[g.x, g.y + g.s - q.p1 * g.s], [g.x + g.s, g.y + g.s - q.p1 * g.s]], c.sig, 1.5, [6, 4]);
  txt(ctx, "S₁", g.x + wS / 2, g.y + g.s + 14, { color: c.sig, size: 11, align: "center", w: "700" });
  txt(ctx, "S₁ᶜ", g.x + wS + (g.s - wS) / 2, g.y + g.s + 14, { color: c.muted, size: 11, align: "center", w: "700" });
  txt(ctx, "P(S₂)", g.x - 4, g.y + g.s - q.p1 * g.s + 4, { color: c.sig, size: 10, align: "right" });
  const dep = Math.abs(q.p12 - q.prod) > 1e-12;
  txt(ctx, `P(S₂ | S₁) = ${fx(q.g1, 4)}`, p.x + 4, g.y + g.s + 34, { color: c.ok, size: 11.5, w: "700" });
  txt(ctx, `P(S₂ | S₁ᶜ) = ${fx(q.g0, 4)}`, p.x + 4, g.y + g.s + 51, { color: c.ok, size: 11.5 });
  txt(ctx, dep ? tr("높이가 다름 → dependent", "different heights → dependent") : tr("높이가 같음 → independent", "equal heights → independent"), p.x + 4, g.y + g.s + 68, { color: dep ? c.fa : c.ok, size: 11.5, w: "700" });
});
function upd3() {
  const q = sens3(), { d, f } = S3, dep = Math.abs(q.p12 - q.prod) > 1e-12;
  $("r3").textContent = tr(`상태를 알 때: 고장 ${fx(d, 2)} × ${fx(d, 2)} = ${fx(d * d, 4)}, 정상 ${fx(f, 2)} × ${fx(f, 2)} = ${fx(f * f, 4)} (곱, independent)`, `Known state: faulty ${fx(d, 2)} × ${fx(d, 2)} = ${fx(d * d, 4)}, normal ${fx(f, 2)} × ${fx(f, 2)} = ${fx(f * f, 4)} (products, independent)`) +
    "\n" + tr(`상태를 모를 때: P(S₁ ∩ S₂) = ${fx(q.p12, 6)}, P(S₁)P(S₂) = ${fx(q.prod, 6)} → ${dep ? "dependent" : "independent"};  P(S₂ | S₁) = ${fx(q.g1, 4)}, P(S₂) = ${fx(q.p1, 4)}`,
      `Unknown state: P(S₁ ∩ S₂) = ${fx(q.p12, 6)}, P(S₁)P(S₂) = ${fx(q.prod, 6)} → ${dep ? "dependent" : "independent"};  P(S₂ | S₁) = ${fx(q.g1, 4)}, P(S₂) = ${fx(q.p1, 4)}`);
  F3.repaint();
}
bindRange("i3p", "o3p", v => fx(v, 2), v => { S3.pf = v; upd3(); });
bindRange("i3d", "o3d", v => fx(v, 2), v => { S3.d = v; upd3(); });
bindRange("i3f", "o3f", v => fx(v, 2), v => { S3.f = v; upd3(); });
upd3();

/* ---------- §4 hop을 지나는 bit의 tree / the tree of a bit crossing hops ---------- */
const S4 = { n: 3, eps: 0.1, sel: -1, leaves: [], r: 8 };
const wrongP = (n, e) => (1 - Math.pow(1 - 2 * e, n)) / 2;
const geo4 = (w, h) => { const side = w >= 680; return { side, tw: side ? Math.round(w * 0.58) : w, th: side ? h : Math.round(h * 0.56) }; };
const F4 = fig("cv4", w => (w >= 680 ? H(w, 0.44, 340, 390) : H(w, 1.5, 660, 740)), (ctx, w, h, c) => {
  const { side, tw, th } = geo4(w, h), n = S4.n, e = S4.eps, L = 1 << n, x0 = 22, x1 = tw - 96, y0 = 34, y1 = th - 30, dx = (x1 - x0) / n;
  const ny = (j, i) => y0 + (i + 0.5) * (y1 - y0) / (1 << j);
  const onPath = (j, i) => S4.sel >= 0 && (S4.sel >> (n - j)) === i;
  txt(ctx, tr("tree: hop마다 그대로 (위) / 뒤집힘 (아래)", "tree: kept (up) / flipped (down) at every hop"), 4, 16, { color: c.ink, size: 12.5, w: "600" });
  for (let j = 0; j < n; j++) for (let i = 0; i < (1 << j); i++) for (const fl of [0, 1]) {
    const ci = 2 * i + fl, xa = x0 + j * dx, ya = ny(j, i), yb = ny(j + 1, ci);
    line(ctx, [[xa, ya], [xa + dx, yb]], fl ? c.fa : c.sig, onPath(j + 1, ci) ? 3.4 : 1.4);
  }
  txt(ctx, `1 − ε = ${fx(1 - e, 2)}`, x0 + dx * 0.42, (ny(0, 0) + ny(1, 0)) / 2 - 14, { color: c.sig, size: 10.5, align: "center", mono: true, halo: c.bg });
  txt(ctx, `ε = ${fx(e, 2)}`, x0 + dx * 0.42, (ny(0, 0) + ny(1, 1)) / 2 + 22, { color: c.fa, size: 10.5, align: "center", mono: true, halo: c.bg });
  const r = Math.max(4.5, Math.min(10, (y1 - y0) / L * 0.36)); S4.r = r;
  for (let j = 0; j <= n; j++) for (let i = 0; i < (1 << j); i++) {
    const x = x0 + j * dx, y = ny(j, i), bit = pop(i) % 2;
    dot(ctx, x, y, r, c.bg, bit ? c.fa : c.sig);
    if (j > 0 && onPath(j, i)) ring(ctx, x, y, r + 3, c.vio, 2.4);
    if (r >= 7) txt(ctx, String(bit), x, y + 4, { color: bit ? c.fa : c.sig, size: Math.min(11, r * 1.15), align: "center", mono: true, w: "700" });
  }
  txt(ctx, tr("보낸 bit 0", "sent 0"), x0, ny(0, 0) + r + 15, { color: c.muted, size: 10.5, align: "center" });
  S4.leaves = [];
  const fs = Math.min(11, (y1 - y0) / L * 0.72);
  for (let i = 0; i < L; i++) {
    const k = pop(i), p = Math.pow(e, k) * Math.pow(1 - e, n - k), x = x0 + n * dx, y = ny(n, i);
    S4.leaves.push([x, y]);
    txt(ctx, fx(p, 5), x + r + 6, y + fs * 0.35, { color: k % 2 ? c.fa : c.sig, size: fs, mono: true, w: i === S4.sel ? "700" : "400" });
  }
  txt(ctx, tr(`빨간 leaf의 합 = ${fx(wrongP(n, e), 6)}`, `sum of the red leaves = ${fx(wrongP(n, e), 6)}`), 4, th - 8, { color: c.fa, size: 12, w: "700" });
  // 오른쪽 (좁으면 아래): hop 수에 따른 P(틀림) / right (below when narrow): P(wrong) against the number of hops
  const bx = side ? tw + 14 : 0, by = side ? 0 : th + 6, bw = side ? w - tw - 14 : w, bh = side ? h : h - th - 6;
  const Pl = new Plot(ctx, c, { l: bx + 46, t: by + 32, w: bw - 58, h: bh - 78 }, [0.4, 8.6], [0, 0.55]);
  txt(ctx, tr("hop 수에 따른 P(틀림)", "P(wrong) against the number of hops"), bx + 4, by + 16, { color: c.ink, size: 12.5, w: "600" });
  Pl.axes({ xt: [1, 2, 3, 4, 5, 6, 7, 8], yt: [0, 0.1, 0.2, 0.3, 0.4, 0.5], xlabel: tr("hop 수 n", "hops n") });
  Pl.hline(0.5, { color: "muted", dash: [5, 4] });
  Pl.label(8.6, 0.5, "0.5", { color: "muted", dx: -4, dy: -5, align: "right", size: 10.5 });
  const ks = [1, 2, 3, 4, 5, 6, 7, 8];
  Pl.stems(ks, ks.map(k => wrongP(k, e)), { color: "fa", lw: 2, r: 3.5 });
  dot(ctx, Pl.X(n), Pl.Y(wrongP(n, e)), 6.5, c.fa);
  Pl.label(n, wrongP(n, e), fx(wrongP(n, e), 4), { color: "fa", dy: -13, align: "center", size: 11.5, w: "700" });
});
F4.cv.addEventListener("pointerdown", ev => {
  const rc = F4.cv.getBoundingClientRect(), x = ev.clientX - rc.left, y = ev.clientY - rc.top;
  let best = -1, bd = 1e9;
  S4.leaves.forEach(([lx, ly], i) => { const dd = Math.hypot(x - lx, y - ly); if (dd < bd) { bd = dd; best = i; } });
  if (best < 0 || bd > Math.max(14, S4.r + 6)) return;
  S4.sel = S4.sel === best ? -1 : best; upd4();
});
function upd4() {
  const { n, eps: e } = S4, pw = wrongP(n, e);
  const parts = [{ tex: `n = ${n},\\ \\varepsilon = ${fx(e, 2)}:\\quad P(\\text{wrong}) = \\frac{1 - (1 - 2\\varepsilon)^{${n}}}{2} = \\frac{1 - ${fx(1 - 2 * e, 2)}^{${n}}}{2} = ${fx(pw, 6)}` }];
  if (S4.sel >= 0 && S4.sel < (1 << n)) {
    const k = pop(S4.sel), path = [];
    for (let j = n - 1; j >= 0; j--) path.push((S4.sel >> j) & 1 ? tr("뒤집힘", "flipped") : tr("그대로", "kept"));
    parts.push({ br: true }, tr(`고른 leaf: ${path.join(", ")} → `, `chosen leaf: ${path.join(", ")} → `), { tex: `${[k ? (k === 1 ? "\\varepsilon" : `\\varepsilon^{${k}}`) : "", n - k ? (n - k === 1 ? "(1 - \\varepsilon)" : `(1 - \\varepsilon)^{${n - k}}`) : ""].join("")} = ${fx(Math.pow(e, k) * Math.pow(1 - e, n - k), 6)}` }, k % 2 ? tr(" (틀린 leaf)", " (ends wrong)") : tr(" (맞는 leaf)", " (ends right)"));
  } else parts.push({ br: true }, tr("leaf를 누르면 그 길과 확률이 나옵니다.", "Click a leaf to see its path and probability."));
  readMix("r4", parts); F4.repaint();
}
bindRange("i4n", "o4n", v => String(v), v => { S4.n = v; S4.sel = -1; upd4(); });
bindRange("i4e", "o4e", v => fx(v, 2), v => { S4.eps = v; upd4(); });
upd4();

/* ---------- §5 reliability: 직렬·병렬 network와 Monte Carlo (움직임) / series–parallel networks and Monte Carlo (animated) ---------- */
const C5 = i => ({ t: "c", i });
const NET5 = {
  s3: { t: "s", k: [C5(0), C5(1), C5(2)] },
  p3: { t: "p", k: [C5(0), C5(1), C5(2)] },
  ps: { t: "s", k: [{ t: "p", k: [C5(0), C5(1)] }, { t: "p", k: [C5(2), C5(3)] }] },
  sp: { t: "p", k: [{ t: "s", k: [C5(0), C5(1)] }, { t: "s", k: [C5(2), C5(3)] }] }
};
const NC5 = { s3: 3, p3: 3, ps: 4, sp: 4 };
const REL5 = { s3: p => p ** 3, p3: p => 1 - (1 - p) ** 3, ps: p => (1 - (1 - p) ** 2) ** 2, sp: p => 1 - (1 - p * p) ** 2 };
const TEX5 = { s3: "p^3", p3: "1 - (1 - p)^3", ps: "\\big(1 - (1 - p)^2\\big)^2", sp: "1 - (1 - p^2)^2" };
const NAME5 = { s3: ["직렬 3개", "3 in series"], p3: ["병렬 3개", "3 in parallel"], ps: ["병렬 둘을 직렬로", "parallel pairs in series"], sp: ["직렬 둘을 병렬로", "series pairs in parallel"] };
function works5(n, st) { return n.t === "c" ? st[n.i] : n.t === "s" ? n.k.every(k => works5(k, st)) : n.k.some(k => works5(k, st)); }
function size5(n) {
  if (n.t === "c") return { w: 1, h: 1 };
  const ks = n.k.map(size5);
  return n.t === "s" ? { w: sum(ks.map(k => k.w)) + 0.5 * (ks.length - 1), h: Math.max(...ks.map(k => k.h)) } : { w: Math.max(...ks.map(k => k.w)) + 1, h: sum(ks.map(k => k.h)) };
}
// (x, y) = 묶음의 왼쪽 위, U·V = 한 칸의 폭·높이, st = 부품 상태 (null = 아직 시행 없음), up = 바깥 묶음이 동작하는가
// (x, y) = top-left of the block, U·V = unit width and height, st = component states (null = no trial yet), up = whether the enclosing block works
function draw5(ctx, c, n, x, y, U, V, st, up = true) {
  const sz = size5(n), ym = y + sz.h * V / 2, live = st ? up && works5(n, st) : null, wc = live === null ? c.muted : live ? c.ok : c.line, lw = live ? 2.6 : 1.5;
  if (n.t === "c") {
    const bw = U * 0.6, bh = Math.min(V * 0.6, 32), bx = x + (U - bw) / 2, by = ym - bh / 2, ok = st ? st[n.i] : null;
    line(ctx, [[x, ym], [bx, ym]], wc, lw); line(ctx, [[bx + bw, ym], [x + U, ym]], wc, lw);
    fillR(ctx, ok === false ? c.fa : c.sig, bx, by, bw, bh, ok === false ? 0.14 : 0.16);
    strokeR(ctx, ok === false ? c.fa : c.sig, bx, by, bw, bh, 1.8);
    if (ok === false) { line(ctx, [[bx + 3, by + 3], [bx + bw - 3, by + bh - 3]], c.fa, 1.6); line(ctx, [[bx + bw - 3, by + 3], [bx + 3, by + bh - 3]], c.fa, 1.6); }
    txt(ctx, String(n.i + 1), bx + bw / 2, ym + 4.5, { color: c.ink, size: 12, align: "center", mono: true, w: "700", halo: ok === false ? c.bg : null });
    return { x0: x, x1: x + U, ym };
  }
  const on = st ? up && works5(n, st) : true;
  if (n.t === "s") {
    let cx = x, prev = null;
    n.k.forEach(k => { const s = size5(k), r = draw5(ctx, c, k, cx, y + (sz.h - s.h) * V / 2, U, V, st, on); if (prev !== null) line(ctx, [[prev, ym], [r.x0, ym]], wc, lw); prev = r.x1; cx += s.w * U + 0.5 * U; });
    return { x0: x, x1: x + sz.w * U, ym };
  }
  const xs = x + 0.25 * U, xe = x + sz.w * U - 0.25 * U, ys = []; let cy = y;
  n.k.forEach(k => {
    const s = size5(k), r = draw5(ctx, c, k, x + 0.5 * U + (sz.w - 1 - s.w) * U / 2, cy, U, V, st, up);
    const kl = st ? up && works5(k, st) : null, kc = kl === null ? c.muted : kl ? c.ok : c.line, klw = kl ? 2.6 : 1.5;
    line(ctx, [[xs, r.ym], [r.x0, r.ym]], kc, klw); line(ctx, [[r.x1, r.ym], [xe, r.ym]], kc, klw); ys.push(r.ym); cy += s.h * V;
  });
  line(ctx, [[xs, ys[0]], [xs, ys[ys.length - 1]]], wc, lw); line(ctx, [[xe, ys[0]], [xe, ys[ys.length - 1]]], wc, lw);
  line(ctx, [[x, ym], [xs, ym]], wc, lw); line(ctx, [[xe, ym], [x + sz.w * U, ym]], wc, lw);
  return { x0: x, x1: x + sz.w * U, ym };
}
// network 전체를 상자 안 가운데에 / a whole network centred in a box
function drawNet5(ctx, c, key, bx, by, bw, bh, st, o = {}) {
  const net = NET5[key], sz = size5(net), U = Math.min((bw - 40) / (sz.w + 0.8), o.umax || 96), V = Math.min(bh / sz.h, o.vmax || 64);
  const x = bx + (bw - sz.w * U) / 2, y = by + (bh - sz.h * V) / 2, r = draw5(ctx, c, net, x, y, U, V, st);
  const sys = st ? works5(net, st) : null, tc = sys === null ? c.muted : sys ? c.ok : c.fa;
  line(ctx, [[x - 0.4 * U, r.ym], [x, r.ym]], tc, sys ? 2.6 : 1.5); line(ctx, [[r.x1, r.ym], [r.x1 + 0.4 * U, r.ym]], tc, sys ? 2.6 : 1.5);
  dot(ctx, x - 0.4 * U, r.ym, 5, tc); dot(ctx, r.x1 + 0.4 * U, r.ym, 5, tc);
  if (o.labels !== false) { txt(ctx, tr("입력", "in"), x - 0.4 * U, r.ym - 10, { color: c.muted, size: 10.5, align: "center" }); txt(ctx, tr("출력", "out"), r.x1 + 0.4 * U, r.ym - 10, { color: c.muted, size: 10.5, align: "center" }); }
  return sys;
}
const S5 = { net: "ps", p: 0.9, R: rng(5), st: null, trials: 0, ok: 0, t: 0 };
function trial5(show) { const st = Array.from({ length: NC5[S5.net] }, () => S5.R.u() < S5.p); if (works5(NET5[S5.net], st)) S5.ok++; S5.trials++; if (show) S5.st = st; }
function reset5() { S5.R.reseed(5); S5.st = null; S5.trials = 0; S5.ok = 0; S5.t = 0; }
const F5 = fig("cv5", w => (w >= 700 ? H(w, 0.4, 310, 350) : H(w, 1.3, 560, 620)), (ctx, w, h, c) => {
  const side = w >= 700, nw = side ? Math.round(w * 0.54) : w, nh = side ? h : Math.round(h * 0.42);
  const sys = S5.st ? works5(NET5[S5.net], S5.st) : null;
  txt(ctx, tr(`network: ${NAME5[S5.net][0]}`, `network: ${NAME5[S5.net][1]}`), 4, 16, { color: c.ink, size: 12.5, w: "600" });
  drawNet5(ctx, c, S5.net, 0, 30, nw, nh - 62, S5.st);
  txt(ctx, sys === null ? tr("'▶ 재생'을 누르면 부품이 무작위로 고장 납니다", "press '▶ Play' to make components fail at random") : sys ? tr("이번 시행: system 동작 (초록 길)", "this trial: the system works (green path)") : tr("이번 시행: system 고장 (길이 끊김)", "this trial: the system fails (no path)"),
    4, nh - 14, { color: sys === null ? c.muted : sys ? c.ok : c.fa, size: 12, w: "700" });
  // reliability 곡선 / reliability curves
  const bx = side ? nw + 12 : 0, by = side ? 0 : nh + 4, bw = side ? w - nw - 12 : w, bh = side ? h : h - nh - 4;
  const Pl = new Plot(ctx, c, { l: bx + 46, t: by + 32, w: bw - 58, h: bh - 78 }, [0.5, 1], [0, 1]);
  txt(ctx, tr("reliability R와 부품의 p", "reliability R against the component p"), bx + 4, by + 16, { color: c.ink, size: 12.5, w: "600" });
  Pl.axes({ xt: [0.5, 0.6, 0.7, 0.8, 0.9, 1], yt: [0, 0.25, 0.5, 0.75, 1], xlabel: "p" });
  Object.keys(REL5).forEach(k => { if (k !== S5.net) Pl.curve(REL5[k], 0.5, 1, { color: "muted", lw: 1.2, dash: [3, 3] }); });
  Pl.curve(REL5[S5.net], 0.5, 1, { color: "sig", lw: 2.8 });
  Pl.vline(S5.p, { color: "muted", dash: [3, 3] });
  const R = REL5[S5.net](S5.p);
  dot(ctx, Pl.X(S5.p), Pl.Y(R), 5.5, c.sig);
  if (S5.trials) { const m = S5.ok / S5.trials; dot(ctx, Pl.X(S5.p), Pl.Y(m), 4.5, c.miss); Pl.label(S5.p, m, `MC ${fx(m, 3)}`, { color: "miss", dx: -10, dy: 24, align: "right", size: 11, w: "700" }); }
  Pl.label(S5.p, R, fx(R, 4), { color: "sig", dx: -8, dy: -8, align: "right", size: 11.5, w: "700" });
  txt(ctx, tr("파랑 = 고른 network", "blue = chosen network"), Pl.X(0.99), Pl.Y(0.14), { color: c.sig, size: 10.5, align: "right", halo: c.bg });
  txt(ctx, tr("회색 점선 = 다른 셋", "grey dashed = the other three"), Pl.X(0.99), Pl.Y(0.06), { color: c.muted, size: 10.5, align: "right", halo: c.bg });
});
function read5() {
  const R = REL5[S5.net](S5.p), parts = [{ tex: `R = ${TEX5[S5.net]} = ${fx(R, 4)}` }, `  (p = ${fx(S5.p, 2)})`];
  if (S5.trials) {
    parts.push({ br: true }, tr(`Monte Carlo: ${S5.trials.toLocaleString()}번 중 ${S5.ok.toLocaleString()}번 동작 → ${fx(S5.ok / S5.trials, 4)}`, `Monte Carlo: works in ${S5.ok.toLocaleString()} of ${S5.trials.toLocaleString()} trials → ${fx(S5.ok / S5.trials, 4)}`));
    if (S5.st) { const bad = S5.st.map((v, i) => (v ? 0 : i + 1)).filter(Boolean); parts.push(tr(`;  마지막 시행의 고장 부품: ${bad.length ? bad.join(", ") : "없음"}`, `;  failed in the last trial: ${bad.length ? bad.join(", ") : "none"}`)); }
  } else parts.push({ br: true }, tr("'▶ 재생'으로 Monte Carlo 시행을 시작합니다.", "Press '▶ Play' to start the Monte Carlo trials."));
  readMix("r5", parts);
}
bindSeg("i5n", v => { S5.net = v; reset5(); read5(); F5.repaint(); });
bindRange("i5p", "o5p", v => fx(v, 2), v => { S5.p = v; reset5(); read5(); F5.repaint(); });
anim({ play: "b5p", once: "b5o", reset: "b5r", target: "cv5",
  step: (dt, once) => {
    if (once) { for (let i = 0; i < 99; i++) trial5(false); trial5(true); }
    else { S5.t += dt; if (S5.t > 0.4) { S5.t = 0; for (let i = 0; i < 24; i++) trial5(false); trial5(true); } }
    read5(); return S5.trials < 500000;
  },
  onReset: () => { reset5(); read5(); }, draw: () => F5.repaint() });
read5();
// 유도 띠 / derivation strip
fig("d5a", HS, (ctx, w, h, c) => {
  drawNet5(ctx, c, "s3", 6, 44, w - 12, h - 84, null, { labels: false, umax: 64, vmax: 52 });
  txt(ctx, "p · p · p = p³", w / 2, h - 14, { color: c.sig, size: 12.5, align: "center", w: "700" });
});
fig("d5b", HS, (ctx, w, h, c) => {
  drawNet5(ctx, c, "p3", 6, 40, w - 12, h - 76, [false, false, false], { labels: false, umax: 64, vmax: 40 });
  txt(ctx, tr("모두 고장: (1 − p)³", "all fail: (1 − p)³"), w / 2, h - 12, { color: c.fa, size: 12.5, align: "center", w: "700" });
});
fig("d5c", HS, (ctx, w, h, c) => {
  drawNet5(ctx, c, "ps", 6, 40, w - 12, h - 76, null, { labels: false, umax: 52, vmax: 40 });
  txt(ctx, "(1 − (1 − p)²)²", w / 2, h - 12, { color: c.sig, size: 12.5, align: "center", w: "700" });
});

/* ---------- §6 repetition code와 다수결 (움직임) / repetition code and majority decoding (animated) ---------- */
const S6 = { n: 3, eps: 0.1, R: rng(6), rows: [], bits: 0, errs: 0, t: 0 };
const Pe6 = (n, e) => { let s = 0; for (let k = (n + 1) / 2; k <= n; k++) s += Num.choose(n, k) * Math.pow(e, k) * Math.pow(1 - e, n - k); return s; };
function send6(keep) {
  const b = S6.R.u() < 0.5 ? 1 : 0, flips = Array.from({ length: S6.n }, () => S6.R.u() < S6.eps), copies = flips.map(f => (f ? 1 - b : b));
  const dec = copies.filter(x => x).length > S6.n / 2 ? 1 : 0;
  S6.bits++; if (dec !== b) S6.errs++;
  if (keep) { S6.rows.unshift({ b, copies, flips, dec }); if (S6.rows.length > 7) S6.rows.pop(); }
}
function reset6() { S6.R.reseed(6); S6.rows = []; S6.bits = 0; S6.errs = 0; S6.t = 0; }
const LOGT6 = [[-6, "10⁻⁶"], [-5, "10⁻⁵"], [-4, "10⁻⁴"], [-3, "10⁻³"], [-2, "10⁻²"], [-1, "10⁻¹"], [0, "1"]];
const F6 = fig("cv6", w => (w >= 700 ? H(w, 0.42, 320, 360) : H(w, 1.42, 620, 680)), (ctx, w, h, c) => {
  const side = w >= 700, aw = side ? Math.round(w * 0.5) : w, ah = side ? h : Math.round(h * 0.48), n = S6.n;
  txt(ctx, tr("보낸 bit → copy n개 (channel 뒤) → 다수결", "sent bit → n copies (after the channel) → majority"), 4, 16, { color: c.ink, size: 12.5, w: "600" });
  const rh = Math.min(32, (ah - 86) / 7), cs = Math.min(rh - 6, 24), xs = 14, xc = xs + cs + 34, xd = xc + n * (cs + 4) + 30;
  txt(ctx, tr("보냄", "sent"), xs + cs / 2, 40, { color: c.muted, size: 10.5, align: "center" });
  txt(ctx, tr(`copy ${n}개`, `${n} copies`), xc + (n * (cs + 4) - 4) / 2, 40, { color: c.muted, size: 10.5, align: "center" });
  txt(ctx, tr("majority vote", "majority vote"), xd + cs / 2, 40, { color: c.muted, size: 10.5, align: "center" });
  if (!S6.rows.length) txt(ctx, tr("'▶ 재생'을 누르세요", "press '▶ Play'"), xs, 70, { color: c.muted, size: 12 });
  S6.rows.forEach((rw, i) => {
    const y = 50 + i * rh, ok = rw.dec === rw.b;
    if (i === 0) fillR(ctx, c.wash, 4, y - 2, xd + cs + 40, cs + 4, 0.9);
    const cell = (x, v, fill, stroke) => { fillR(ctx, fill, x, y, cs, cs, fill === c.bg ? 1 : 0.8); strokeR(ctx, stroke, x + 0.5, y + 0.5, cs - 1, cs - 1, 1.4); txt(ctx, String(v), x + cs / 2, y + cs / 2 + 4, { color: fill === c.bg ? c.ink : c.bg, size: Math.min(12, cs * 0.55), align: "center", mono: true, w: "700" }); };
    cell(xs, rw.b, c.bg, c.sig);
    arrow(ctx, xs + cs + 6, y + cs / 2, xc - 6, y + cs / 2, c.muted, 1.2, 6);
    rw.copies.forEach((v, j) => cell(xc + j * (cs + 4), v, rw.flips[j] ? c.fa : c.bg, rw.flips[j] ? c.fa : c.line));
    arrow(ctx, xc + n * (cs + 4), y + cs / 2, xd - 6, y + cs / 2, c.muted, 1.2, 6);
    cell(xd, rw.dec, c.bg, ok ? c.ok : c.fa);
    txt(ctx, ok ? "✓" : "✗", xd + cs + 8, y + cs / 2 + 5, { color: ok ? c.ok : c.fa, size: 14, w: "700" });
  });
  txt(ctx, S6.bits ? tr(`bit ${S6.bits.toLocaleString()}개, decoding 오류 ${S6.errs.toLocaleString()}개 → ${fx(S6.errs / S6.bits, 5)}`, `${S6.bits.toLocaleString()} bits, ${S6.errs.toLocaleString()} decoding errors → ${fx(S6.errs / S6.bits, 5)}`) : "", 4, ah - 12, { color: c.miss, size: 12, w: "700" });
  // P_e 곡선 (log 눈금) / P_e curves (log scale)
  const bx = side ? aw + 12 : 0, by = side ? 0 : ah + 4, bw = side ? w - aw - 12 : w, bh = side ? h : h - ah - 4;
  const Pl = new Plot(ctx, c, { l: bx + 52, t: by + 32, w: bw - 64, h: bh - 78 }, [0, 0.5], [-6, 0]);
  txt(ctx, tr("P_e와 ε (세로축 log)", "P_e against ε (log vertical axis)"), bx + 4, by + 16, { color: c.ink, size: 12.5, w: "600" });
  Pl.axes({ xt: [0, 0.1, 0.2, 0.3, 0.4, 0.5], yt: LOGT6, xlabel: "ε" });
  const DASH6 = { 1: [9, 4], 3: [4, 3], 5: [1.5, 3] };
  [1, 3, 5].forEach((k, i) => {
    const f = e => Math.log10(Pe6(k, e)), sel = k === n, colr = sel ? c.sig : c.muted;
    Pl.curve(f, 0.002, 0.5, { color: sel ? "sig" : "muted", lw: sel ? 2.8 : 1.5, dash: sel ? null : DASH6[k], n: 300 });
    const lx = Pl.X(0.34), ly = Pl.b.t + Pl.b.h - 50 + i * 16;
    line(ctx, [[lx, ly], [lx + 26, ly]], colr, sel ? 2.8 : 1.5, sel ? null : DASH6[k]);
    txt(ctx, `n = ${k}`, lx + 32, ly + 4, { color: sel ? c.sig : c.ink, size: 11, w: sel ? "700" : "400" });
  });
  Pl.vline(S6.eps, { color: "muted", dash: [3, 3] });
  const y0 = Math.log10(Pe6(n, S6.eps)); dot(ctx, Pl.X(S6.eps), Pl.Y(y0), 5.5, c.sig);
  if (S6.errs) { const m = Math.log10(S6.errs / S6.bits); if (m >= -6) dot(ctx, Pl.X(S6.eps), Pl.Y(m), 4.5, c.miss); }
});
function read6() {
  const { n, eps } = S6, pe = Pe6(n, eps);
  const parts = [{ tex: `P_e(${n}) = ${n === 1 ? "\\varepsilon" : n === 3 ? "3\\varepsilon^2 - 2\\varepsilon^3" : "10\\varepsilon^3(1-\\varepsilon)^2 + 5\\varepsilon^4(1-\\varepsilon) + \\varepsilon^5"} = ${pe < 1e-4 ? pe.toExponential(3).replace("e-", "\\times 10^{-") + "}" : fx(pe, 6)}` }, `  (ε = ${fx(eps, 2)}, rate 1/${n})`];
  parts.push({ br: true }, S6.bits ? tr(`simulation: bit ${S6.bits.toLocaleString()}개 중 decoding 오류 ${S6.errs.toLocaleString()}개 → ${fx(S6.errs / S6.bits, 5)}`, `simulation: ${S6.errs.toLocaleString()} decoding errors in ${S6.bits.toLocaleString()} bits → ${fx(S6.errs / S6.bits, 5)}`)
    : tr("'▶ 재생'으로 bit를 보냅니다.", "Press '▶ Play' to send bits."));
  readMix("r6", parts);
}
bindSeg("i6n", v => { S6.n = +v; reset6(); read6(); F6.repaint(); });
bindRange("i6e", "o6e", v => fx(v, 2), v => { S6.eps = v; reset6(); read6(); F6.repaint(); });
anim({ play: "b6p", once: "b6o", reset: "b6r", target: "cv6",
  step: (dt, once) => {
    if (once) { for (let i = 0; i < 999; i++) send6(false); send6(true); }
    else { S6.t += dt; if (S6.t > 0.35) { S6.t = 0; for (let i = 0; i < 60; i++) send6(false); send6(true); } }
    read6(); return S6.bits < 2000000;
  },
  onReset: () => { reset6(); read6(); }, draw: () => F6.repaint() });
read6();
// 유도 띠 / derivation strip
function pat6(ctx, c, x, y, cw, bits, o = {}) {
  bits.forEach((b, j) => { fillR(ctx, b ? c.fa : c.bg, x + j * cw, y, cw - 2, cw - 2, b ? 0.85 : 1); strokeR(ctx, c.line, x + j * cw + 0.5, y + 0.5, cw - 3, cw - 3); if (o.nums) txt(ctx, String(b), x + j * cw + cw / 2 - 1, y + cw / 2 + 3, { color: b ? c.bg : c.muted, size: Math.min(11, cw * 0.55), align: "center", mono: true }); });
  if (o.frame) strokeR(ctx, o.frame, x - 3, y - 3, bits.length * cw + 4, cw + 4, 1.8);
}
fig("d6a", HS, (ctx, w, h, c) => {
  const cw = Math.min(20, (w - 90) / 8), gx = Math.max(46, (w - (6 * cw + 30)) / 2), all = [];
  for (let i = 0; i < 8; i++) all.push([(i >> 2) & 1, (i >> 1) & 1, i & 1]);
  all.forEach((b, i) => { const col = i < 4 ? 0 : 1, row = i % 4, bad = sum(b) >= 2; pat6(ctx, c, gx + col * (3 * cw + 30), 40 + row * (cw + 12), cw, b, { nums: true, frame: bad ? c.fa : null }); });
  txt(ctx, tr("빨간 테두리 = majority vote가 틀림", "red frame = majority fails"), w / 2, h - 10, { color: c.fa, size: 11, align: "center", w: "600" });
});
fig("d6b", HS, (ctx, w, h, c) => {
  const cw = Math.min(34, (w - 100) / 3), x0 = (w - 3 * cw - 20) / 2, y0 = 52;
  [1, 1, 0].forEach((b, j) => { const x = x0 + j * (cw + 10); fillR(ctx, b ? c.fa : c.bg, x, y0, cw, cw, b ? 0.85 : 1); strokeR(ctx, c.line, x + 0.5, y0 + 0.5, cw - 1, cw - 1); txt(ctx, String(b), x + cw / 2, y0 + cw / 2 + 5, { color: b ? c.bg : c.ink, size: 14, align: "center", mono: true, w: "700" });
    txt(ctx, b ? "ε" : "1 − ε", x + cw / 2, y0 + cw + 18, { color: b ? c.fa : c.sig, size: 12, align: "center", w: "700" }); if (j < 2) txt(ctx, "×", x + cw + 5, y0 + cw + 18, { color: c.muted, size: 12, align: "center" }); });
  txt(ctx, "= ε²(1 − ε)", w / 2, y0 + cw + 46, { color: c.ink, size: 13, align: "center", w: "700" });
});
fig("d6c", HS, (ctx, w, h, c) => {
  const cw = Math.min(16, (w - 70) / 12), x0 = 46;
  txt(ctx, "k = 2", x0, 50, { color: c.ink, size: 11.5, w: "700" });
  [[1, 1, 0], [1, 0, 1], [0, 1, 1]].forEach((b, i) => pat6(ctx, c, x0 + 46 + i * (3 * cw + 10), 39, cw, b));
  txt(ctx, "3ε²(1 − ε) = 0.027", x0, 78, { color: c.fa, size: 11.5, mono: true });
  txt(ctx, "k = 3", x0, 110, { color: c.ink, size: 11.5, w: "700" });
  pat6(ctx, c, x0 + 46, 99, cw, [1, 1, 1]);
  txt(ctx, "ε³ = 0.001", x0, 138, { color: c.fa, size: 11.5, mono: true });
  txt(ctx, tr("합 (ε = 0.1): 0.028", "total (ε = 0.1): 0.028"), x0, Math.min(h - 12, 172), { color: c.ink, size: 12.5, w: "700" });
});

/* ---------- §7 '적어도 한 번'과 재전송 (움직임) / 'at least once' and retransmission (animated) ---------- */
const S7 = { p: 0.7, r: 0.999, R: rng(7), hist: new Array(42).fill(0), runs: 0, last: [], t: 0 };
const need7 = () => Math.max(1, Math.ceil(Math.log(1 - S7.r) / Math.log(1 - S7.p) - 1e-9));
function packet7() { const seq = []; for (;;) { const ok = S7.R.u() < S7.p; seq.push(ok); if (ok || seq.length >= 40) break; } S7.hist[seq.length]++; S7.runs++; S7.last = seq; }
function reset7() { S7.R.reseed(7); S7.hist.fill(0); S7.runs = 0; S7.last = []; S7.t = 0; }
const F7 = fig("cv7", w => (w >= 700 ? H(w, 0.42, 320, 360) : H(w, 1.4, 620, 680)), (ctx, w, h, c) => {
  const P = panels(w, h, 2, 26, 330), p0 = P[0], p1 = P[1], q = 1 - S7.p, nn = need7();
  // 왼쪽: n번 모두 실패할 확률 (log) / left: probability that all n attempts fail (log)
  const A = new Plot(ctx, c, { l: p0.x + 52, t: p0.y + 32, w: p0.w - 64, h: p0.h - 78 }, [0.5, 12.5], [-6, 0]);
  txt(ctx, tr("n번 모두 실패할 확률 (1 − p)ⁿ", "all n attempts fail: (1 − p)ⁿ"), p0.x + 4, p0.y + 16, { color: c.ink, size: 12.5, w: "600" });
  A.axes({ xt: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], yt: LOGT6, xlabel: tr("시도 수 n", "attempts n") });
  const lt = Math.log10(1 - S7.r);
  A.hline(lt, { color: "fa", dash: [6, 4] });
  A.label(12.5, lt, `1 − r = ${fx(1 - S7.r, 4)}`, { color: "fa", dx: -4, dy: -6, align: "right", size: 10.5, w: "700" });
  const pts = []; for (let n = 1; n <= 12; n++) pts.push([n, n * Math.log10(q)]);
  A.clip(() => line(ctx, pts.map(([n, v]) => [A.X(n), A.Y(v)]), c.sig, 1.6));
  pts.forEach(([n, v]) => { if (v >= -6) dot(ctx, A.X(n), A.Y(v), n === nn ? 6.5 : 3.5, n === nn ? c.ok : c.sig); });
  if (nn <= 12 && nn * Math.log10(q) >= -6) A.label(nn, nn * Math.log10(q), `n = ${nn}`, { color: "ok", dx: 9, dy: 4, size: 12, w: "700" });
  // 오른쪽: 첫 성공까지의 시도 수 / right: attempts until the first success
  const K = 10, pm = Array.from({ length: K }, (_, i) => Math.pow(q, i) * S7.p), ymax = Math.max(...pm) * 1.18;
  const B = new Plot(ctx, c, { l: p1.x + 48, t: p1.y + 50, w: p1.w - 60, h: p1.h - 96 }, [0.4, K + 0.6], [0, ymax]);
  txt(ctx, tr("첫 성공까지의 시도 수", "attempts until the first success"), p1.x + 4, p1.y + 16, { color: c.ink, size: 12.5, w: "600" });
  B.axes({ xt: Array.from({ length: K }, (_, i) => i + 1), yt: niceTicks(0, ymax, 4), xlabel: tr("시도 수 k", "attempt k") });
  if (S7.runs) B.bars(Array.from({ length: K }, (_, i) => i + 1), Array.from({ length: K }, (_, i) => S7.hist[i + 1] / S7.runs), { color: "miss", w: 0.62, alpha: 0.7 });
  pm.forEach((v, i) => dot(ctx, B.X(i + 1), B.Y(v), 4.5, c.sig));
  B.legend([["sig", tr("계산 (1 − p)ᵏ⁻¹p", "theory (1 − p)ᵏ⁻¹p")], ["miss", tr(`simulation ${S7.runs.toLocaleString()}개`, `simulation, ${S7.runs.toLocaleString()} packets`)]], { w: 175 });
  // 마지막 packet의 시도 / the attempts of the last packet
  if (S7.last.length) {
    const sq = 11, lx = p1.x + 8, ly = p1.y + 26;
    txt(ctx, tr("마지막 packet:", "last packet:"), lx, ly + 9, { color: c.muted, size: 10.5 });
    const tx = lx + txtW(ctx, tr("마지막 packet:", "last packet:"), { size: 10.5 }) + 8;
    S7.last.slice(0, 16).forEach((ok, i) => fillR(ctx, ok ? c.ok : c.fa, tx + i * (sq + 3), ly, sq, sq, 0.85));
  }
});
function read7() {
  const q = 1 - S7.p, x = Math.log(1 - S7.r) / Math.log(q), nn = need7();
  const parts = [{ tex: `1 - (1 - p)^n \\ge ${fx(S7.r, 4)} \\iff n \\ge \\frac{\\ln(${fx(1 - S7.r, 4)})}{\\ln(${fx(q, 2)})} = ${fx(x, 4)}` }, tr(` → ${nn}번 (`, ` → ${nn} attempts (`), { tex: `1 - ${fx(q, 2)}^{${nn}} = ${fx(1 - Math.pow(q, nn), 6)}` }, ")"];
  parts.push({ br: true }, S7.runs ? tr(`simulation: packet ${S7.runs.toLocaleString()}개 중 첫 시도에 성공 ${fx(S7.hist[1] / S7.runs, 4)} (계산 ${fx(S7.p, 2)}), ${nn}번 안에 성공 ${fx(sum(S7.hist.slice(1, nn + 1)) / S7.runs, 4)}`,
    `simulation: of ${S7.runs.toLocaleString()} packets, ${fx(S7.hist[1] / S7.runs, 4)} succeeded at once (theory ${fx(S7.p, 2)}), ${fx(sum(S7.hist.slice(1, nn + 1)) / S7.runs, 4)} within ${nn} attempts`)
    : tr("'▶ 재생'으로 packet을 보냅니다.", "Press '▶ Play' to send packets."));
  readMix("r7", parts);
}
bindRange("i7p", "o7p", v => fx(v, 2), v => { S7.p = v; reset7(); read7(); F7.repaint(); });
bindSeg("i7t", v => { S7.r = +v; read7(); F7.repaint(); });
anim({ play: "b7p", once: "b7o", reset: "b7r", target: "cv7",
  step: (dt, once) => {
    if (once) for (let i = 0; i < 100; i++) packet7();
    else { S7.t += dt; if (S7.t > 0.12) { S7.t = 0; for (let i = 0; i < 6; i++) packet7(); } }
    read7(); return S7.runs < 300000;
  },
  onReset: () => { reset7(); read7(); }, draw: () => F7.repaint() });
read7();

/* ---------- §8 multi-hop 경로: hop-by-hop vs end-to-end / multi-hop route: hop-by-hop vs end-to-end ---------- */
const S8 = { h: 5, m: 3, q: 0.8, mode: "hop" };
const Rhop = (q, h, m) => Math.pow(1 - Math.pow(1 - q, m), h);
const Re2e = (q, h, m) => 1 - Math.pow(1 - Math.pow(q, h), m);
const F8 = fig("cv8", w => H(w, 0.5, 410, 460), (ctx, w, h, c) => {
  const { h: nh, m, q, mode } = S8, dh = 128, x0 = 34, x1 = w - 34, yR = 92, dx = (x1 - x0) / nh;
  txt(ctx, mode === "hop" ? tr(`hop-by-hop: hop마다 최대 ${m}번`, `hop-by-hop: up to ${m} attempts on each hop`) : tr(`end-to-end: 경로 전체를 최대 ${m}번`, `end-to-end: up to ${m} attempts over the whole route`), 4, 16, { color: mode === "hop" ? c.sig : c.vio, size: 12.5, w: "700" });
  // 고리 / loops
  ctx.save(); ctx.lineWidth = 1.8;
  if (mode === "hop") {
    ctx.strokeStyle = c.sig;
    for (let i = 0; i < nh; i++) {
      const xa = x0 + i * dx + 8, xb = x0 + (i + 1) * dx - 8, hh = Math.min(30, dx * 0.45);
      ctx.beginPath(); ctx.moveTo(xb, yR - 10); ctx.bezierCurveTo(xb, yR - 10 - hh, xa, yR - 10 - hh, xa, yR - 10); ctx.stroke();
      arrow(ctx, xa + 0.5, yR - 13, xa, yR - 9, c.sig, 1.8, 7);
      if (dx > 44) txt(ctx, `≤ ${m}`, (xa + xb) / 2, yR - 14 - hh * 0.75, { color: c.sig, size: 10.5, align: "center", mono: true, w: "700" });
    }
  } else {
    ctx.strokeStyle = c.vio;
    const xa = x0 + 6, xb = x1 - 6;
    ctx.beginPath(); ctx.moveTo(xb, yR - 10); ctx.bezierCurveTo(xb, yR - 62, xa, yR - 62, xa, yR - 10); ctx.stroke();
    arrow(ctx, xa + 0.5, yR - 13, xa, yR - 9, c.vio, 1.8, 7);
    txt(ctx, tr(`경로 전체를 다시: ≤ ${m}번`, `resend the whole route: ≤ ${m}`), w / 2, yR - 52, { color: c.vio, size: 11, align: "center", w: "700" });
  }
  ctx.restore();
  for (let i = 0; i < nh; i++) { line(ctx, [[x0 + i * dx, yR], [x0 + (i + 1) * dx, yR]], c.ink, 1.6); if (dx > 34) txt(ctx, "q", x0 + (i + 0.5) * dx, yR + 16, { color: c.muted, size: 10.5, align: "center", it: true }); }
  for (let i = 0; i <= nh; i++) { dot(ctx, x0 + i * dx, yR, 7, i === 0 || i === nh ? c.ink : c.bg, c.ink); }
  txt(ctx, tr("출발", "source"), x0, yR + 30, { color: c.muted, size: 10.5, align: "center" }); txt(ctx, tr("도착", "dest."), x1, yR + 30, { color: c.muted, size: 10.5, align: "center" });
  // reliability 곡선 / reliability curves
  const Pl = new Plot(ctx, c, { l: 52, t: dh + 24, w: w - 70, h: h - dh - 24 - 44 }, [0.5, 1], [0, 1]);
  Pl.axes({ xt: [0.5, 0.6, 0.7, 0.8, 0.9, 1], yt: [0, 0.25, 0.5, 0.75, 1], xlabel: tr("hop 하나의 도착 확률 q", "per-hop delivery probability q") });
  Pl.curve(x => Math.pow(x, nh), 0.5, 1, { color: "muted", lw: 1.6, dash: [2, 4] });
  Pl.curve(x => Re2e(x, nh, m), 0.5, 1, { color: "vio", lw: mode === "e2e" ? 3 : 2, dash: [7, 4] });
  Pl.curve(x => Rhop(x, nh, m), 0.5, 1, { color: "sig", lw: mode === "hop" ? 3 : 2 });
  Pl.vline(q, { color: "muted", dash: [3, 3] });
  const rh = Rhop(q, nh, m), re = Re2e(q, nh, m);
  dot(ctx, Pl.X(q), Pl.Y(rh), 5.5, c.sig); dot(ctx, Pl.X(q), Pl.Y(re), 5.5, c.vio);
  Pl.label(q, rh, fx(rh, 4), { color: "sig", dx: -8, dy: -8, align: "right", size: 11.5, w: "700", halo: c.bg });
  Pl.label(q, re, fx(re, 4), { color: "vio", dx: -8, dy: rh - re < 0.08 ? 16 : -8, align: "right", size: 11.5, w: "700" });
  const lx = Pl.X(0.505), ly = Pl.b.t + 6;
  [[c.sig, "hop-by-hop"], [c.vio, "end-to-end"], [c.muted, tr("재전송 없음 qʰ", "no retries qʰ")]].forEach(([colr, s], i) => { fillR(ctx, colr, lx, ly + i * 17, 12, 10, 0.85); txt(ctx, s, lx + 17, ly + i * 17 + 9, { color: c.ink, size: 11.5 }); });
});
function upd8() {
  const { h, m, q } = S8, rh = Rhop(q, h, m), re = Re2e(q, h, m);
  readMix("r8", [{ tex: `R_{\\text{hop}} = (1 - ${fx(1 - q, 2)}^{${m}})^{${h}} = ${fx(rh, 4)}` }, ",   ", { tex: `R_{\\text{e2e}} = 1 - (1 - ${fx(q, 2)}^{${h}})^{${m}} = ${fx(re, 4)}` }, { br: true },
    m === 1 || h === 1 ? tr("재전송이 없거나 hop이 하나면 두 방식이 같습니다.", "With no retries or a single hop the two schemes are the same.") : tr(`hop-by-hop이 ${fx(rh - re, 4)}만큼 높습니다.`, `Hop-by-hop is higher by ${fx(rh - re, 4)}.`)]);
  F8.repaint();
}
bindRange("i8h", "o8h", v => String(v), v => { S8.h = v; upd8(); });
bindRange("i8m", "o8m", v => String(v), v => { S8.m = v; upd8(); });
bindRange("i8q", "o8q", v => fx(v, 2), v => { S8.q = v; upd8(); });
bindSeg("i8s", v => { S8.mode = v; upd8(); });
upd8();
