# 4장의 모든 숫자를 다시 계산한다 (random variable, PMF·CDF, Bernoulli·binomial, Galton board, geometric, hypergeometric, discrete uniform)
# Recompute every number in chapter 4 (random variables, PMF and CDF, Bernoulli and binomial, Galton board, geometric, hypergeometric, discrete uniform)
# 실행 / run: python3 tools/ch04_numbers.py   (numpy, scipy)
from itertools import product
from math import comb, log, ceil
from fractions import Fraction as F
from scipy import stats

def r4(x):
    return round(float(x), 4)

print("== 1 random variable on 3-bit error patterns, p = 0.1")
p = 0.1
pats = ["".join(b) for b in product("01", repeat=3)]
w = {s: (p ** s.count("1")) * ((1 - p) ** (3 - s.count("1"))) for s in pats}
print("  P(omega) by number of errors:", {k: round(p ** k * (1 - p) ** (3 - k), 4) for k in range(4)})
X = {s: s.count("1") for s in pats}
D = {s: s.count("1") % 2 for s in pats}
L = {s: (s.index("1") + 1 if "1" in s else 0) for s in pats}
for name, f in [("X errors", X), ("D parity", D), ("L first error", L)]:
    vals = sorted(set(f.values()))
    print(f"  {name}:", {v: [s for s in pats if f[s] == v] for v in vals})
    print(f"    PMF:", {v: r4(sum(w[s] for s in pats if f[s] == v)) for v in vals})
print("  P(D=1) = 0.243 + 0.001 =", r4(0.243 + 0.001))

print("== 2 sum of two dice: PMF and CDF")
dice = list(product(range(1, 7), repeat=2))
pm = {s: F(sum(1 for d in dice if sum(d) == s), 36) for s in range(2, 13)}
cdf = {}; acc = F(0)
for s in range(2, 13):
    acc += pm[s]; cdf[s] = acc
print("  PMF *36:", {s: int(pm[s] * 36) for s in pm})
print("  CDF *36:", {s: int(cdf[s] * 36) for s in cdf})
print("  F(7) =", cdf[7], "=", r4(cdf[7]), "  P(S<=3) =", cdf[3] * 36, "/36")
print("  P(4<=S<=9) = F(9)-F(3) =", cdf[9] * 36, "/36 -", cdf[3] * 36, "/36 =", (cdf[9] - cdf[3]) * 36, "/36 =", cdf[9] - cdf[3], "=", r4(cdf[9] - cdf[3]))
print("  P(S>10) = 1-F(10) =", (1 - cdf[10]) * 36, "/36 =", r4(1 - cdf[10]), "  F(10)*36 =", cdf[10] * 36)

print("== 3 binomial")
def bpmf(k, n, p): return comb(n, k) * p ** k * (1 - p) ** (n - k)
print("  n=8 p=0.1: P0..P3 =", [r4(bpmf(k, 8, 0.1)) for k in range(4)], " P(X>=1) =", r4(1 - bpmf(0, 8, 0.1)))
print("  one pattern n=8 k=2 p=0.1: p^2 (1-p)^6 =", round(0.1 ** 2 * 0.9 ** 6, 6), " C(8,2) =", comb(8, 2), " product =", r4(28 * 0.1 ** 2 * 0.9 ** 6))
b100 = [bpmf(k, 100, 0.01) for k in range(4)]
print("  n=100 p=0.01: P0..P3 =", [r4(v) for v in b100], " P(X<=1) =", r4(b100[0] + b100[1]), " P(X<=2) =", r4(sum(b100[:3])),
      " PER t=1:", r4(1 - b100[0] - b100[1]), " t=2:", r4(1 - sum(b100[:3])))
