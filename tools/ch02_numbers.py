# 2장의 모든 숫자를 다시 계산한다 (conditional probability, 곱셈 법칙, total probability, Bayes, BSC, MAP, 검사와 base rate, 함정)
# Recompute every number in chapter 2 (conditional probability, multiplication rule, total probability, Bayes, BSC, MAP, tests and base rates, pitfalls)
# 실행 / run: python3 tools/ch02_numbers.py   (numpy, scipy)
from itertools import product
from math import comb, prod
from fractions import Fraction as F

dice = list(product(range(1, 7), repeat=2))
def cnt(ev): return sum(1 for w in dice if ev(w))

print("== 1 conditioning shrinks the sample space (two dice)")
A_ev = {"first=6": lambda w: w[0] == 6, "doubles": lambda w: w[0] == w[1], "second<=2": lambda w: w[1] <= 2}
B_ev = {"sum>=9": lambda w: sum(w) >= 9, "at least one 6": lambda w: 6 in w, "sum=7": lambda w: sum(w) == 7, "doubles": lambda w: w[0] == w[1]}
for an, a in A_ev.items():
    print(f"  P({an}) = {cnt(a)}/36 = {cnt(a) / 36:.4f}")
for bn, b in B_ev.items():
    for an, a in A_ev.items():
        nb, nab = cnt(b), cnt(lambda w: a(w) and b(w))
        print(f"  B={bn:15s} A={an:10s} |B|={nb:2d} |A&B|={nab} P(A|B)={F(nab, nb)} = {nab / nb:.4f}")
print("  A&B for A=first=6, B=sum>=9:", [w for w in dice if w[0] == 6 and sum(w) >= 9])
print("  P(A^c|B) =", 1 - F(4, 10), "=", float(1 - F(4, 10)))
bits = ["".join(b) for b in product("01", repeat=3)]
B3 = [b for b in bits if "1" in b]; A3 = [b for b in B3 if b[0] == "1"]
print("  3 bits: |at least one 1| =", len(B3), " first bit 1 among them =", len(A3), "->", F(len(A3), len(B3)), f"= {len(A3) / len(B3):.4f}")
po, pe, pb = 0.05, 0.03, 0.01
pf = po + pe - pb
print(f"  chip: P(fail) = {pf:.2f}, P(overheat|fail) = {po / pf:.4f}, P(ESD|fail) = {pe / pf:.4f}, P(both|fail) = {pb / pf:.4f}, P(overheat|ESD) = {pb / pe:.4f}")

print("== 2 multiplication rule")
def lot(N, D, k):
    fac = [F(N - D - i, N - i) for i in range(k)]
    rej = []; run = F(1)
    for i in range(k):
        rej.append(run * F(D, N - i)); run *= fac[i]
    return fac, rej, run
fac, rej, acc = lot(20, 3, 4)
print("  lot N=20 D=3 k=4 factors:", [str(f) for f in fac], " P(accept) =", acc, f"= {float(acc):.4f}", " C(17,4)/C(20,4) =", comb(17, 4), "/", comb(20, 4))
print("  reject at stage i:", [f"{float(r):.4f}" for r in rej], " sum + accept =", float(sum(rej) + acc))
print("  PIN 3 guesses: P(all fail) =", F(9999, 10000) * F(9998, 9999) * F(9997, 9998), " P(success) =", 1 - F(9997, 10000), "=", float(1 - F(9997, 10000)))
print(f"  links: 0.99*0.98*0.97 = {0.99 * 0.98 * 0.97:.6f}")

print("== 3 law of total probability (satellite link, weather)")
pri = [F(7, 10), F(2, 10), F(1, 10)]; los = [F(2, 100), F(1, 10), F(1, 2)]
joint = [p * l for p, l in zip(pri, los)]; PL = sum(joint)
print("  joint:", [float(j) for j in joint], " P(L) =", PL, "=", float(PL), " P(no loss) =", float(1 - PL))
for name, pr in [("rainy", [F(40, 100), F(35, 100), F(25, 100)]), ("dry", [F(90, 100), F(8, 100), F(2, 100)])]:
    j = [p * l for p, l in zip(pr, los)]; s = sum(j)
    print(f"  preset {name}: P(L) = {float(s):.4f}  posterior = {[round(float(x / s), 4) for x in j]}")
sup = [0.5, 0.3, 0.2]; drate = [0.01, 0.02, 0.05]
pd = sum(a * b for a, b in zip(sup, drate))
print(f"  suppliers: P(D) = {pd:.4f}, joint = {[round(a * b, 4) for a, b in zip(sup, drate)]}")
print(f"  BSC pi=0.2 eps=0.1: P(R=1) = {0.2 * 0.9 + 0.8 * 0.1:.2f}")

