# 만든 page의 보이는 글에서 조판 사고를 찾는다: 남은 $ 기호, 깨진 TeX 명령 (\nabla → 줄바꿈 + abla 등), 남은 «¦»
# Find typesetting accidents in the visible text of built pages: leftover $ signs, broken TeX commands (\nabla → newline + abla, …), leftover «¦»
# 실행 / run: python3 tools/scan_text.py chNN-*.html …
import re, sys, html
SKIP = re.compile(r"<(script|style|pre|code)\b.*?</\1>", re.S | re.I)
BROKEN = re.compile(r"(?<![\\A-Za-z])(abla|eq\b|ewline|ot\b|ewcommand)")
for f in sys.argv[1:]:
    s = open(f, encoding="utf-8").read()
    body = SKIP.sub(" ", s[s.find("<body"):])
    # data-tex 안의 TeX: 줄바꿈 + 낱말 조각이면 깨진 명령 / TeX inside data-tex: a newline followed by a word fragment means a broken command
    tex_bad = [m.group(1)[:60] for m in re.finditer(r'data-tex="([^"]*)"', body) if re.search(r"\n(abla|eq|u\b|e\b|ot|ewline|i\b|abla)", m.group(1))]
    text = re.sub(r"<[^>]+>", " ", re.sub(r'data-tex="[^"]*"', "", body))
    text = html.unescape(text)
    dollars = [text[max(0, m.start() - 30):m.start() + 30].replace("\n", " ") for m in re.finditer(r"\$", text)]
    pairs = [c for c in "«¦»" if c in text]
    print(f"{f}: leftover $ {len(dollars)}{(' e.g. ' + repr(dollars[0])) if dollars else ''}; broken TeX in data-tex {len(tex_bad)}{(' e.g. ' + repr(tex_bad[0])) if tex_bad else ''}; leftover pair marks {pairs or 0}")
