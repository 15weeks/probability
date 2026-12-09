/* ENEE324 차례 page: 15장 지도와 장 계획을 plan.js에서 그린다 (한·영 같은 code; MATH241-Web home.js에서 가져옴)
   ENEE324 home page: draw the 15-chapter map and the chapter plan from plan.js (same code for both languages; adapted from MATH241-Web home.js) */
"use strict";
(function () {
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // HTML 글 (차례의 절·그림 목록)에서 E_b, N_0 같은 밑줄을 아래첨자로 (SVG 지도에는 쓰지 않음)
  // In HTML text (the section and figure lists) turn underscores such as E_b, N_0 into subscripts (not used in the SVG map)
  const escSub = s => esc(s).replace(/([A-Za-zΑ-ω])_([A-Za-z0-9]+)/g, "$1<sub>$2</sub>");
  const byN = Object.fromEntries(PR_PLAN.map(c => [c.n, c]));
  // 글자 폭 estimate (한글은 넓다) / rough text width (Korean is wide)
  const wid = (s, fs) => [...s].reduce((a, ch) => a + (/[가-힣]/.test(ch) ? fs * 0.98 : /[A-Z]/.test(ch) ? fs * 0.66 : fs * 0.54), 0);
  function wrap(s, max, fs) {
    if (wid(s, fs) <= max) return [s];
    const w = s.split(" "); let best = [s, ""], bd = 1e9;
    for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), d = Math.max(wid(a, fs), wid(b, fs)); if (d < bd) { bd = d; best = [a, b]; } }
    return best;
  }

  // 지도: Part마다 한 줄, 장마다 상자 하나 / Map: one row per part, one box per chapter
  const W = 780, labW = 150, gap = 8, boxW = (W - 12 - labW - 3 * gap - 12) / 4, boxH = 44, rowH = 54, top = 10;
  const H = top + PR_PARTS.length * rowH + 44;
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tr("15장의 지도", "Map of the 15 chapters"))}" style="font-family: var(--sans);">`;
  svg += `<defs><marker id="mh-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>`;
  PR_PARTS.forEach((p, i) => {
    const y = top + i * rowH, lines = p[LANG].split("|");
    svg += `<text x="12" y="${y + 18}" font-size="11" font-weight="700" fill="var(--sig)">${esc(lines[0])}</text>`;
    svg += `<text x="12" y="${y + 34}" font-size="11.5" font-weight="700" fill="var(--ink)">${esc(lines[1] || "")}</text>`;
    p.ch.forEach((n, k) => {
      const c = byN[n], x = 12 + labW + k * (boxW + gap), href = c.ready ? pageFile(c.file) : `#ch-${n}`;
      const L = wrap(c.name[LANG], boxW - 30, 11.3);
      svg += `<a href="${href}"><rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="6" fill="var(${c.ready ? "--sigwash" : "--surface"})" stroke="var(${c.ready ? "--sig" : "--line"})" stroke-width="${c.ready ? 1.5 : 1}"/>`;
      svg += `<text x="${x + 8}" y="${y + 17}" font-size="10.5" font-family="var(--mono)" fill="var(--muted)">${n}</text>`;
      L.forEach((t, j) => { svg += `<text x="${x + 24}" y="${y + (L.length === 1 ? 27 : 18 + j * 15)}" font-size="11.3" font-weight="${c.ready ? 600 : 400}" fill="var(${c.ready ? "--ink" : "--muted"})">${esc(t)}</text>`; });
      svg += `<title>${esc(c.topic[LANG])}</title></a>`;
      if (k < p.ch.length - 1) svg += `<path d="M${x + boxW + 1} ${y + boxH / 2}H${x + boxW + gap - 1}" fill="none" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#mh-arrow)"/>`;
    });
  });
  svg += `<rect x="12" y="${H - 38}" width="${W - 24}" height="30" rx="6" fill="var(--wash)"/>`;
  svg += `<text x="${W / 2}" y="${H - 18}" font-size="11.3" text-anchor="middle" fill="var(--muted)">${esc(tr("파란 상자 = 만든 장 (누르면 열린다) · 회색 = 계획 (누르면 아래 계획으로) · Part = 주제 묶음", "Blue = written (click to open) · grey = planned (click for the plan below) · each Part = one topic group"))}</text></svg>`;
  document.getElementById("homeMap").innerHTML = svg;

  // 장 계획: 장마다 상자 하나 (완성된 장은 펼친 채) / Chapter plan: one box per chapter (written chapters open)
  const list = document.getElementById("planList");
  PR_PLAN.forEach(c => {
    const d = document.createElement("details"); d.id = `ch-${c.n}`; if (c.ready) d.open = true;
    let h = `<summary><span class="n">${c.n}</span><span class="t">${esc(c.name[LANG])} <span class="badge ${c.ready ? "ready" : "todo"}">${c.ready ? tr("완성", "ready") : tr("계획", "planned")}</span></span></summary><div class="body">`;
    h += `<p class="lab">${tr("다루는 것", "COVERS")}</p><p>${escSub(c.topic[LANG])}</p><p class="lab">${tr("목표", "GOAL")}</p><p>${escSub(c.goal[LANG])}</p>`;
    h += `<p class="lab">${tr("주 · 더 읽기", "WEEK · FURTHER READING")}</p><p>Week ${c.week} · ${esc(c.ref[LANG])}</p><p class="lab">${tr("실습 (Python)", "PRACTICE (Python)")}</p><p>${escSub(c.lab[LANG])}</p>`;
    if (c.ready) h += `<p><a class="open-link" href="${pageFile(c.file)}">${tr("이 장 열기 →", "Open this chapter →")}</a></p>`;
    h += `<p class="lab">${tr("절", "SECTIONS")}</p><ol>` + c.sections.map(s => `<li>${escSub(s[LANG === "en" ? 1 : 0])}</li>`).join("") + `</ol>`;
    if (c.figures.length) h += `<p class="lab">${tr("그림", "FIGURES")}</p><ul>` + c.figures.map(s => `<li>${escSub(s[LANG === "en" ? 1 : 0])}</li>`).join("") + `</ul>`;
    d.innerHTML = h + `</div>`;
    list.appendChild(d);
  });
  const btn = document.getElementById("toggleAll");
  btn.addEventListener("click", () => {
    const all = [...list.querySelectorAll("details")], open = !all.every(x => x.open);
    all.forEach(x => { x.open = open; });
    btn.textContent = open ? tr("모두 접기", "Collapse all") : tr("모두 펼치기", "Expand all");
  });
})();
