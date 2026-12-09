/* ENEE324 Engineering Probability 공통 script: 왼쪽 메뉴, 수식, 사진 확대, canvas 도구 (MATH240-Web la.js에서 가져옴). 확률 distribution·sample·그래프·움직임은 prob.js, 3D 그림은 pr3d.js
   ENEE324 Engineering Probability shared script: left menu, formulas, photo zoom, canvas helpers (adapted from MATH240-Web la.js). Distributions, sampling, plots and animation live in prob.js, 3D figures in pr3d.js */
"use strict";

/* 언어: <html lang="en">이면 영어, 아니면 한글. 한글 file은 이름 끝에 -KR
   Language: English when <html lang="en">, Korean otherwise. Korean files end in -KR */
const LANG = (document.documentElement.lang || "ko").toLowerCase().startsWith("en") ? "en" : "ko";
const tr = (ko, en) => (LANG === "en" ? en : ko);
const pageFile = (base, lang = LANG) => base + (lang === "en" ? ".html" : "-KR.html");

/* 다른 사이트 (장 목록 PR_PLAN은 assets/plan.js에 있다)
   Other sites (the chapter list PR_PLAN lives in assets/plan.js) */
const PR_LINKS = [
  { href: "https://ece.umd.edu/course-schedule/course/ENEE324", ko: "UMD ENEE 324 강의 소개 (주제 목록)", en: "UMD ENEE 324 course page (topic list)" },
  { href: "https://user.eng.umd.edu/~abarg/324", ko: "ENEE 324 Fall 2026 (Barg): 강의 일정과 교과서 절", en: "ENEE 324 Fall 2026 (Barg): schedule and textbook sections" },
  { href: "https://projects.iq.harvard.edu/stat110", ko: "Harvard Stat 110 (교과서 저자의 강의·자료)", en: "Harvard Stat 110 (the textbook author's course)" },
  { href: "https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/", ko: "MIT 6.041SC 강의 video (Tsitsiklis)", en: "MIT 6.041SC video lectures (Tsitsiklis)" },
  { href: "https://15weeks.github.io/linear-algebra/", ko: "Linear Algebra (같은 형식의 15장)", en: "Linear Algebra (15 chapters, same format)" },
  { href: "https://docs.scipy.org/doc/scipy/reference/stats.html", ko: "SciPy stats 문서 (Python 실습)", en: "SciPy stats documentation (Python practice)" }
];

function prStore(key, val) {
  try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  return null;
}

/* 왼쪽 메뉴 만들기
   Build the left menu */
