# 3장의 모든 숫자를 다시 계산한다 (independence, parity bit, conditional independence, hop tree, reliability, repetition code, 재전송)
# Recompute every number in chapter 3 (independence, parity bit, conditional independence, hop tree, reliability, repetition code, retransmission)
# 실행 / run: python3 tools/ch03_numbers.py   (numpy, scipy)
from itertools import product
from math import comb, log, ceil
from fractions import Fraction as F

dice = list(product(range(1, 7), repeat=2))
def P(ev): return F(sum(1 for w in dice if ev(w)), 36)

print("== 1 independence on the dice grid")
A_ev = {"first even": lambda w: w[0] % 2 == 0, "first=6": lambda w: w[0] == 6, "sum=7": lambda w: sum(w) == 7}
B_ev = {"second odd": lambda w: w[1] % 2 == 1, "doubles": lambda w: w[0] == w[1], "sum=7": lambda w: sum(w) == 7, "sum>=9": lambda w: sum(w) >= 9}
for an, a in A_ev.items():
    for bn, b in B_ev.items():
        pa, pb, pab = P(a), P(b), P(lambda w: a(w) and b(w))
        pac = (pa - pab) / (1 - pb) if pb < 1 else None
        print(f"  A={an:10s} B={bn:10s} P(A)={str(pa):5s} P(B)={str(pb):5s} P(AB)={str(pab):5s} P(A)P(B)={str(pa * pb):6s} indep={pab == pa * pb}"
              f"  P(A|B)={str(pab / pb):5s}={float(pab / pb):.4f}  P(A|Bc)={str(pac):5s}={float(pac):.4f}")
print("  first even & sum>=9: P(AB) =", F(6, 36), "=", round(6 / 36, 4), " P(A)P(B) =", F(1, 2) * F(10, 36), "=", round(5 / 36, 4), " P(A|B) =", F(6, 10))

print("== 2 pairwise vs mutual (two fair bits and their parity)")
par = [(a, b, a ^ b) for a in (0, 1) for b in (0, 1)]
def Pp(ev): return F(sum(1 for w in par if ev(w)), len(par))
for i, j in [(0, 1), (0, 2), (1, 2)]:
    print(f"  P(A{i + 1} & A{j + 1}) =", Pp(lambda w: w[i] == 1 and w[j] == 1), " product =", Pp(lambda w: w[i] == 1) * Pp(lambda w: w[j] == 1))
print("  P(A1 & A2 & A3) =", Pp(lambda w: all(w)), " product =", F(1, 8), "  P(A3 | A1 & A2) =", Pp(lambda w: all(w)) / Pp(lambda w: w[0] == 1 and w[1] == 1))
print("  outcomes:", ["".join(map(str, w)) for w in par])
print("  conditions for mutual independence of n events: 2^n - n - 1:", {n: 2 ** n - n - 1 for n in (2, 3, 4, 5)})

print("== 3 conditional independence (two sensors, common cause)")
def sensors(pf, d, f):
    p1 = pf * d + (1 - pf) * f
    p12 = pf * d * d + (1 - pf) * f * f
    return dict(P_S1=p1, P_S1S2=p12, prod=p1 * p1, P_S2_given_S1=p12 / p1, P_S2_given_notS1=(p1 - p12) / (1 - p1),
                P_F_S1=pf * d / p1, P_F_S1S2=pf * d * d / p12, P_F_S1_notS2=pf * d * (1 - d) / (pf * d * (1 - d) + (1 - pf) * f * (1 - f)))
for k, v in sensors(0.1, 0.9, 0.05).items(): print(f"  {k} = {v:.6f}")
print("  given F: 0.9*0.9 =", round(0.9 * 0.9, 4), " given N: 0.05*0.05 =", round(0.05 * 0.05, 4))
print("  pieces: 0.1*0.9 =", round(0.1 * 0.9, 4), " 0.9*0.05 =", round(0.9 * 0.05, 4), " 0.1*0.81 =", round(0.1 * 0.81, 4), " 0.9*0.0025 =", round(0.9 * 0.0025, 5),
      " F,S1,notS2:", round(0.1 * 0.9 * 0.1, 4), round(0.9 * 0.05 * 0.95, 5))

print("== 4 sequential experiment: a bit over n hops, each flips with eps")
for eps in [0.1, 0.05]:
    for n in range(1, 9):
        odd = sum(comb(n, k) * eps ** k * (1 - eps) ** (n - k) for k in range(1, n + 1, 2))
        print(f"  eps={eps} n={n}: P(wrong) = {odd:.6f}  formula (1-(1-2eps)^n)/2 = {(1 - (1 - 2 * eps) ** n) / 2:.6f}")