print("== 4 Bayes")
post = [j / PL for j in joint]
print("  P(state|L) =", [str(p) for p in post], [round(float(p), 4) for p in post])
postn = [p * (1 - l) / (1 - PL) for p, l in zip(pri, los)]
print("  P(state|no loss) =", [round(float(p), 4) for p in postn])
print("  suppliers P(.|D) =", [round(a * b / pd, 4) for a, b in zip(sup, drate)], " as fractions of 21:", [round(a * b / pd * 21, 4) for a, b in zip(sup, drate)])
print("  odds: LR =", los[2] / los[0], " prior odds =", pri[2] / pri[0], " posterior odds =", (los[2] / los[0]) * (pri[2] / pri[0]), "=", round(float((los[2] / los[0]) * (pri[2] / pri[0])), 4),
      " check", post[2] / post[0])

print("== 5 binary symmetric channel")
def bsc(pi, eps):
    p11 = pi * (1 - eps); p01 = (1 - pi) * eps; p10 = pi * eps; p00 = (1 - pi) * (1 - eps)
    return dict(P00=p00, P01=p01, P10=p10, P11=p11, R1=p11 + p01, S1R1=p11 / (p11 + p01), S0R0=p00 / (p00 + p10), S1R0=p10 / (p00 + p10))
for pi, eps in [(0.5, 0.1), (0.2, 0.1), (0.1, 0.2)]:
    print(f"  pi={pi} eps={eps}:", {k: round(v, 4) for k, v in bsc(pi, eps).items()})
print("  fractions: 0.18/0.26 =", F(18, 26), " 0.72/0.74 =", F(72, 74), " 0.08/0.26 =", F(8, 26))

print("== 6 MAP decisions")
def map_err(pi, eps):
    b = bsc(pi, eps)
    return min(b["P01"], b["P11"]) + min(b["P00"], b["P10"])
for pi, eps in [(0.1, 0.2), (0.2, 0.1), (0.05, 0.1), (0.5, 0.1)]:
    b = bsc(pi, eps)
    d1 = 1 if b["P11"] > b["P01"] else 0; d0 = 1 if b["P10"] > b["P00"] else 0
    print(f"  pi={pi} eps={eps}: decide after R=1 -> {d1}, after R=0 -> {d0}; P_e MAP = {map_err(pi, eps):.4f}, trust bit = {eps}, min(pi,eps,1-pi) = {min(pi, eps, 1 - pi)}")
print("  LR for R=1, eps=0.1: (1-eps)/eps =", round(0.9 / 0.1, 4), " threshold (1-pi)/pi: pi=0.2 ->", round(0.8 / 0.2, 4), " pi=0.05 ->", round(0.95 / 0.05, 4))
print("  pi=0.05 eps=0.1 P(S=1|R=1) =", round(bsc(0.05, 0.1)["S1R1"], 4))

print("== 7 tests and base rates (per 1000 chips)")
def screen(b, s, f, n=1000):
    tp, fn, fp, tn = n * b * s, n * b * (1 - s), n * (1 - b) * f, n * (1 - b) * (1 - f)
    return tp, fn, fp, tn, tp / (tp + fp), tn / (tn + fn), fn / (tn + fn), (tp + fp) / n
for b, s, f in [(0.02, 0.9, 0.05), (0.002, 0.9, 0.05), (0.2, 0.9, 0.05)]:
    tp, fn, fp, tn, ppv, npv, fnr_q, pal = screen(b, s, f)
    print(f"  b={b} s={s} f={f}: TP {tp:.1f} FN {fn:.1f} FP {fp:.1f} TN {tn:.1f}  P(D|alarm) = {ppv:.4f}  P(good|quiet) = {npv:.4f}  P(D|quiet) = {fnr_q:.5f}  P(alarm) = {pal:.4f}")
print("  fractions: 18/67 =", F(18, 67), round(18 / 67, 4), " 931/933 =", round(931 / 933, 4), " 2/933 =", round(2 / 933, 5))
tp2, fp2 = 1000 * 0.02 * 0.9 * 0.9, 1000 * 0.98 * 0.05 * 0.05
print(f"  second test (same test, independent given the state): {tp2:.2f}/({tp2:.2f}+{fp2:.2f}) = {tp2 / (tp2 + fp2):.4f}")