function buildSide() {
  const cur = +(document.body.dataset.chapter || 0);
  const base = document.body.dataset.base || "index";
  const side = document.createElement("nav"); side.id = "side"; side.setAttribute("aria-label", tr("장과 절 목록", "Chapters and sections"));
  let h = `<a class="site" href="${pageFile("index")}">ENEE324 Probability<small>${tr("probability를 그림으로", "Probability, drawn")}</small></a>`;
  h += `<a class="lang" href="${pageFile(base, LANG === "en" ? "ko" : "en")}" hreflang="${LANG === "en" ? "ko" : "en"}">${tr("English", "한국어")}</a>`;
  h += `<h4>${tr("장 (CHAPTERS)", "CHAPTERS")}</h4><ol>`;
  PR_PLAN.forEach(c => {
    const inner = `<span class="n">${c.n}</span><span>${c.name[LANG]}</span>`;
    h += `<li${c.n === cur ? ' class="cur"' : ""}>` + (c.ready ? `<a class="ch" href="${pageFile(c.file)}" title="${c.topic[LANG]}">${inner}</a>` : `<span class="ch" title="${c.topic[LANG]} · ${tr("준비 중", "coming soon")}">${inner}</span>`);
    if (c.n === cur) {
      h += `<ul class="secs">`;
      document.querySelectorAll("main section[id] > h2, main h3[id]").forEach(el => {
        const id = el.tagName === "H2" ? el.parentElement.id : el.id;
        const copy = el.cloneNode(true), no = copy.querySelector(".no");
        if (no) no.remove();
        // 메뉴 이름에도 수식 (data-short는 build가 수식 span이 든 HTML로 바꿔 둔다)
        // math in menu labels too (the build rewrites data-short as HTML with math spans)
        const short = el.dataset.short || copy.innerHTML.trim();
        const label = (no ? no.textContent.trim() + " " : "") + short;
        h += `<li${el.tagName === "H3" ? ' class="sub"' : ""}><a href="#${id}" data-sec="${id}">${label}</a></li>`;
      });
      h += `</ul>`;
    }
    h += `</li>`;
  });
  h += `</ol><h4>${tr("다른 페이지 (LINKS)", "OTHER PAGES")}</h4><ul class="ext">` + PR_LINKS.map(l => `<li><a href="${LANG === "en" && l.hrefEn ? l.hrefEn : l.href}"${/^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : ""}>${l[LANG]}</a></li>`).join("") + `</ul>`;
  side.innerHTML = h;
  document.body.prepend(side);
  const btn = document.createElement("button"); btn.id = "sideToggle"; btn.type = "button"; btn.textContent = "☰";
  btn.setAttribute("aria-label", tr("메뉴 열고 닫기", "Open or close the menu")); btn.setAttribute("aria-controls", "side");
  document.body.prepend(btn);
  const narrow = () => window.matchMedia("(max-width: 960px)").matches;
  const root = document.documentElement;
  if (prStore("pr.side") === "closed") root.classList.add("side-closed");
  const sync = () => btn.setAttribute("aria-expanded", narrow() ? String(root.classList.contains("side-open")) : String(!root.classList.contains("side-closed")));
  btn.addEventListener("click", () => {
    if (narrow()) root.classList.toggle("side-open");
    else { root.classList.toggle("side-closed"); prStore("pr.side", root.classList.contains("side-closed") ? "closed" : "open"); }
    sync();
  });
  side.addEventListener("click", e => { if (narrow() && e.target.closest("a")) { root.classList.remove("side-open"); sync(); } });
  sync();
  /* 지금 읽는 절 표시
     Highlight the section being read */
  const links = [...side.querySelectorAll(".secs a")];
  if (links.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { links.forEach(a => a.classList.toggle("active", a.dataset.sec === en.target.id)); } });
    }, { rootMargin: "-10% 0px -75% 0px" });
    links.forEach(a => { const t = document.getElementById(a.dataset.sec); if (t) io.observe(t); });
  }
}

/* 수식과 code 복사. 수식 안의 색 (그림의 색과 맞춘다): \Cb{...} 파랑, \Cg 초록, \Co 주황, \Cr 빨강, \Cv 보라; \Pv{} pivot 상자, \Hl{} 바뀐 행, \Dm{} 흐리게
   Formulas and code copy. Colours inside formulas (matching the figures): \Cb{...} blue, \Cg green, \Co orange, \Cr red, \Cv violet; \Pv{} pivot box, \Hl{} changed row, \Dm{} dimmed
   수학 page라 아래첨자 글자는 기울임 그대로 둔다 (f_{xx}, \mathbf r_u는 변수). 낱말 첨자는 \text{}로 적는다
   On math pages subscript letters stay italic (f_{xx}, \mathbf r_u are variables); word subscripts are written with \text{} */
const PR_MACROS = { "\\Cb": "\\htmlClass{c-sig}{#1}", "\\Cg": "\\htmlClass{c-ok}{#1}", "\\Co": "\\htmlClass{c-miss}{#1}", "\\Cr": "\\htmlClass{c-fa}{#1}", "\\Cv": "\\htmlClass{c-vio}{#1}", "\\R": "\\mathbb{R}",
  "\\Pv": "\\htmlClass{c-piv}{#1}", "\\Hl": "\\htmlClass{c-hl}{#1}", "\\Dm": "\\htmlClass{c-dim}{#1}" };  // pivot 상자, 바뀐 행 강조, 흐리게 / pivot box, changed-row highlight, dimmed
const KATEX_OPT = { throwOnError: false, trust: ctx => ctx.command === "\\htmlClass", strict: code => (code === "htmlExtension" ? "ignore" : "warn"), macros: PR_MACROS };
function texInto(el, tex, display) {
  try { if (!window.katex) throw new Error("no katex"); katex.render(tex, el, { ...KATEX_OPT, macros: { ...PR_MACROS }, displayMode: !!display }); }
  catch (e) { el.textContent = tex; el.style.fontFamily = "var(--mono)"; }
}
function renderMath(root = document) {
  root.querySelectorAll("[data-tex]").forEach(el => texInto(el, el.getAttribute("data-tex"), el.classList.contains("eq")));
}
/* 따로 선 식이 칸보다 넓으면 글자를 줄인다 (0.66em까지; 그래도 넓으면 칸 안에서 옆으로 민다)
   Shrink a display formula wider than its box (down to 0.66em; beyond that it scrolls inside the box) */