print("  n=3 eps=0.1 pieces: 3*eps*(1-eps)^2 =", round(3 * 0.1 * 0.81, 4), " eps^3 =", round(0.1 ** 3, 4), " leaf flip-keep-flip eps^2(1-eps) =", round(0.01 * 0.9, 4), " 0.8^3 =", round(0.8 ** 3, 4))
print("  n=2 eps=0.1: 2*eps*(1-eps) =", round(2 * 0.1 * 0.9, 4))

print("== 5 reliability of series and parallel systems (p each, independent)")
nets = {"series 3": lambda p: p ** 3, "parallel 3": lambda p: 1 - (1 - p) ** 3, "two series pairs in parallel": lambda p: 1 - (1 - p * p) ** 2,
        "two parallel pairs in series": lambda p: (1 - (1 - p) ** 2) ** 2}
for p in [0.9, 0.8, 0.95]:
    print(f"  p={p}:", {k: round(f(p), 6) for k, f in nets.items()})
print("  parallel units of p=0.9 for 0.9999: n =", next(n for n in range(1, 20) if 1 - 0.1 ** n >= 0.9999 - 1e-12), " 1-0.1^3 =", 1 - 0.1 ** 3, " 1-0.1^4 =", round(1 - 0.1 ** 4, 6))
print("  10 in series at 0.99:", round(0.99 ** 10, 4))
print("  1 - p^2 at 0.9 =", round(1 - 0.81, 4), " (1-p)^2 =", round(0.01, 4), " 0.19^2 =", round(0.19 ** 2, 4))