h7 = 0.99 ** 7 + 7 * 0.01 * 0.99 ** 6
print("  Hamming(7,4) p=0.01: P(X<=1) =", round(h7, 5), " block error =", round(1 - h7, 5), "  uncoded 4 bits 1-0.99^4 =", r4(1 - 0.99 ** 4))
print("  scipy check n=100: ", r4(stats.binom.pmf(0, 100, 0.01)), r4(stats.binom.cdf(2, 100, 0.01)))
print("  uncoded / Hamming failure ratio =", round((1 - 0.99 ** 4) / (1 - h7), 1))
print("  n=20 p=0.1 (figure default): P0 =", r4(bpmf(0, 20, 0.1)), " P(X<=2) =", r4(sum(bpmf(k, 20, 0.1) for k in range(3))), " P(X>2) =", r4(1 - sum(bpmf(k, 20, 0.1) for k in range(3))))

print("== 4 Galton board")
print("  n=6 p=1/2: paths 2^6 =", 2 ** 6, " C(6,3) =", comb(6, 3), " P(3) =", F(comb(6, 3), 64), "=", comb(6, 3) / 64, " P(0) =", 1 / 64)
print("  n=10 p=1/2: P(5) =", comb(10, 5), "/1024 =", comb(10, 5) / 1024, " P(4..6) =", comb(10, 4) + comb(10, 5) + comb(10, 6), "/1024 =", (comb(10, 4) + comb(10, 5) + comb(10, 6)) / 1024)
print("  n=6 p=0.7: PMF =", [round(bpmf(k, 6, 0.7), 4) for k in range(7)], " mode =", max(range(7), key=lambda k: bpmf(k, 6, 0.7)), " floor((n+1)p) =", int(7 * 0.7))
print("  n=10 row: ", [comb(10, k) for k in range(11)])

print("== 5 geometric (trials to first success)")
def gpmf(k, p): return (1 - p) ** (k - 1) * p
print("  p=0.8: P1..P3 =", [round(gpmf(k, 0.8), 4) for k in (1, 2, 3)], " P(X>3) = 0.2^3 =", round(0.2 ** 3, 4))
print("  p=0.3: P(X<=3) = 1-0.7^3 =", round(1 - 0.7 ** 3, 4), " P(X>5) = 0.7^5 =", round(0.7 ** 5, 5), " FFFS = 0.7^3*0.3 =", round(0.7 ** 3 * 0.3, 4))
print("  p=0.3: PMF 1..6 =", [r4(gpmf(k, 0.3)) for k in range(1, 7)])
print("  ARQ p=0.6, limit 4: P(lost) = 0.4^4 =", round(0.4 ** 4, 4), "; after 2 failures P(remaining 2 fail) = 0.4^2 =", round(0.4 ** 2, 4))
print("  memoryless p=0.3: P(X>5 | X>2) =", round(0.7 ** 5 / 0.7 ** 2, 4), "= P(X>3) =", round(0.7 ** 3, 4))
print("  scipy geom (trials) pmf(3, 0.3) =", r4(stats.geom.pmf(3, 0.3)), "  B&H failures Y = X-1: P(Y=2) =", r4(0.7 ** 2 * 0.3))

print("== 6 hypergeometric")
def hpmf(k, N, K, n): return comb(K, k) * comb(N - K, n - k) / comb(N, n)
h = [hpmf(k, 50, 5, 10) for k in range(6)]
print("  N=50 K=5 n=10: PMF =", [r4(v) for v in h], " P(X>=2) =", r4(1 - h[0] - h[1]))
print("  C(45,10) =", comb(45, 10), " C(50,10) =", comb(50, 10))
print("  N=50 K=1 n=10: P(0) =", F(comb(49, 10), comb(50, 10)), "=", hpmf(0, 50, 1, 10))
print("  cards N=52 K=4 n=5: P(2) =", r4(hpmf(2, 52, 4, 5)), " C(4,2)C(48,3) =", comb(4, 2) * comb(48, 3), " C(52,5) =", comb(52, 5))
print("  N=50 K=5 n=10 accept c=1: P(X<=1) =", r4(h[0] + h[1]))
print("  scipy hypergeom.pmf(0, M=50, n=5, N=10) =", r4(stats.hypergeom.pmf(0, 50, 5, 10)))