function fitEq() {
  document.querySelectorAll(".eq").forEach(e => {
    e.style.fontSize = ""; const w = e.clientWidth, s = e.scrollWidth;
    if (w && s > w + 1) e.style.fontSize = Math.max(0.66, (w / s) * 0.98).toFixed(3) + "em";
  });
}
function addCopyButtons() {
  document.querySelectorAll(".codebox").forEach(box => {
    const pre = box.querySelector("pre"); if (!pre) return;
    const b = document.createElement("button"); b.className = "copy"; b.type = "button"; b.textContent = tr("복사", "Copy");
    b.addEventListener("click", () => {
      const done = () => { b.textContent = tr("복사됨", "Copied"); setTimeout(() => { b.textContent = tr("복사", "Copy"); }, 1200); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pre.innerText).then(done, () => selectText(pre));
      else selectText(pre);
    });
    box.appendChild(b);
  });
}
function selectText(el) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }

/* canvas 그림 도구
   Canvas drawing helpers */
const FS = '"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
const FM = '"IBM Plex Mono",ui-monospace,Menlo,monospace';
const FSERIF = '"Times New Roman","Latin Modern Math",Georgia,serif';
function col() {
  const s = getComputedStyle(document.documentElement), g = n => s.getPropertyValue(n).trim();
  return { bg: g("--surface"), page: g("--bg"), ink: g("--ink"), muted: g("--muted"), line: g("--line"), wash: g("--wash"), sig: g("--sig"), fa: g("--fa"), miss: g("--miss"), ok: g("--ok"), vio: g("--vio"), sigwash: g("--sigwash"), okwash: g("--okwash"), dark: window.matchMedia("(prefers-color-scheme: dark)").matches };
}
const figs = [];
function fig(id, hf, draw) {
  const cv = document.getElementById(id);
  const f = { cv, ctx: cv.getContext("2d"), hf, draw, w: 0, h: 0, dpr: 0 };
  f.repaint = () => paint(f);  // fig2·fig3처럼 / like fig2 and fig3
  figs.push(f);
  new ResizeObserver(() => { if (resize(f)) paint(f); }).observe(cv);
  resize(f);
  return f;
}
function resize(f) {
  const w = Math.round(f.cv.clientWidth); if (!w) return false;
  const h = Math.round(typeof f.hf === "function" ? f.hf(w) : f.hf), dpr = window.devicePixelRatio || 1;
  if (w === f.w && h === f.h && dpr === f.dpr) return false;
  f.w = w; f.h = h; f.dpr = dpr; f.cv.width = Math.round(w * dpr); f.cv.height = Math.round(h * dpr); f.cv.style.height = h + "px";
  f.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return true;
}
function paint(f) { if (!f.w) resize(f); if (!f.w) return; const c = col(); f.ctx.clearRect(0, 0, f.w, f.h); f.draw(f.ctx, f.w, f.h, c); }
const repaintAll = () => figs.forEach(paint);

/* 글 속 기호 → (기호, 아래첨자) 조각: x_0, f_xy, θ_1, x₀ (그림 글자와 읽기 칸용; 옛 Safari 때문에 lookbehind 없이)
   Symbols in text → (symbol, subscript) pieces: x_0, f_xy, θ_1, x₀ (for figure labels and readouts; no lookbehind, for older Safari) */