print("== 8 pitfalls")
print("  P(alarm|D) = 0.9, P(D|alarm) =", round(18 / 67, 4), " P(D)/P(alarm) =", round(0.02 / 0.067, 4), " 0.9 * that =", round(0.9 * 0.02 / 0.067, 4))
A_ = {"good": (19, 20), "bad": (48, 80)}; B_ = {"good": (72, 80), "bad": (11, 20)}
for nm, d in [("A", A_), ("B", B_)]:
    s = sum(v[0] for v in d.values()); n = sum(v[1] for v in d.values())
    print(f"  decoder {nm}: good {d['good'][0]}/{d['good'][1]} = {d['good'][0] / d['good'][1]:.2f}, bad {d['bad'][0]}/{d['bad'][1]} = {d['bad'][0] / d['bad'][1]:.2f}, overall {s}/{n} = {s / n:.2f}")
print("  A overall vs share w of good-channel packets: 0.6 + 0.35 w; w=0.2 ->", round(0.6 + 0.35 * 0.2, 4), " w=0.8 ->", round(0.6 + 0.35 * 0.8, 4), "; B with w=0.8 ->", round(0.55 + 0.35 * 0.8, 4))

print("== problems")
cB = [w for w in dice if sum(w) >= 10]
print("  P1 P(doubles | sum>=10):", sum(1 for w in cB if w[0] == w[1]), "/", len(cB), "=", round(2 / 6, 4))
print("  P2 lot 12, 2 defective, test 3:", F(10, 12) * F(9, 11) * F(8, 10), "=", round(float(F(10, 12) * F(9, 11) * F(8, 10)), 4), " C(10,3)/C(12,3) =", comb(10, 3), "/", comb(12, 3))
b = bsc(0.4, 0.05)
print(f"  P3 pi=0.4 eps=0.05: P(R=1) = {b['R1']:.4f}  (0.38 + 0.03)")
print(f"  P4 P(S=1|R=1) = {b['S1R1']:.4f} =", F(38, 41), f"  P(S=0|R=0) = {b['S0R0']:.4f} =", F(57, 59))
b = bsc(0.03, 0.05)
print(f"  P5 pi=0.03 eps=0.05: P11 = {b['P11']:.4f} P01 = {b['P01']:.4f} P(S=1|R=1) = {b['S1R1']:.4f}; MAP error = {map_err(0.03, 0.05):.4f}")
tp, fn, fp, tn, ppv, *_ = screen(0.001, 0.99, 0.01, n=1)
print(f"  P6 IDS: P(attack & alarm) = {tp:.5f}, P(normal & alarm) = {fp:.5f}, P(alarm) = {tp + fp:.5f}, P(attack|alarm) = {ppv:.4f}")
print("  P7: P(A&B) = 0.6*0.5 =", round(0.6 * 0.5, 2), " P(B|A) =", round(0.3 / 0.4, 4), " P(A&B^c) =", round(0.4 - 0.3, 2), " P(A|B^c) =", round(0.1 / 0.5, 4))

print("== exam")
print("  E1: P(lost) = 18/200 =", 18 / 200, " P(lost|wireless) = 12/80 =", 12 / 80, " P(wireless|lost) = 12/18 =", round(12 / 18, 4), " P(lost|wired) = 6/120 =", 6 / 120)
ps = {"a": 0.5, "b": 0.3, "c": 0.2}
pRb = {s: ps[s] * (0.9 if s == "b" else 0.05) for s in ps}; tot = sum(pRb.values())
print(f"  E2 ternary: P(R=b) = {tot:.4f}, posterior = {[(s, round(v / tot, 4)) for s, v in pRb.items()]}", " fractions:", F(54, 61), F(5, 61), F(2, 61))
b = bsc(0.05, 0.1)
print(f"  E3 eps=0.1, pi=0.05: P11 = {b['P11']:.4f}, P01 = {b['P01']:.4f}, P(S=1|R=1) = {b['S1R1']:.4f}; MAP error = {map_err(0.05, 0.1):.4f}; trust-bit error = 0.1")
tp, fp = 1000 * 0.02 * 0.9 * 0.95, 1000 * 0.98 * 0.05 * 0.02
print(f"  E4 two different tests: TP {tp:.2f}, FP {fp:.2f}, P(D|both) = {tp / (tp + fp):.4f}")
pG = comb(10, 1) * 0.01 * 0.99 ** 9; pB = comb(10, 1) * 0.2 * 0.8 ** 9
print(f"  E5: P(1 err|G) = {pG:.4f}, P(1 err|B) = {pB:.4f}, P(B|1 err) = {0.1 * pB / (0.1 * pB + 0.9 * pG):.4f}, numerators {0.1 * pB:.5f} {0.9 * pG:.5f}")
po_ = F(2, 98); lr = F(9, 10) / F(5, 100); pos = lr * po_
print("  E6: LR =", lr, " prior odds =", po_, "=", round(float(po_), 4), " posterior odds =", pos, "=", round(float(pos), 4), " P =", round(float(pos / (1 + pos)), 4))
fmax = (0.018 - 0.9 * 0.018) / (0.9 * 0.98)
print(f"  E6b: f <= {fmax:.7f}  ({fmax * 100:.3f}%)")

