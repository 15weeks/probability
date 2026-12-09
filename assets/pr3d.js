/* ENEE324 3D 그림 엔진 (외부 library 없음; MATH241-Web c3d.js와 같은 code). pr.js 다음에 읽는다.
   ENEE324 3D figure engine (no external library; same code as MATH241-Web c3d.js). Load after pr.js.

   쓰는 법 / usage
     const f = fig3("cv1", w => Math.min(460, w * 0.7), (S, c, f) => {
       S.axes({ x: [-3, 3], y: [-3, 3], z: [-2, 3] });
       S.surface((x, y) => x * x - y * y, [-2, 2], [-2, 2], { color: c.sig });
       S.arrow([0, 0, 0], [1, 2, 2], { color: c.fa, lw: 2.5 });
       S.label([1, 2, 2], "v", { color: c.fa, bold: true });
     }, { az: 32, el: 24, range: 3.2 });
   - 좌표는 세계 좌표 [x, y, z], z가 위. 마우스로 끌면 돈다 (두 번 누르면 처음 각도), 화살표 key도 된다.
     World coordinates [x, y, z], z up. Drag to rotate (double-click resets), arrow keys work too.
   - 그림은 매번 build로 다시 만든다 (Scene에 넣고 깊이 순서로 그림: 먼 것부터).
     The scene is rebuilt by build on every paint (items are depth-sorted, far first).
   - opts: az, el (도 / degrees), range (화면 반폭에 들어갈 세계 길이 / world half-size that fits), center, persp (0 = projection / orthographic, 6 = 약한 원근 / mild perspective),
           zoom, pick(sx, sy, f) → hit | null, drag(hit, sx, sy, f), hint (false면 "끌어서 돌리기" 안 보임 / false hides the drag hint), touch ("pan-y" 기본 / default)
   - Scene 함수 / Scene methods: seg, curve, poly, arrow, point, label, text2d, axes, floorGrid, surface, psurf, plane, box, quiver, contour, legend, proj
   - f.pickPlane(sx, sy, n, h): 화면 점 → 평면 n·p = h 위의 세계 점 / screen point → world point on the plane n·p = h
   - link3([f1, f2, …]): 한 그림을 돌리면 같이 돈다 (유도 그림의 단계들) / rotate together (the steps of a derivation strip) */
"use strict";

const V3 = {  // V3: wiki의 viz.js가 window.V를 쓰므로 이름을 피한다 / named V3 because the wiki's viz.js uses window.V
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  neg: a => [-a[0], -a[1], -a[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  unit: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};
const DEG = Math.PI / 180;

/* 색 섞기 (CSS 변수 값은 #rrggbb) / colour mixing (CSS variable values are #rrggbb) */
function rgbOf(s) {
  s = String(s).trim();
  let m = s.match(/^#([0-9a-f]{3})$/i);
  if (m) return [...m[1]].map(h => parseInt(h + h, 16));
  m = s.match(/^#([0-9a-f]{6})$/i);
  if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/rgba?\(([^)]+)\)/i);
  if (m) return m[1].split(",").slice(0, 3).map(x => parseFloat(x));
  return [128, 128, 128];
}
function mixc(a, b, t) {
  const p = rgbOf(a), q = rgbOf(b);
  return `rgb(${[0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * t)).join(",")})`;
}
function alphac(a, al) { const p = rgbOf(a); return `rgba(${p[0]},${p[1]},${p[2]},${al})`; }
/* 높이에 따른 한 색 계열 (옅음 → 진함) / one-hue sequential ramp (light → dark) */
function rampc(c, base, t) { t = Math.max(0, Math.min(1, t)); return c.dark ? mixc(mixc(base, c.bg, 0.65), base, t) : mixc(mixc(base, "#ffffff", 0.78), base, t); }

class View3 {
  constructor(o = {}) {
    this.az0 = o.az ?? 32; this.el0 = o.el ?? 24; this.az = this.az0; this.el = this.el0;
    this.range = o.range || 3; this.center = o.center || [0, 0, 0]; this.persp = o.persp || 0; this.zoom = o.zoom || 1;
    this.offx = o.offx || 0; this.offy = o.offy || 0;
  }
  setup(w, h) {
    const a = this.az * DEG, e = this.el * DEG;
    this.d = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];  // 보는 사람 쪽 / toward the viewer
    this.r = [-Math.sin(a), Math.cos(a), 0];                                        // 화면 오른쪽 / screen right
    this.u = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)]; // 화면 위 / screen up
    this.s = Math.min(w, h) / (2 * this.range) * this.zoom;
    this.cx = w / 2 + this.offx; this.cy = h / 2 + this.offy; this.w = w; this.h = h;
    this.D = this.persp ? this.range * this.persp : 0;
    // 빛은 카메라에 붙어 있다 (왼쪽 위 앞) / the light is fixed to the camera (upper left, front)
    this.L = V3.unit(V3.add(V3.add(V3.mul(this.r, -0.35), V3.mul(this.u, 0.55)), V3.mul(this.d, 0.75)));
  }
  proj(p) {
    const c = this.center, q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    const x = V3.dot(q, this.r), y = V3.dot(q, this.u), z = V3.dot(q, this.d);
    const k = this.D ? this.D / Math.max(this.D - z, 1e-3) : 1;
    return [this.cx + this.s * k * x, this.cy - this.s * k * y, z];
  }
  ray(sx, sy) {
    const a = (sx - this.cx) / this.s, b = (this.cy - sy) / this.s;
    const Q = V3.add(this.center, V3.add(V3.mul(this.r, a), V3.mul(this.u, b)));
    if (this.D) { const E = V3.add(this.center, V3.mul(this.d, this.D)); return { o: E, dir: V3.sub(Q, E) }; }
    return { o: V3.add(Q, V3.mul(this.d, this.range * 20)), dir: V3.neg(this.d) };
  }
  pickPlane(sx, sy, n, h) {
    const { o, dir } = this.ray(sx, sy), den = V3.dot(n, dir);
    if (Math.abs(den) < 1e-9) return null;
    return V3.add(o, V3.mul(dir, (h - V3.dot(n, o)) / den));
  }
}