const PR_GR = "ΓΔΘΛΞΠΣΦΨΩαβγδεζηθκλμνξπρστφχψωℓ";
const PR_SUB = "(\\{[^{}]+\\}|[A-Za-z0-9" + PR_GR + "]+)(?![A-Za-z0-9_" + PR_GR + "])(?!\\.[A-Za-z0-9])";  // 그리스 글자 아래첨자도 (r_φ) / Greek subscripts too (r_φ)
const PR_RULES = [
  [new RegExp("([A-Za-z])_" + PR_SUB, "g"), /[A-Za-z0-9_.\\@#&]/],
  [new RegExp("([" + PR_GR + "])_" + PR_SUB, "g"), null],
  [new RegExp("([A-Za-z" + PR_GR + "])([₀₁₂₃₄₅₆₇₈₉]+)", "g"), null, "uni"]
];
const PR_SEGS = new Map();
function prSegs(s) {
  if (PR_SEGS.has(s)) return PR_SEGS.get(s);
  const hits = [];
  PR_RULES.forEach(([rx, bad, kind]) => {
    rx.lastIndex = 0; let m;
    while ((m = rx.exec(s))) {
      if (bad && m.index > 0 && bad.test(s[m.index - 1])) { rx.lastIndex = m.index + 1; continue; }
      hits.push({ a: m.index, b: m.index + m[0].length, m, kind });
    }
  });
  hits.sort((p, q) => p.a - q.a || (q.b - q.a) - (p.b - p.a));
  const out = []; let pos = 0;
  hits.forEach(h => {
    if (h.a < pos) return;
    if (h.a > pos) out.push({ t: s.slice(pos, h.a) });
    if (h.kind === "uni") out.push({ b: h.m[1], s: [...h.m[2]].map(c => "₀₁₂₃₄₅₆₇₈₉".indexOf(c)).join("") });
    else out.push({ b: h.m[1], s: h.m[2].replace(/^\{|\}$/g, "") });
    pos = h.b;
  });
  if (pos < s.length) out.push({ t: s.slice(pos) });
  if (PR_SEGS.size > 2000) PR_SEGS.clear();
  PR_SEGS.set(s, out); return out;
}
/* canvas 글자: 기호가 있으면 기울인 기호 + 작게 내린 아래첨자. o.it = 글 전체를 기울임 (변수 이름 하나), o.bold = 굵게 (vector 이름), o.plain = 그대로
   Canvas text: symbols become an italic letter plus a smaller lowered subscript. o.it = italic for the whole string (a variable name), o.bold = bold (a vector name), o.plain = as is */
function prRuns(s, o) {
  const sz = o.size || 11.5, wt = o.bold ? "700" : (o.w || "400"), fam = o.mono ? FM : FS;
  const f = (it, z) => (it ? "italic " : "") + wt + " " + z + "px " + fam;
  const segs = typeof s === "string" && !o.plain ? prSegs(s) : [{ t: String(s) }];
  if (!segs.some(g => g.b) && !o.it) return null;
  const runs = [];
  segs.forEach(g => {
    if (!g.b) { runs.push({ t: g.t, f: f(!!o.it, sz), dy: 0 }); return; }
    runs.push({ t: g.b, f: f(/^[A-Za-z]$/.test(g.b) && !o.bold, sz), dy: 0 });
    if (g.s) runs.push({ t: g.s, f: f(/^[A-Za-z]+$/.test(g.s), +(sz * 0.74).toFixed(1)), dy: sz * 0.3 });
  });
  return runs;
}
function txtW(ctx, s, o = {}) {
  ctx.save(); ctx.font = (o.bold ? "700" : (o.w || "400")) + " " + (o.size || 11.5) + "px " + (o.mono ? FM : FS);
  const runs = prRuns(s, o); let w = 0;
  if (!runs) w = ctx.measureText(s).width; else runs.forEach(r => { ctx.font = r.f; w += ctx.measureText(r.t).width; });
  ctx.restore(); return w;
}
function txt(ctx, s, x, y, o = {}) {
  ctx.save(); ctx.font = (o.bold ? "700" : (o.w || "400")) + " " + (o.size || 11.5) + "px " + (o.mono ? FM : FS);
  ctx.fillStyle = o.color || "#000"; ctx.textAlign = o.align || "left"; ctx.textBaseline = o.base || "alphabetic";
  const runs = prRuns(s, o);
  const halo = o.halo ? (r, xx, yy) => { ctx.save(); ctx.strokeStyle = o.halo; ctx.lineWidth = 3.5; ctx.lineJoin = "round"; ctx.strokeText(r, xx, yy); ctx.restore(); } : null;
  if (!runs) { if (halo) halo(s, x, y); ctx.fillText(s, x, y); ctx.restore(); return; }
  let tot = 0; runs.forEach(r => { ctx.font = r.f; r.w = ctx.measureText(r.t).width; tot += r.w; });
  const al = ctx.textAlign; ctx.textAlign = "left";
  let xx = al === "center" ? x - tot / 2 : (al === "right" || al === "end") ? x - tot : x;
  runs.forEach(r => { ctx.font = r.f; if (halo) halo(r.t, xx, y + r.dy); ctx.fillText(r.t, xx, y + r.dy); xx += r.w; });
  ctx.restore();
}
/* 읽기 칸 (.read)과 slider 값 (output)의 글자에도 아래첨자: 그림 JS가 textContent를 바꿀 때마다 다시 적용
   Subscripts in readouts (.read) and slider values (output) too: re-applied whenever the figure JS changes their text */
function prRich(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement.closest("sub,sup,code,.katex,[data-tex]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  list.forEach(n => {
    const segs = prSegs(n.nodeValue); if (!segs.some(g => g.b)) return;
    const fr = document.createDocumentFragment();
    segs.forEach(g => { if (!g.b) fr.append(g.t); else { fr.append(g.b); if (g.s) { const sb = document.createElement("sub"); sb.textContent = g.s; fr.append(sb); } } });
    n.replaceWith(fr);
  });
}
function watchReadouts() {
  document.querySelectorAll(".read, output").forEach(prRich);
  new MutationObserver(recs => {
    const set = new Set();
    recs.forEach(r => { const t = r.target.nodeType === 3 ? r.target.parentElement : r.target; const el = t && t.closest ? t.closest(".read, output") : null; if (el && !el.classList.contains("tex")) set.add(el); });
    set.forEach(prRich);
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
/* 숫자 쓰기: fx(v, 자리수) = 끝의 0을 지운 고정 소수, −는 진짜 빼기표
   Number formatting: fx(v, digits) = fixed decimals without trailing zeros, with a true minus sign */
function fx(v, d = 2) {
  if (!isFinite(v)) return "—";
  let s = (Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v).toFixed(d);
  if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s.replace(/^-/, "−");
}
const vecStr = (v, d = 2) => "⟨" + v.map(x => fx(x, d)).join(", ") + "⟩";
function fmtNum(v) {
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 1e4 || a < 1e-3) { const e = Math.floor(Math.log10(a)); const m = v / Math.pow(10, e); return (Math.abs(m - 1) < 1e-9 ? "" : m.toFixed(1) + "×") + "10^" + e; }
  if (a >= 100) return fx(v, 0);
  if (a >= 10) return fx(v, 1);
  return fx(v, 2);
}
/* 축과 눈금 (2D). box = {l, t, w, h}
   Axes and ticks (2D). box = {l, t, w, h} */
function axes(ctx, c, box, xr, yr, o = {}) {
  const { l, t, w, h } = box;
  const X = v => l + (v - xr[0]) / (xr[1] - xr[0]) * w;
  const Y = v => t + h - (v - yr[0]) / (yr[1] - yr[0]) * h;
  ctx.save(); ctx.lineWidth = 1;
  (o.xt || []).forEach(it => {
    const v = Array.isArray(it) ? it[0] : it, lab = Array.isArray(it) ? it[1] : fmtNum(v), x = X(v);
    if (o.grid !== false) { ctx.strokeStyle = c.line; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(x, t); ctx.lineTo(x, t + h); ctx.stroke(); ctx.globalAlpha = 1; }
    txt(ctx, lab, x, (o.cross ? Y(0) : t + h) + 14, { color: c.muted, align: "center", mono: true, size: 10.5 });
  });
  (o.yt || []).forEach(it => {
    const v = Array.isArray(it) ? it[0] : it, lab = Array.isArray(it) ? it[1] : fmtNum(v), y = Y(v);
    if (o.grid !== false) { ctx.strokeStyle = c.line; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(l, y); ctx.lineTo(l + w, y); ctx.stroke(); ctx.globalAlpha = 1; }
    txt(ctx, lab, (o.cross ? X(0) : l) - 5, y + 3.5, { color: c.muted, align: "right", mono: true, size: 10.5 });
  });
  ctx.strokeStyle = c.muted; ctx.beginPath();
  if (o.cross) { ctx.moveTo(l, Y(0)); ctx.lineTo(l + w, Y(0)); ctx.moveTo(X(0), t); ctx.lineTo(X(0), t + h); }
  else { ctx.moveTo(l, t); ctx.lineTo(l, t + h); ctx.lineTo(l + w, t + h); }
  ctx.stroke();
  if (o.xlabel) txt(ctx, o.xlabel, o.cross ? l + w - 2 : l + w / 2, o.cross ? Y(0) - 6 : t + h + 30, { color: c.muted, align: o.cross ? "right" : "center", size: 12, it: !!o.xit });
  if (o.ylabel) txt(ctx, o.ylabel, o.cross ? X(0) + 6 : l, t - 8 + (o.cross ? 12 : 0), { color: c.muted, size: 12, it: !!o.yit });
  if (o.title) txt(ctx, o.title, l + w, t - 8, { color: c.ink, align: "right", w: "600", size: 12.5 });
  ctx.restore();
  return { X, Y };
}
function line(ctx, pts, color, width = 2, dash = null) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.lineCap = "round"; if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore();
}
function poly2(ctx, pts, fill, stroke, width = 1.5) {
  ctx.save(); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); } ctx.restore();
}
function dot(ctx, x, y, r, fill, stroke) { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); } }
function arrow(ctx, x0, y0, x1, y1, color, width = 2, head = 9) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.min(head, Math.hypot(x1 - x0, y1 - y0) * 0.6);
  line(ctx, [[x0, y0], [x1 - 0.6 * L * Math.cos(a), y1 - 0.6 * L * Math.sin(a)]], color, width);
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - L * Math.cos(a - 0.4), y1 - L * Math.sin(a - 0.4)); ctx.lineTo(x1 - L * Math.cos(a + 0.4), y1 - L * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill(); ctx.restore();
}
function clipBox(ctx, b) { ctx.save(); ctx.beginPath(); ctx.rect(b.l, b.t, b.w, b.h); ctx.clip(); }
function panels(w, h, n, gap, minW) {
  const side = w >= minW * n + gap * (n - 1);
  return Array.from({ length: n }, (_, i) => side ? { x: i * (w + gap) / n, y: 0, w: (w - gap * (n - 1)) / n, h } : { x: 0, y: i * h / n, w, h: h / n });
}
function bindRange(id, outId, fmt, on) {
  const el = document.getElementById(id), out = outId ? document.getElementById(outId) : null;
  const upd = () => { if (out) out.textContent = fmt(+el.value); on(+el.value); };
  el.addEventListener("input", upd); if (out) out.textContent = fmt(+el.value);
  return el;
}
function bindSeg(id, on) {
  const g = document.getElementById(id);
  g.addEventListener("click", e => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    g.querySelectorAll("button[data-v]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    on(b.dataset.v);
  });
}
/* 2D canvas에서 끌 수 있는 점
   Draggable handles on a 2D canvas */