print("== intermediate values written in the text (sums, inputs, roundings)")
print("  weather priors:", [float(p) for p in pri], " rainy preset:", [0.4, 0.35, 0.25], " dry preset:", [0.9, 0.08, 0.02])
print("  sec 6 question: P(S=1|R=1) for pi=0.1, eps=0.2 rounded to 2 places =", round(bsc(0.1, 0.2)["S1R1"], 2), "; odds 25/7 rounded =", round(25 / 7, 2))
print("  P4: P(S=0,R=0) = 0.6*0.95 =", round(0.6 * 0.95, 4), " P(R=0) =", round(1 - 0.41, 4))
print("  P5: P(R=1) = 0.0285 + 0.0485 =", round(0.0285 + 0.0485, 4))
print("  P6: inputs 0.001 and 1 - 0.001 =", round(1 - 0.001, 4))
print("  E2: 0.5*0.05 =", round(0.5 * 0.05, 4), " 0.3*0.9 =", round(0.3 * 0.9, 4), " 0.2*0.05 =", round(0.2 * 0.05, 4))
print("  E3: 0.045 + 0.095 =", round(0.045 + 0.095, 4))
print("  E4: 17.1 + 0.98 =", round(17.1 + 0.98, 4))
print("  E6: 1 + 18/49 =", round(1 + 18 / 49, 4))
print("  sec 7: 1.8 + 49.9 =", round(1.8 + 49.9, 4))
# 검토 뒤 본문에 새로 쓴 값 / values added to the text after the review
print("== added after the learner review")
print("  sec 1: P(fail) = 0.05 + 0.03 - 0.01 =", round(0.05 + 0.03 - 0.01, 4), " P(overheat|fail) =", round(0.05 / 0.07, 4))
print("  sec 2: P(A2|A1) = 16/19 =", round(16 / 19, 4), " product =", F(17, 20) * F(16, 19) * F(15, 18) * F(14, 17), "= C(17,4)/C(20,4) =", F(comb(17, 4), comb(20, 4)), "~", round(28 / 57, 4))
print("  sec 3 suppliers: 0.5*0.01, 0.3*0.02, 0.2*0.05 =", round(0.5 * 0.01, 4), round(0.3 * 0.02, 4), round(0.2 * 0.05, 4))
print("  sec 4 ratio: 0.1*0.5 / (0.7*0.02) =", F(5, 100) / F(14, 1000), "~", round(0.05 / 0.014, 4), "; prior x likelihood:", round(0.7 * 0.02, 4), round(0.2 * 0.1, 4), round(0.1 * 0.5, 4))
print("  sec 5 ex 3: P(R=1) = 0.1*0.8 + 0.9*0.2 =", round(0.1 * 0.8 + 0.9 * 0.2, 4))
print("  sec 7 base rate 0.2%: per 10,000: 20*0.9 =", round(20 * 0.9, 4), " 9980*0.05 =", round(9980 * 0.05, 4), " 18/517 =", round(18 / 517, 4))
print("  sec 7 retest: 18*0.9 =", round(18 * 0.9, 4), " 49*0.05 =", round(49 * 0.05, 4), " 16.2/18.65 =", round(16.2 / 18.65, 4))
print("  sec 8: 0.95*0.2 + 0.60*0.8 =", round(0.95 * 0.2 + 0.60 * 0.8, 4))
print("  P7: P(B^c) = 1 - 0.5 =", 1 - 0.5)
print("  E6: 0.9*0.018 =", round(0.9 * 0.018, 6), " 0.018 - 0.0162 =", round(0.018 - 0.0162, 6), " 0.9*0.98 =", round(0.9 * 0.98, 4), " f <=", round(0.0018 / 0.882, 7))
for v, w in [(0.05 / 0.07, 0.7143), (28 / 57, 0.4912), (0.05 / 0.014, 3.5714), (18 / 517, 0.0348), (16.2 / 18.65, 0.8686), (0.0018 / 0.882, 0.0020408)]:
    assert abs(v - w) < 5e-5 or abs(round(v, 7) - w) < 5e-8, (v, w)
print("  added values OK")