print("== 7 discrete uniform")
print("  die P(X>=5) =", F(2, 6), " m=8 P(X<=3) =", F(3, 8), "=", 3 / 8, " P(X=Y) =", F(8, 64), "=", 8 / 64)
print("  m=8 P(max<=4) =", F(16, 64), "  8-bit code P(>=200) =", 256 - 200, "/256 =", (256 - 200) / 256)
print("  3 devices m=8 all different =", 8 * 7 * 6, "/512 =", 8 * 7 * 6 / 512)
print("  m=8: P(X+Y=9) =", F(8, 64), "  P(|X-Y|<=1) =", F(8 + 2 * 7, 64), "=", (8 + 14) / 64)

print("== 8 binomial vs hypergeometric (n=10, p=0.1)")
b0 = bpmf(0, 10, 0.1)
for N in (20, 50, 100, 200, 500, 1000, 2000, 5000):
    K = N // 10
    hp = [hpmf(k, N, K, 10) for k in range(11)]
    bp = [bpmf(k, 10, 0.1) for k in range(11)]
    md = max(abs(a - b) for a, b in zip(hp, bp))
    print(f"  N={N} K={K}: HG P0 = {hp[0]:.4f}  Bin P0 = {b0:.4f}  max|diff| = {md:.4f}  (N-n)/(N-1) = {(N - 10) / (N - 1):.4f}  n/N = {10 / N:.3f}")
print("  40/49 =", r4(40 / 49), " 490/499 =", r4(490 / 499), " 4990/4999 =", r4(4990 / 4999))

print("== problems")
print("  P1 Bin(4,0.2):", [r4(bpmf(k, 4, 0.2)) for k in range(5)], " P(X>=2) =", r4(1 - bpmf(0, 4, 0.2) - bpmf(1, 4, 0.2)))
Fp = [0.2, 0.5, 0.9, 1.0]
print("  P2 PMF from CDF:", [round(Fp[0], 2)] + [round(Fp[i] - Fp[i - 1], 2) for i in range(1, 4)], " P(1<=X<=2) =", round(Fp[2] - Fp[0], 2), " P(X>1) =", round(1 - Fp[1], 2))
print("  P3 C(20,2) =", comb(20, 2), " C(16,2) =", comb(16, 2))
print("  P3 Bin(20,0.1):", [r4(bpmf(k, 20, 0.1)) for k in range(3)], " P(X<=2) =", r4(sum(bpmf(k, 20, 0.1) for k in range(3))))
print("  P4 geom p=0.25: P(X>4) = 0.75^4 =", r4(0.75 ** 4), " P(X=3) =", 0.75 ** 2 * 0.25)
print("  P5 N=20 K=4 n=3: C(16,3) =", comb(16, 3), " C(20,3) =", comb(20, 3), " P0 =", r4(comb(16, 3) / comb(20, 3)), " P1 =", 4 * comb(16, 2), "/1140 =", r4(4 * comb(16, 2) / comb(20, 3)))
print("  P6 6-bit ID: P(>=48) =", F(16, 64), " multiple of 8:", F(8, 64))
print("  P7 memoryless p=0.2: 1-0.8^2 =", round(1 - 0.8 ** 2, 4))