class Scene {
  constructor(view, c, ctx) { this.v = view; this.c = c; this.ctx = ctx; this.items = []; this.top = []; this.post = []; }
  proj(p) { return this.v.proj(p); }
  /* 선분 하나 / one segment. o: color, lw, dash, alpha, bias (보는 쪽으로 당기는 깊이 / depth pulled toward the viewer) */
  seg(a, b, o = {}) {
    const P = this.v.proj(a), Q = this.v.proj(b), c = this.c;
    this.items.push({ z: (P[2] + Q[2]) / 2 + (o.bias || 0), f: ctx => {
      ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.strokeStyle = o.color || c.ink; ctx.lineWidth = o.lw || 1.5; ctx.lineCap = o.cap || "round";
      if (o.dash) ctx.setLineDash(o.dash);
      ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(Q[0], Q[1]); ctx.stroke(); ctx.restore();
    } });
  }
  /* 꺾은선 (깊이 정렬을 위해 조각으로) / polyline (split into pieces for depth sorting) */
  curve(pts, o = {}) {
    if (o.dash) {  // 점선은 한 번에 그려야 무늬가 이어진다 / dashed lines are drawn in one go so the pattern continues
      const P = pts.map(p => this.v.proj(p)), c = this.c, z = P.reduce((s, p) => s + p[2], 0) / P.length + (o.bias || 0);
      this.items.push({ z, f: ctx => { ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.strokeStyle = o.color || c.ink; ctx.lineWidth = o.lw || 1.5; ctx.setLineDash(o.dash); ctx.lineJoin = "round";
        ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore(); } });
      return;
    }
    for (let i = 1; i < pts.length; i++) this.seg(pts[i - 1], pts[i], o);
  }
  /* 다각형 / polygon. o: fill, alpha, stroke, lw, shade (빛에 따라 밝기 / light-dependent shading), seam (같은 색 테두리로 틈 메우기 / hide seams) */
  poly(pts, o = {}) {
    const P = pts.map(p => this.v.proj(p)), c = this.c;
    let fill = o.fill;
    if (fill && o.shade !== false && pts.length >= 3) {
      const n = pts.length >= 4 ? V3.cross(V3.sub(pts[2], pts[0]), V3.sub(pts[3], pts[1])) : V3.cross(V3.sub(pts[1], pts[0]), V3.sub(pts[2], pts[0]));
      const k = Math.abs(V3.dot(V3.unit(n), this.v.L));
      fill = c.dark ? mixc(mixc(fill, c.bg, 0.5 * (1 - k)), "#ffffff", 0.1 * k) : mixc(fill, "#ffffff", 0.1 + 0.5 * k);
    }
    const z = P.reduce((s, p) => s + p[2], 0) / P.length + (o.bias || 0);
    this.items.push({ z, f: ctx => {
      ctx.save(); ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      if (fill) { ctx.globalAlpha = o.alpha ?? 1; ctx.fillStyle = fill; ctx.fill(); if (o.seam !== false && !o.stroke) { ctx.strokeStyle = fill; ctx.lineWidth = 0.7; ctx.stroke(); } }
      if (o.stroke) { ctx.globalAlpha = o.salpha ?? 1; ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 1; if (o.dash) ctx.setLineDash(o.dash); ctx.stroke(); }
      ctx.restore();
    } });
  }
  /* 화살표 (vector) / arrow. o: color, lw, head (px), alpha, bias */
  arrow(a, b, o = {}) {
    const c = this.c, color = o.color || c.ink, lw = o.lw || 2.2, head = o.head || 11;
    const len = V3.len(V3.sub(b, a)); if (len < 1e-9) return;
    const P = this.v.proj(a), Q = this.v.proj(b), dx = Q[0] - P[0], dy = Q[1] - P[1], L2 = Math.hypot(dx, dy);
    const hl = Math.min(head, L2 * 0.45), ux = L2 > 1e-6 ? dx / L2 : 0, uy = L2 > 1e-6 ? dy / L2 : 0;
    const n = Math.max(1, Math.min(8, Math.round(len / (this.v.range * 0.25))));
    const tipBack = L2 > 1e-6 ? hl * 0.7 / L2 : 0;  // 축이 머리 밑으로 나오지 않게 / keep the shaft out of the head
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = Math.min((i + 1) / n, 1 - tipBack);
      if (t1 <= t0) continue;
      this.seg(V3.lerp(a, b, t0), V3.lerp(a, b, t1), { color, lw, alpha: o.alpha, bias: o.bias, cap: "butt", dash: o.dash });
    }
    this.items.push({ z: Q[2] + (o.bias || 0) + 1e-6, f: ctx => {
      ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.fillStyle = color;
      if (L2 < 3) { ctx.beginPath(); ctx.arc(Q[0], Q[1], lw * 1.8, 0, 2 * Math.PI); ctx.fill(); ctx.restore(); return; }
      const w = hl * 0.42;
      ctx.beginPath(); ctx.moveTo(Q[0], Q[1]); ctx.lineTo(Q[0] - ux * hl - uy * w, Q[1] - uy * hl + ux * w); ctx.lineTo(Q[0] - ux * hl + uy * w, Q[1] - uy * hl - ux * w); ctx.closePath(); ctx.fill();
      ctx.restore();
    } });
  }
  point(p, o = {}) {
    const P = this.v.proj(p), c = this.c;
    this.items.push({ z: P[2] + (o.bias ?? 0.02), f: ctx => {
      ctx.save(); ctx.beginPath(); ctx.arc(P[0], P[1], o.r || 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = o.fill || c.ink; ctx.fill(); ctx.lineWidth = o.ring ? 2 : 1.5; ctx.strokeStyle = o.stroke || c.bg; ctx.stroke(); ctx.restore();
    } });
  }
  /* 글자는 늘 맨 위 (테두리 halo) / labels always on top (with a halo). o: color, size, dx, dy, align, it, bold, halo:false */
  label(p, s, o = {}) {
    const P = this.v.proj(p), c = this.c;
    this.top.push(ctx => txt(ctx, s, P[0] + (o.dx || 6), P[1] + (o.dy ?? -6), { color: o.color || c.ink, size: o.size || 13, align: o.align || "left", it: o.it, bold: o.bold, w: o.w || "600", halo: o.halo === false ? null : c.bg }));
  }
  text2d(x, y, s, o = {}) { const c = this.c; this.top.push(ctx => txt(ctx, s, x, y, { color: o.color || c.muted, size: o.size || 11.5, align: o.align || "left", it: o.it, bold: o.bold, w: o.w, halo: o.halo ? c.bg : null })); }
  draw2d(fn) { this.post.push(fn); }
  /* 범례 (왼쪽 위) / legend (top left). items: [{color, label, dash}] */
  legend(items, o = {}) {
    const c = this.c, x = o.x ?? 10, y0 = o.y ?? 16;
    this.top.push(ctx => items.forEach((it, i) => {
      const y = y0 + i * 18;
      ctx.save(); ctx.strokeStyle = it.color; ctx.lineWidth = it.lw || 3; if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 18, y - 4); ctx.stroke(); ctx.restore();
      txt(ctx, it.label, x + 24, y, { color: c.ink, size: 12, halo: c.bg });
    }));
  }
  /* 좌표축 / coordinate axes. o: x, y, z (범위 / ranges), ticks (간격 / step, 0 = 없음), names, color, lw, grid ("xy" = 바닥 격자 / floor grid), labels (눈금 숫자: false = 없음, 함수 (t, 축 번호) → 보일지 / tick numbers: false = none, function (t, axis index) → show?) */
  axes(o = {}) {
    const c = this.c, R = [o.x || [-3, 3], o.y || [-3, 3], o.z || [-3, 3]];
    const names = o.names || ["x", "y", "z"], col = o.color || c.muted, lw = o.lw || 1.3;
    if (o.grid === "xy") this.floorGrid(R[0], R[1], o.gstep || o.ticks || 1, o.gz || 0);
    for (let k = 0; k < 3; k++) {
      const a = [0, 0, 0], b = [0, 0, 0]; a[k] = R[k][0]; b[k] = R[k][1];
      this.arrow(a, b, { color: col, lw, head: 9 });
      const tip = [0, 0, 0]; tip[k] = R[k][1] * 1.06 + (R[k][1] - R[k][0]) * 0.02;
      this.label(tip, names[k], { color: c.ink, it: true, size: 14, dx: -4, dy: 5, w: "500" });
      const st = o.ticks === undefined ? 1 : o.ticks;
      if (st > 0) for (let t = Math.ceil(R[k][0] / st) * st; t < R[k][1] - 1e-9; t += st) {
        if (Math.abs(t) < 1e-9) continue;
        const p = [0, 0, 0]; p[k] = t;
        const q = this.v.proj(p);
        // 눈금: 화면에서 축에 수직인 짧은 선 / tick: a short screen-space mark across the axis
        const e = [0, 0, 0]; e[k] = 1; const P2 = this.v.proj(V3.add(p, V3.mul(e, 0.01)));
        let nx = -(P2[1] - q[1]), ny = P2[0] - q[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        this.items.push({ z: q[2], f: ctx => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(q[0] - nx * 3.5, q[1] - ny * 3.5); ctx.lineTo(q[0] + nx * 3.5, q[1] + ny * 3.5); ctx.stroke(); ctx.restore(); } });
        if (o.labels !== false && (typeof o.labels !== "function" || o.labels(t, k))) this.top.push(ctx => txt(ctx, fx(t, 2), q[0] + nx * 11, q[1] + ny * 11 + 3.5, { color: c.muted, size: 10, mono: true, align: "center", halo: c.bg }));
      }
    }
  }
  floorGrid(xr, yr, st = 1, z = 0) {
    const c = this.c;
    for (let x = Math.ceil(xr[0] / st) * st; x <= xr[1] + 1e-9; x += st) this.curve([[x, yr[0], z], [x, (yr[0] + yr[1]) / 2, z], [x, yr[1], z]], { color: c.line, lw: 1, alpha: 0.9 });
    for (let y = Math.ceil(yr[0] / st) * st; y <= yr[1] + 1e-9; y += st) this.curve([[xr[0], y, z], [(xr[0] + xr[1]) / 2, y, z], [xr[1], y, z]], { color: c.line, lw: 1, alpha: 0.9 });
  }
  /* 곡면 z = f(x, y) / surface z = f(x, y). o: n (또는 nx, ny), color, alpha, mesh (격자선 간격 / mesh-line spacing, 0 = 없음), zclip [lo, hi], colorBy "z" (높이 색 / height colour), domain(x, y) → bool */
  surface(f, xr, yr, o = {}) {
    const nx = o.nx || o.n || 28, ny = o.ny || o.n || 28;
    return this.psurf((u, v) => [u, v, f(u, v)], xr, yr, { ...o, nu: nx, nv: ny, domain: o.domain ? (u, v, p) => o.domain(p[0], p[1]) : null });
  }
  /* 매개 곡면 R(u, v) / parametric surface R(u, v). o: nu, nv, color, alpha, mesh, zclip, colorBy ("z" 또는 함수 (p, u, v) → 0..1 / or a function), domain(u, v, p) */
  psurf(R, ur, vr, o = {}) {
    const c = this.c, nu = o.nu || o.n || 28, nv = o.nv || o.n || 28, base = o.color || c.sig, mesh = o.mesh ?? 4;
    const G = [];
    for (let i = 0; i <= nu; i++) { G.push([]); for (let j = 0; j <= nv; j++) { const u = ur[0] + (ur[1] - ur[0]) * i / nu, v = vr[0] + (vr[1] - vr[0]) * j / nv; G[i].push(R(u, v)); } }
    let zlo = Infinity, zhi = -Infinity;
    if (o.colorBy === "z") G.forEach(row => row.forEach(p => { if (isFinite(p[2])) { zlo = Math.min(zlo, p[2]); zhi = Math.max(zhi, p[2]); } }));
    if (o.zrange) { zlo = o.zrange[0]; zhi = o.zrange[1]; }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]];
      if (q.some(p => !p.every(isFinite))) continue;
      if (o.zclip && q.some(p => p[2] < o.zclip[0] || p[2] > o.zclip[1])) continue;
      const um = ur[0] + (ur[1] - ur[0]) * (i + 0.5) / nu, vm = vr[0] + (vr[1] - vr[0]) * (j + 0.5) / nv;
      const ctr = V3.mul(V3.add(V3.add(q[0], q[1]), V3.add(q[2], q[3])), 0.25);
      if (o.domain && !o.domain(um, vm, ctr)) continue;
      let fill = base;
      if (o.colorBy === "z") fill = rampc(c, base, (ctr[2] - zlo) / ((zhi - zlo) || 1));
      else if (typeof o.colorBy === "function") fill = rampc(c, base, o.colorBy(ctr, um, vm));
      this.poly(q, { fill, alpha: o.alpha ?? 0.92, shade: o.shade, bias: o.bias });
    }
    if (mesh > 0) {  // 격자선 / mesh lines
      const mc = o.meshColor || (c.dark ? mixc(base, "#ffffff", 0.35) : mixc(base, "#000000", 0.25)), ma = o.meshAlpha ?? 0.45;
      const okq = (i, j) => { const p = G[i][j]; return p.every(isFinite) && (!o.zclip || (p[2] >= o.zclip[0] && p[2] <= o.zclip[1])); };
      for (let i = 0; i <= nu; i += mesh) for (let j = 0; j < nv; j++) if (okq(i, j) && okq(i, j + 1) && (!o.domain || o.domain(ur[0] + (ur[1] - ur[0]) * i / nu, vr[0] + (vr[1] - vr[0]) * (j + 0.5) / nv, G[i][j]))) this.seg(G[i][j], G[i][j + 1], { color: mc, lw: 0.8, alpha: ma, bias: 0.004 });
      for (let j = 0; j <= nv; j += mesh) for (let i = 0; i < nu; i++) if (okq(i, j) && okq(i + 1, j) && (!o.domain || o.domain(ur[0] + (ur[1] - ur[0]) * (i + 0.5) / nu, vr[0] + (vr[1] - vr[0]) * j / nv, G[i][j]))) this.seg(G[i][j], G[i + 1][j], { color: mc, lw: 0.8, alpha: ma, bias: 0.004 });
    }
    return G;
  }
  /* 평면 조각: p0을 지나고 normal n, 반폭 half / plane patch through p0 with normal n, half-width half */
  plane(p0, n, half, o = {}) {
    n = V3.unit(n);
    const a = V3.unit(Math.abs(n[2]) < 0.9 ? V3.cross(n, [0, 0, 1]) : V3.cross(n, [1, 0, 0])), b = V3.cross(n, a), k = o.n || 6;
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
      const s0 = -half + 2 * half * i / k, s1 = -half + 2 * half * (i + 1) / k, t0 = -half + 2 * half * j / k, t1 = -half + 2 * half * (j + 1) / k;
      const P = (s, t) => V3.add(p0, V3.add(V3.mul(a, s), V3.mul(b, t)));
      this.poly([P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], { fill: o.color || this.c.vio, alpha: o.alpha ?? 0.45, shade: o.shade });
    }
    if (o.edge !== false) { const P = (s, t) => V3.add(p0, V3.add(V3.mul(a, s), V3.mul(b, t))); this.curve([P(-half, -half), P(half, -half), P(half, half), P(-half, half), P(-half, -half)], { color: o.edgeColor || o.color || this.c.vio, lw: 1, alpha: 0.7 }); }
  }
  /* 직육면체 / box from lo to hi. o: color, alpha, stroke */
  box(lo, hi, o = {}) {
    const [x0, y0, z0] = lo, [x1, y1, z1] = hi;
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]].forEach(f => this.poly(f.map(i => P[i]), { fill: o.color || this.c.sig, alpha: o.alpha ?? 0.85, stroke: o.stroke, lw: o.lw || 0.8, salpha: 0.8 }));
  }
  /* 화살표 여러 개 (vector field) / many arrows (a vector field). F(p) → vector, pts: 점 목록 / points; o: scale, color, lw, head, max (길이 상한 / length cap) */
  quiver(F, pts, o = {}) {
    pts.forEach(p => {
      let v = F(p); const L = V3.len(v); if (!(L > 1e-9)) return;
      let s = o.scale || 0.3; if (o.max && L * s > o.max) s = o.max / L;
      this.arrow(p, V3.add(p, V3.mul(v, s)), { color: typeof o.color === "function" ? o.color(p, v) : (o.color || this.c.sig), lw: o.lw || 1.6, head: o.head || 7, alpha: o.alpha });
    });
  }
  /* 등고선 (marching squares) / contour lines. f(x, y), levels [...], o: n, z (높이; 숫자 또는 level → 높이 함수, 기본 바닥 0 / height: number or level → height, default floor 0), color (또는 level → 색 / or level → colour), lw */
  contour(f, levels, xr, yr, o = {}) {
    const n = o.n || 48, hx = (xr[1] - xr[0]) / n, hy = (yr[1] - yr[0]) / n, Z = [];
    for (let i = 0; i <= n; i++) { Z.push([]); for (let j = 0; j <= n; j++) Z[i].push(f(xr[0] + i * hx, yr[0] + j * hy)); }
    const segs = [];
    levels.forEach(L => {
      const zz = typeof o.z === "function" ? o.z(L) : (o.z ?? 0), col = typeof o.color === "function" ? o.color(L) : (o.color || this.c.sig);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const v = [Z[i][j], Z[i + 1][j], Z[i + 1][j + 1], Z[i][j + 1]];
        if (v.some(x => !isFinite(x))) continue;
        const P = [[xr[0] + i * hx, yr[0] + j * hy], [xr[0] + (i + 1) * hx, yr[0] + j * hy], [xr[0] + (i + 1) * hx, yr[0] + (j + 1) * hy], [xr[0] + i * hx, yr[0] + (j + 1) * hy]];
        const cut = [];
        for (let e = 0; e < 4; e++) {
          const a = v[e] - L, b = v[(e + 1) % 4] - L;
          if ((a < 0) !== (b < 0)) { const t = a / (a - b), A = P[e], B = P[(e + 1) % 4]; cut.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
        }
        if (o.domain && !o.domain(P[0][0] + hx / 2, P[0][1] + hy / 2)) continue;
        for (let k = 0; k + 1 < cut.length; k += 2) {
          const a3 = [cut[k][0], cut[k][1], zz], b3 = [cut[k + 1][0], cut[k + 1][1], zz];
          this.seg(a3, b3, { color: col, lw: o.lw || 1.6, alpha: o.alpha, bias: o.bias ?? 0.01 }); segs.push([a3, b3, L]);
        }
      }
    });
    return segs;
  }
  render() {
    const ctx = this.ctx;
    this.items.sort((a, b) => a.z - b.z).forEach(it => it.f(ctx));
    this.post.forEach(fn => fn(ctx)); this.top.forEach(fn => fn(ctx));
  }
}

