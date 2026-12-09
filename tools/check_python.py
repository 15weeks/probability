# 만든 page의 Python 실습 (M1–M3) code를 그대로 돌려 page의 예상 결과와 비교한다 (8–9장 agent가 만듦, 2026-12-08)
# Run a built page's Python practice code (M1–M3) exactly as shown and compare with the page's expected output (written by the ch8–9 agent, 2026-12-08)
# 실행 / run: python3 tools/check_python.py chNN-name.html python3
import re, sys, html, subprocess, pathlib, tempfile
page = sys.argv[1]; py = sys.argv[2]
s = pathlib.Path(page).read_text(encoding="utf-8")
sec = s[s.find('id="sm"'):s.find('id="s10"')]
codes = [html.unescape(re.sub(r"<[^>]+>", "", m)) for m in re.findall(r'<div class="codebox"><pre>(.*?)</pre>', sec, re.S)]
outs = [html.unescape(re.sub(r"<[^>]+>", "", m)) for m in re.findall(r'<p class="mlout">(.*?)</p>', sec, re.S)]
d = tempfile.mkdtemp()
for i, (code, want) in enumerate(zip(codes, outs), 1):
    f = pathlib.Path(d) / f"m{i}.py"; f.write_text(code, encoding="utf-8")
    got = subprocess.run([py, "-I", str(f)], capture_output=True, text=True, cwd=d)
    ok = got.stdout.strip() == want.strip()
    print(f"M{i}: {'MATCH' if ok else 'DIFF'}" + ("" if ok else f"\n--- got\n{got.stdout}{got.stderr}\n--- want\n{want}"))