function dragOn(f, pick, move) {
  const cv = f.cv; let on = null;
  const pos = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  cv.addEventListener("pointerdown", ev => { on = pick(...pos(ev)); if (on !== null && on !== undefined) { try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 합성 event에서는 실패할 수 있음 / may fail for synthetic events */ } move(on, ...pos(ev)); ev.preventDefault(); } });
  cv.addEventListener("pointermove", ev => { if (on !== null && on !== undefined) move(on, ...pos(ev)); });
  cv.addEventListener("pointerup", () => { on = null; });
  cv.addEventListener("pointercancel", () => { on = null; });
  cv.style.touchAction = "none";
}
/* 읽기 칸에 KaTeX 식을 쓴다 (계산 결과가 식일 때)
   Write a KaTeX formula into a readout (when a result is a formula) */
function setTex(id, tex, display) { const el = typeof id === "string" ? document.getElementById(id) : id; if (el) texInto(el, tex, display); }

/* 사진을 누르면 크게 본다 (Esc나 바깥을 누르면 닫힘)
   Click a photo to see it large (Esc or a click outside closes it) */
function addPhotoZoom() {
  const imgs = document.querySelectorAll("figure.photo img");
  if (!imgs.length) return;
  const box = document.createElement("div"); box.id = "zoom"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", tr("사진 크게 보기", "Enlarged photo"));
  box.innerHTML = `<figure><img alt=""><figcaption></figcaption></figure><button type="button" class="close" aria-label="${tr("닫기", "Close")}">×</button>`;
  document.body.appendChild(box);
  const close = () => { box.hidden = true; };
  box.addEventListener("click", e => { if (e.target === box || e.target.closest(".close")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  imgs.forEach(img => {
    img.tabIndex = 0; img.setAttribute("role", "button");
    const open = () => {
      box.querySelector("img").src = img.currentSrc || img.src; box.querySelector("img").alt = img.alt;
      const cap = img.closest("figure").querySelector("figcaption"); box.querySelector("figcaption").innerHTML = cap ? cap.innerHTML : "";
      box.hidden = false; box.querySelector(".close").focus();
    };
    img.addEventListener("click", open);
    img.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  buildSide(); renderMath(); fitEq(); addCopyButtons(); addPhotoZoom(); watchReadouts();
  let fitT; addEventListener("resize", () => { clearTimeout(fitT); fitT = setTimeout(fitEq, 150); });
  document.addEventListener("toggle", fitEq, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitEq);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", repaintAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(repaintAll);
});