/* 3D 그림 하나 / one 3D figure */
const FIG3 = [];
function fig3(id, hf, build, opts = {}) {
  const view = new View3(opts);
  let f;
  f = fig(id, hf, (ctx, w, h, c) => {
    view.setup(w, h);
    const S = new Scene(view, c, ctx);
    build(S, c, f);
    S.render();
    if (opts.hint !== false && !f.touched) txt(ctx, tr("↻ 끌어서 돌리기", "↻ drag to rotate"), w - 8, h - 8, { color: c.muted, size: 11, align: "right" });
  });
  f.view = view; f.linked = []; f.touched = false; f.opts = opts;
  f.repaint = () => paint(f);
  f.pickPlane = (sx, sy, n, h) => view.pickPlane(sx, sy, n, h);
  f.proj = p => view.proj(p);
  FIG3.push(f);
  const cv = f.cv; cv.tabIndex = 0; cv.style.touchAction = opts.touch || "pan-y"; cv.style.cursor = "grab";
  let mode = null, hit = null, last = null, raf = 0;
  const pos = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  const redraw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; paint(f); f.linked.forEach(g => { g.view.az = view.az; g.view.el = view.el; g.touched = true; paint(g); }); }); };
  cv.addEventListener("pointerdown", ev => {
    const [x, y] = pos(ev); f.touched = true;
    hit = opts.pick ? opts.pick(x, y, f) : null;
    mode = hit !== null && hit !== undefined ? "drag" : "rot"; last = [x, y];
    try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 합성 event / synthetic event */ }
    if (mode === "drag") { opts.drag(hit, x, y, f); redraw(); ev.preventDefault(); }
    cv.style.cursor = "grabbing";
  });
  cv.addEventListener("pointermove", ev => {
    if (!mode) return;
    const [x, y] = pos(ev);
    if (mode === "drag") opts.drag(hit, x, y, f);
    else { view.az -= (x - last[0]) * 0.45; view.el = Math.max(-89, Math.min(89, view.el + (y - last[1]) * 0.45)); }
    last = [x, y]; redraw();
  });
  const end = () => { mode = null; hit = null; cv.style.cursor = "grab"; };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.addEventListener("dblclick", () => { view.az = view.az0; view.el = view.el0; redraw(); });
  cv.addEventListener("keydown", ev => {
    const k = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[ev.key];
    if (!k) return; ev.preventDefault(); f.touched = true; view.az += k[0]; view.el = Math.max(-89, Math.min(89, view.el + k[1])); redraw();
  });
  return f;
}
/* 여러 3D 그림을 같이 돌린다 / rotate several 3D figures together */
function link3(list) { list.forEach(f => { f.linked = list.filter(g => g !== f); }); }