print("== 6 repetition code with majority decoding")
def rep(n, eps): return sum(comb(n, k) * eps ** k * (1 - eps) ** (n - k) for k in range(n // 2 + 1, n + 1))
for eps in [0.1, 0.01, 0.2, 0.05, 0.3, 0.5]:
    print(f"  eps={eps}: n=1 {rep(1, eps):.6g}  n=3 {rep(3, eps):.6g}  n=5 {rep(5, eps):.6g}  n=7 {rep(7, eps):.6g}")
print("  n=3 eps=0.1 pieces: 3*eps^2*(1-eps) =", round(3 * 0.01 * 0.9, 4), " eps^3 =", round(0.001, 4), " 3eps^2-2eps^3 =", round(3 * 0.01 - 2 * 0.001, 4))
print("  n=5 eps=0.1 pieces: 10eps^3(1-eps)^2 =", round(10 * 0.001 * 0.81, 6), " 5eps^4(1-eps) =", round(5 * 0.0001 * 0.9, 6), " eps^5 =", 0.1 ** 5)
print("  eps=0.01: n=3 pieces", round(3 * 0.0001 * 0.99, 8), 1e-6, " ratio 0.01/n3 =", round(0.01 / rep(3, 0.01), 2))
print("  TMR p=0.9: 3p^2-2p^3 =", round(3 * 0.81 - 2 * 0.729, 4))

print("== 7 'at least once' and retransmission")
for p in [0.7, 0.5, 0.9]:
    print(f"  p={p}:", [round(1 - (1 - p) ** n, 6) for n in range(1, 9)])
for p, r in [(0.7, 0.99), (0.7, 0.999), (0.7, 0.9999), (0.5, 0.999), (0.9, 0.999)]:
    x = log(1 - r) / log(1 - p)
    print(f"  p={p} target {r}: ln(1-r)/ln(1-p) = {x:.4f} -> n = {ceil(x - 1e-12)}, check 1-(1-p)^n = {1 - (1 - p) ** ceil(x - 1e-12):.6f}, n-1 gives {1 - (1 - p) ** (ceil(x - 1e-12) - 1):.6f}")
print("  geometric first success p=0.7:", [round(0.3 ** (k - 1) * 0.7, 4) for k in range(1, 7)])
print("  pitfall: 3*0.7 =", round(3 * 0.7, 2), "; p=0.01, n=10: exact", round(1 - 0.99 ** 10, 4), " vs n*p =", 0.1)

print("== 8 multi-hop route: hop-by-hop vs end-to-end retransmission")
def hop(q, h, m): return (1 - (1 - q) ** m) ** h
def e2e(q, h, m): return 1 - (1 - q ** h) ** m
for q, h, m in [(0.8, 5, 3), (0.8, 5, 1), (0.9, 5, 3), (0.8, 3, 3), (0.95, 8, 2)]:
    print(f"  q={q} h={h} m={m}: hop-by-hop {hop(q, h, m):.6f}  end-to-end {e2e(q, h, m):.6f}")
print("  q^h for q=0.8 h=5:", round(0.8 ** 5, 6), " 1-0.2^3 =", round(1 - 0.2 ** 3, 6), " 0.992^5 =", round(0.992 ** 5, 6), " (1-0.32768)^3 =", round((1 - 0.32768) ** 3, 6))
m_need = log(1 - hop(0.8, 5, 3)) / log(1 - 0.8 ** 5)
print(f"  end-to-end tries to match hop-by-hop {hop(0.8, 5, 3):.4f}: m >= {m_need:.3f} -> {ceil(m_need)}; e2e with that m: {e2e(0.8, 5, ceil(m_need)):.6f}")

print("== problems")
pe = F(sum(1 for w in dice if sum(w) % 2 == 0 and w[0] % 2 == 0), 36)
print("  P1 sum even & first even:", pe, " P(sum even) =", P(lambda w: sum(w) % 2 == 0), " product =", F(1, 4))
print("  P2: P(A or B) =", round(0.3 + 0.4 - 0.12, 4), " P(A & B^c) =", round(0.3 * 0.6, 4))
s4 = 0.95 ** 4
print(f"  P3: 0.95^4 = {s4:.8f} -> {s4:.4f}; two such chains in parallel: {1 - (1 - s4) ** 2:.4f}")
x = log(0.01) / log(0.4)
print(f"  P4: n >= {x:.4f} -> {ceil(x)}; 0.4^5 = {0.4 ** 5:.5f}, 0.4^6 = {0.4 ** 6:.6f}")
print(f"  P5: n=3 eps=0.05: {rep(3, 0.05):.6f}  pieces {3 * 0.0025 * 0.95:.6f} + {0.05 ** 3:.6f}")
print(f"  P6: two hops eps=0.05: {2 * 0.05 * 0.95:.4f}")
d = sensors(0.2, 0.8, 0.1)
print(f"  P7: P(S1) = {d['P_S1']:.4f}, P(S1S2) = {d['P_S1S2']:.4f} (0.2*0.64 = {0.2 * 0.64:.4f}, 0.8*0.01 = {0.8 * 0.01:.4f}), product = {d['prod']:.4f}")

print("== exam")
print("  E1: P(lost) = 30/500 =", 30 / 500, " P(lost|A) = 12/200 =", 12 / 200, " P(lost|B) = 18/300 =", 18 / 300, " P(A & lost) = 12/500 =", 12 / 500, " P(A)P(lost) =", round(0.4 * 0.06, 4))
w = {"111": F(1, 4), "100": F(1, 4), "010": F(1, 4), "001": F(1, 4)}
def Pw(ev): return sum(v for k, v in w.items() if ev(k))
print("  E2: P(A) =", Pw(lambda k: k[0] == "1"), " P(AB) =", Pw(lambda k: k[0] == "1" and k[1] == "1"), " P(ABC) =", Pw(lambda k: k == "111"), " P(A|B|C) =", Pw(lambda k: "1" in k),
      " incl-excl:", F(3, 2) - F(3, 4) + F(1, 4))
r_par = 1 - 0.2 * 0.2
print(f"  E3: parallel pair 1-0.2^2 = {r_par:.4f}; R = 0.95*{r_par:.2f}*0.99 = {0.95 * r_par * 0.99:.5f}")
print(f"  E4: eps=0.2: n=1 0.2, n=3 {rep(3, 0.2):.4f} (pieces {3 * 0.04 * 0.8:.4f} + {0.008:.4f}), n=5 {rep(5, 0.2):.5f} (pieces {10 * 0.008 * 0.64:.4f} + {5 * 0.0016 * 0.8:.4f} + {0.2 ** 5:.5f})")
pb = 0.1 * 0.3 ** 2; pg = 0.9 * 0.02 ** 2
print(f"  E5: P(bad & DD) = {pb:.5f}, P(good & DD) = {pg:.5f}, P(bad|DD) = {pb / (pb + pg):.4f}; P(D1) = {0.1 * 0.3 + 0.9 * 0.02:.4f}, P(D1)P(D2) = {(0.1 * 0.3 + 0.9 * 0.02) ** 2:.6f} vs P(D1D2) = {pb + pg:.5f}")
x = log(0.001) / log(0.4)
print(f"  E6: (a) 1-0.4^4 = {1 - 0.4 ** 4:.4f}; (b) n >= {x:.4f} -> {ceil(x)}, 0.4^7 = {0.4 ** 7:.6f}, 0.4^8 = {0.4 ** 8:.8f}; (c) (1-0.4^8)^3 = {(1 - 0.4 ** 8) ** 3:.6f}")

print("== intermediate values written in the text")
print("  sec 1 strip (A first even, B sum=7): |A&B^c| =", 18 - 3, "of |B^c| = 30 ->", F(15, 30), "; P(A^c&B) =", F(1, 2) * F(1, 6), " P(A&B^c) =", F(1, 2) * F(5, 6), " P(A^c&B^c) =", F(1, 2) * F(5, 6))
d3 = sensors(0.1, 0.9, 0.05)
print("  sec 3: P(S2|S1)/P(S2) =", round(d3["P_S2_given_S1"] / d3["P_S1"], 4), " 0.009 + 0.04275 =", round(0.009 + 0.04275, 5))
print("  P7 pieces: 0.2*0.8 =", round(0.2 * 0.8, 4), " 0.8*0.1 =", round(0.8 * 0.1, 4), " 0.24^2 =", round(0.24 ** 2, 4))
print("  P6 check: (1 - 0.9^2)/2 =", round((1 - 0.81) / 2, 4))
print("  sec 6: eps=0.01 n=5 ~", f"{rep(5, 0.01):.3e}", "; rates 1/3, 1/5")
print("  E5: 0.009 + 0.00036 =", round(0.009 + 0.00036, 5), "; P(D1) = 0.03 + 0.018 =", round(0.1 * 0.3 + 0.9 * 0.02, 4))
print("  sec 8: 1 - 0.303898 =", round(1 - 0.303898, 6), "; 0.4 * 0.06 =", round(0.4 * 0.06, 4))
print("  E6 (b): 0.4^7 > 0.001 is", 0.4 ** 7 > 0.001, "so 7 attempts are not enough")

print("== rounded values and inputs as written in the text")
print("  sec 3 (4 places):", {k: round(v, 4) for k, v in d3.items()}, " ratio:", round(d3["P_S2_given_S1"] / d3["P_S1"], 2))
print("  sec 6: eps^5 =", f"{0.1 ** 5:.5f}", " eps=0.01 n=5 =", f"{rep(5, 0.01):.2e}")
print("  sec 8 (4 places): e2e", round(e2e(0.8, 5, 3), 4), " (1-0.32768)^3", round((1 - 0.32768) ** 3, 4))
print("  P2: P(A&B) = 0.3*0.4 =", round(0.3 * 0.4, 4))
print("  E4: 0.2^2 =", round(0.2 ** 2, 4), " 0.2^4 =", round(0.2 ** 4, 4))
print("  inputs: E5 good-state defect rate 0.02, bad 0.3; sec 7 target 99.9% = 0.999")

# 검토 뒤 본문에 새로 쓴 값 / values added to the text after the learner review (2026-12-22)
print("== added after the learner review")
_v = {"P(B) sum>=9": 10 / 36, "A in B": 6 / 10, "A outside B": 12 / 26, "P(A)P(B)": 0.5 * 10 / 36,
      "0.135^2": 0.135 ** 2, "P(S2 & S1c)": 0.135 - 0.08325, "P(S2|S1c)": (0.135 - 0.08325) / 0.865, "ratio 0.6167/0.135": (0.08325 / 0.135) / 0.135,
      "0.1*0.9*0.1": 0.1 * 0.9 * 0.1, "3e^2 at .01": 3 * 0.01 ** 2, "10e^3 at .01": 10 * 0.01 ** 3,
      "route fail 1 try": 1 - 0.8 ** 5, "route fail 3 tries": (1 - 0.8 ** 5) ** 3, "0.4^7": 0.4 ** 7}
for k, v in _v.items():
    print(" ", k, "=", round(v, 7))
for v, w, d in [(_v["P(S2|S1c)"], 0.0598, 5e-5), (_v["ratio 0.6167/0.135"], 4.57, 5e-3), (_v["route fail 1 try"], 0.67232, 5e-6), (_v["route fail 3 tries"], 0.3039, 5e-5), (_v["0.4^7"], 0.0016384, 1e-10), (_v["0.135^2"], 0.018225, 1e-12)]:
    assert abs(v - w) < d, (v, w)
print("  added values OK")
