# headless Chrome에서 KaTeX가 그린 뒤 보이는 글에 남은 TeX ($, \명령, _{ ^{)를 찾는다. 글 속 맨 '<'가 다음 $…$를 깨뜨리는 사고는 scan_text.py가 못 잡는다 (2026-12-08)
# After KaTeX renders in headless Chrome, look for leftover TeX ($, \commands, _{ ^{) in the visible text; scan_text.py misses the case where a bare '<' breaks the next $…$ (2026-12-08)
# 실행 / run: python3 tools/scan_rendered.py chNN-*.html …
import sys, os, re, json, subprocess, tempfile, urllib.parse, pathlib
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
JS = r"""<script>
setTimeout(()=>{
 const w=document.createTreeWalker(document.querySelector('main')||document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
   const e=n.parentElement; if(!e) return NodeFilter.FILTER_REJECT;
   if(e.closest('.katex,pre,code,script,style,svg,.codebox,.mlout,canvas')) return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_ACCEPT;}});
 const hits=[]; let n; const P=/\$|\\(frac|mathrm|le|ge|lt|gt|sqrt|sum|int|alpha|sigma|mu|lambda|pi|cdot|text|left|right|binom|mid|bar|hat|Cb|Co|Cg|Cr|Cv)\b|_\{|\^\{/;
 while((n=w.nextNode())){const t=n.nodeValue; const m=t.match(P); if(m) hits.push(t.slice(Math.max(0,m.index-50),m.index+50).replace(/\s+/g,' '));}
 document.body.setAttribute('data-scan',JSON.stringify(hits.slice(0,6).concat(['TOTAL '+hits.length])));
},4000);
</script>"""
for f in sys.argv[1:]:
    src = pathlib.Path(f).resolve(); base = "file://" + urllib.parse.quote(str(src.parent)) + "/"
    h = src.read_text(encoding="utf-8").replace("<head>", '<head><base href="' + base + '">', 1).replace("</body>", JS + "</body>")
    d = tempfile.mkdtemp(); t = os.path.join(d, "t.html"); open(t, "w", encoding="utf-8").write(h)
    out = subprocess.run([CHROME, "--headless=new", "--allow-file-access-from-files", "--virtual-time-budget=8000", "--window-size=1280,1600", "--dump-dom", "file://" + t], capture_output=True, text=True, timeout=180).stdout
    m = re.search(r'data-scan="([^"]*)"', out)
    res = json.loads(m.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")) if m else ["NO RESULT"]
    print(src.name, res[-1]); [print("    ", x) for x in res[:-1]]