/* 화면에 보일 때만 도는 animation / animation that runs only while visible. onFrame(dt 초 / seconds) → true면 계속 / keep going if true
   이름이 anim3d인 이유: prob.js의 anim({...})과 같은 이름이면 나중에 읽힌 쪽이 덮어써서 재생 단추가 멈춘다 (2026-12-08, 10–11장 agent가 찾음)
   Named anim3d because a global named anim would clash with prob.js's anim({...}); whichever loads last wins and the play buttons break (found by the ch10–11 agent, 2026-12-08) */
function anim3d(f, onFrame) {
  let on = false, vis = true, last = 0, id = 0;
  const step = t => { id = 0; if (!on || !vis) return; const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; if (onFrame(dt) === false) { on = false; } paint(f); if (on) id = requestAnimationFrame(step); };
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && on && !id) { last = 0; id = requestAnimationFrame(step); } }).observe(f.cv);
  return { play() { if (on) return; on = true; last = 0; if (!id) id = requestAnimationFrame(step); }, pause() { on = false; }, get playing() { return on; } };
}

/* 화면 점에서 가장 가까운 세계 점 고르기 (끌 수 있는 손잡이) / pick the nearest world point to a screen point (draggable handles) */
function nearest3(f, pts, sx, sy, rad = 16) {
  let best = null, bd = rad;
  pts.forEach((p, i) => { if (!p) return; const q = f.view.proj(p), d = Math.hypot(q[0] - sx, q[1] - sy); if (d < bd) { bd = d; best = i; } });
  return best;
}