print("== exam")
print("  E1 c =", F(1, 10), " P(X>=3) =", F(3 + 4, 10), " F(2) =", F(3, 10))
rep5 = sum(bpmf(k, 5, 0.1) for k in (3, 4, 5)); rep3 = sum(bpmf(k, 3, 0.1) for k in (2, 3))
print("  E2 repetition p=0.1: 3-fold P(X>=2) =", round(rep3, 5), " 5-fold P(X>=3) =", round(rep5, 5), " terms:", [round(bpmf(k, 5, 0.1), 5) for k in (3, 4, 5)])
print("  E3 0.2^L <= 1e-4: L =", ceil(log(1e-4) / log(0.2)), " 0.2^5 =", 0.2 ** 5, " 0.2^6 =", round(0.2 ** 6, 7), " log ratio =", round(log(1e-4) / log(0.2), 3))
e4 = [hpmf(k, 100, 8, 5) for k in range(6)]
print("  E4 N=100 K=8 n=5: P0 =", r4(e4[0]), " P1 =", r4(e4[1]), " P(X<=1) =", r4(e4[0] + e4[1]), " C(92,5) =", comb(92, 5), " C(100,5) =", comb(100, 5))
print("  E4 binomial check 0.92^5 =", r4(0.92 ** 5))
print("  E5 m=8 max: P(M<=k) = (k/8)^2; P(M=k) = (2k-1)/64:", [F(2 * k - 1, 64) for k in range(1, 9)], " P(M=8) =", 15 / 64, " P(M<=4) =", F(16, 64))
e6h = hpmf(0, 1000, 20, 50); e6b = 0.98 ** 50
print("  E6 N=1000 K=20 n=50: HG P0 =", r4(e6h), " Bin P0 = 0.98^50 =", r4(e6b), " diff =", r4(e6b - e6h), " (N-n)/(N-1) =", r4(950 / 999))

# 검토 뒤 본문에 새로 쓴 값 / values added to the text after the learner review (2026-12-22)
from math import comb as _c
print("== added after the learner review")
_v = {
    "pattern 0.1^2*0.9^6": 0.1 ** 2 * 0.9 ** 6,
    "28 * pattern": 28 * 0.1 ** 2 * 0.9 ** 6,
    "Bin(100,.01) P0": 0.99 ** 100, "P1": 100 * 0.01 * 0.99 ** 99, "P(X<=1)": 0.99 ** 100 + 100 * 0.01 * 0.99 ** 99,
    "Hamming P(X<=1)": 0.99 ** 7 + 7 * 0.01 * 0.99 ** 6, "uncoded 1-0.99^4": 1 - 0.99 ** 4,
    "Bin(6,.7) P3": _c(6, 3) * 0.7 ** 3 * 0.3 ** 3,
    "P3 terms": (0.9 ** 20, 20 * 0.1 * 0.9 ** 19, 190 * 0.01 * 0.9 ** 18), "P3 sum": 0.9 ** 20 + 20 * 0.1 * 0.9 ** 19 + 190 * 0.01 * 0.9 ** 18,
    "C(92,4)": _c(92, 4), "E4 P(X=1)": 8 * _c(92, 4) / _c(100, 5), "E4 P(X<=1)": (_c(92, 5) + 8 * _c(92, 4)) / _c(100, 5),
    "8^3": 8 ** 3,
}
for k, v in _v.items():
    print(" ", k, "=", [round(x, 6) for x in v] if isinstance(v, tuple) else (round(v, 6) if isinstance(v, float) else v))
for v, w, d in [(_v["pattern 0.1^2*0.9^6"], 0.005314, 5e-7), (_v["28 * pattern"], 0.1488, 5e-5), (_v["P(X<=1)"], 0.7358, 5e-5), (_v["Hamming P(X<=1)"], 0.99797, 5e-6),
                (1 - _v["Hamming P(X<=1)"], 0.00203, 5e-6), (_v["uncoded 1-0.99^4"], 0.0394, 5e-5), (_v["Bin(6,.7) P3"], 0.1852, 5e-5), (_v["P3 sum"], 0.6769, 5e-5),
                (_v["E4 P(X=1)"], 0.2969, 5e-5), (_v["E4 P(X<=1)"], 0.9501, 5e-5)]:
    assert abs(v - w) < d, (v, w)
assert _v["C(92,4)"] == 2794155
print("  added values OK")
