# 5장의 모든 숫자를 다시 계산한다 (expected value, running average, linearity, indicator, LOTUS, variance, binomial·geometric, AC·DC power)
# Recompute every number in chapter 5 (expected value, running average, linearity, indicators, LOTUS, variance, binomial and geometric, AC and DC power)
# 실행 / run: python3 tools/ch05_numbers.py   (numpy, scipy)
from itertools import product, permutations
from math import comb, factorial, sqrt, e
from fractions import Fraction as F
from scipy import stats

def r4(x):
    return round(float(x), 4)
def EV(pmf):  # pmf: {x: p}
    return sum(x * p for x, p in pmf.items())
def VAR(pmf):
    m = EV(pmf); return sum((x - m) ** 2 * p for x, p in pmf.items())

print("== 1 expected value = balance point")
die = {k: F(1, 6) for k in range(1, 7)}
print("  die E =", EV(die), "=", float(EV(die)))
p = 0.1
x3 = {k: comb(3, k) * p ** k * (1 - p) ** (3 - k) for k in range(4)}
print("  3-bit errors p=0.1: PMF", {k: r4(v) for k, v in x3.items()}, " E =", r4(EV(x3)))
delay = {1: F(7, 10), 2: F(2, 10), 10: F(1, 10)}
print("  delay {1,2,10} ms with 0.7,0.2,0.1: E =", float(EV(delay)), " terms 0.7, 0.4, 1.0")
b103 = {k: stats.binom.pmf(k, 10, 0.3) for k in range(11)}
print("  Bin(10,0.3) E =", r4(EV(b103)), "  two peaks {1: .5, 9: .5} E =", EV({1: 0.5, 9: 0.5}))
print("  torque at c: sum (x-c)p(x) = E - c; die with c=3:", float(EV(die)) - 3, " c=4:", float(EV(die)) - 4)

print("== 2 running average")
cnt = {0: 14, 1: 5, 2: 1}
print("  20 counts:", cnt, " average =", F(sum(k * v for k, v in cnt.items()), 20), "=", sum(k * v for k, v in cnt.items()) / 20)
print("  geometric p=0.25 mean =", 1 / 0.25)

print("== 3 linearity")
print("  two dice E[S] = 3.5 + 3.5 =", 3.5 + 3.5)
print("  sensor V = 0.01 T + 0.5, E[T] = 25: E[V] =", round(0.01 * 25 + 0.5, 4))
print("  die Y = 2X - 1: E[Y] =", 2 * 3.5 - 1)
pats = ["".join(b) for b in product("01", repeat=3)]
X = lambda s: int(s[0]) + int(s[1]); Y = lambda s: int(s[1]) + int(s[2])
print("  pebbles (X = errors in bits 1-2, Y = bits 2-3):", [(s, X(s), Y(s), X(s) + Y(s)) for s in pats])
print("  p=1/2: E[X] =", F(sum(X(s) for s in pats), 8), " E[Y] =", F(sum(Y(s) for s in pats), 8), " E[X+Y] =", F(sum(X(s) + Y(s) for s in pats), 8))
for pp in (0.1,):
    w = lambda s: pp ** s.count("1") * (1 - pp) ** (3 - s.count("1"))
    pm = {}
    for s in pats: pm[X(s) + Y(s)] = pm.get(X(s) + Y(s), 0) + w(s)
    print(f"  p={pp}: PMF of X+Y =", {k: r4(v) for k, v in sorted(pm.items())}, " E[X+Y] =", r4(EV(pm)), " E[X] =", r4(2 * pp), " 4p =", r4(4 * pp))
    pmX = {k: comb(2, k) * pp ** k * (1 - pp) ** (2 - k) for k in range(3)}
    print("    PMF of X =", {k: r4(v) for k, v in pmX.items()}, " sum of products check E[X+Y] =", r4(sum((X(s) + Y(s)) * w(s) for s in pats)))

print("== 4 indicators")
print("  12000 bits x 1e-5 =", round(12000 * 1e-5, 4))
D = [1, 0]
for m in range(2, 13): D.append((m - 1) * (D[-1] + D[-2]))
print("  derangements D_0..D_12:", D)
for n in (3, 4, 5, 10):
    pk = [comb(n, k) * D[n - k] / factorial(n) for k in range(n + 1)]
    print(f"  n={n}: P(N=k) =", [round(v, 4) for v in pk], " E[N] =", round(sum(k * v for k, v in enumerate(pk)), 6), " Var =", round(sum(k * k * v for k, v in enumerate(pk)) - 1, 6))
print("  n=10: P(N=0) = D_10/10! =", D[10], "/", factorial(10), "=", round(D[10] / factorial(10), 4), "  1/e =", round(1 / e, 4))
perm3 = list(permutations(range(3)))
print("  n=3 permutations and fixed points:", [(pp, sum(1 for i in range(3) if pp[i] == i)) for pp in perm3])
print("  empty slots m=8, k=10: 8*(7/8)^10 =", r4(8 * (7 / 8) ** 10), " (7/8)^10 =", r4((7 / 8) ** 10))
print("  bit strip n=8 p=0.1: E[X] = 8p =", round(8 * 0.1, 4), " indicator PMF: 0.9, 0.1")

print("== 5 LOTUS")
lv = [-3, -1, 1, 3]
for name, pr in [("equal", [0.25] * 4), ("inner", [0.1, 0.4, 0.4, 0.1])]:
    pm = dict(zip(lv, pr)); EVv = EV(pm)
    print(f"  PAM-4 {name}: E[V] = {r4(EVv)}  E[V^2] = {r4(sum(v * v * q for v, q in pm.items()))}  E[|V|] = {r4(sum(abs(v) * q for v, q in pm.items()))}  E[max(V,0)] = {r4(sum(max(v, 0) * q for v, q in pm.items()))}  g(E[V]) = 0")
print("  power ratio inner/equal = 2.6/5 =", round(2.6 / 5, 2))
print("  die E[X^2] =", sum(F(k * k, 6) for k in range(1, 7)), "=", r4(sum(F(k * k, 6) for k in range(1, 7))), " (E X)^2 =", 3.5 ** 2, " diff =", sum(F(k * k, 6) for k in range(1, 7)) - F(49, 4))
h = sum(F(1, k) for k in range(1, 7))
print("  die E[1/X] =", h, "/6 =", float(h), "/6 =", r4(h / 6), "  1/E[X] = 1/3.5 =", r4(1 / 3.5))

print("== 6 variance")
print("  die Var =", VAR(die), "=", r4(VAR(die)), " sd =", r4(sqrt(VAR(die))))
print("  3-bit p=0.1: E[X^2] =", r4(sum(k * k * v for k, v in x3.items())), " Var =", r4(VAR(x3)), " = 3*0.1*0.9 =", r4(3 * 0.1 * 0.9), " terms 0.243, 4*0.027 =", r4(4 * 0.027), ", 9*0.001 =", r4(9 * 0.001))
print("  ternary +-1, q=0.5: Var =", 0.5 * 1, " sd =", r4(sqrt(0.5)), "  2V: Var =", 4 * 0.5)
print("  figure default mu=3, d=2, q=0.5: Var = q d^2 =", 0.5 * 4, " sd =", r4(sqrt(2)))
print("  square strip, die: E[X^2] =", r4(F(91, 6)), " mu^2 =", 3.5 ** 2, " Var =", r4(F(35, 12)), " sum (x-mu)p =", sum((k - F(7, 2)) * F(1, 6) for k in range(1, 7)))
print("  die (x - mu) p(x):", [str((k - F(7, 2)) * F(1, 6)) for k in range(1, 7)])

print("== 7 binomial and geometric")
for n, pp in [(100, 0.01), (50, 0.2), (8, 0.1)]:
    print(f"  Bin({n},{pp}): E = {r4(n * pp)}  Var = {r4(n * pp * (1 - pp))}  sd = {r4(sqrt(n * pp * (1 - pp)))}")
for pp in (0.25, 0.4, 0.8, 0.5):
    print(f"  Geom({pp}) trials: E = {r4(1 / pp)}  E[X^2] = (2-p)/p^2 = {r4((2 - pp) / pp ** 2)}  Var = {r4((1 - pp) / pp ** 2)}  sd = {r4(sqrt((1 - pp) / pp ** 2))};  B&H failures: E = {r4((1 - pp) / pp)}")
print("  ARQ p=0.8: transmissions per delivered packet 1/p =", 1 / 0.8, " efficiency =", 0.8)
print("  max p(1-p) at p=1/2:", 0.25)
print("  scipy check geom(0.25):", [float(v) for v in stats.geom.stats(0.25, moments="mv")], " binom(100,0.01):", [r4(v) for v in stats.binom.stats(100, 0.01, moments="mv")])

print("== 8 AC + DC power")
for mu, s in [(2, 1), (0.5, 0.1)]:
    tot = mu * mu + s * s
    print(f"  mu={mu}, sigma={s}: P_DC = {r4(mu * mu)}  P_AC = {r4(s * s)}  E[V^2] = {r4(tot)}  RMS = {r4(sqrt(tot))}  AC fraction = {100 * s * s / tot:.2f}%")
lv2 = [v + 1 for v in lv]
print("  PAM-4 + 1 V: levels", lv2, " E[V^2] by LOTUS =", sum(v * v for v in lv2) / 4, " = 1 + 5")
noise = {-2: F(1, 16), -1: F(4, 16), 0: F(6, 16), 1: F(4, 16), 2: F(1, 16)}
print("  figure noise N in {-2..2}, probs 1,4,6,4,1 /16: E =", EV(noise), " Var =", VAR(noise))

print("== problems")
p1 = {0: 0.5, 1: 0.3, 2: 0.2}
print("  P1 E =", r4(EV(p1)), " E[X^2] =", r4(sum(x * x * q for x, q in p1.items())), " Var =", r4(VAR(p1)), " sd =", r4(sqrt(VAR(p1))))
print("  P2 Y = 3X - 2: E =", 3 * 4 - 2, " Var =", 9 * 2, " sd =", r4(sqrt(18)))
print("  P3 5 links x 0.9 =", 5 * 0.9)
print("  P4 die E[(X-3)^2] =", sum(F((k - 3) ** 2, 6) for k in range(1, 7)), "=", r4(sum(F((k - 3) ** 2, 6) for k in range(1, 7))), " squares:", [(k - 3) ** 2 for k in range(1, 7)])
print("  P4 check Var + (mu-3)^2 =", F(35, 12) + F(1, 4))
print("  P5 Bin(50,0.2): E = 10, Var = 8, sd =", r4(sqrt(8)))
print("  P6 Geom(0.4): E =", 1 / 0.4, " Var =", r4(0.6 / 0.16), " sd =", r4(sqrt(0.6 / 0.16)))
print("  P7 E[V]=1.5, E[V^2]=3.25: Var =", 3.25 - 1.5 ** 2, " RMS =", r4(sqrt(3.25)))

print("== exam")
d2 = {1: 0.7, 2: 0.2, 10: 0.1}
print("  E1 delay: E =", r4(EV(d2)), " E[D^2] =", r4(sum(x * x * q for x, q in d2.items())), " Var =", r4(VAR(d2)), " sd =", r4(sqrt(VAR(d2))))
print("  E2 20 devices, 10 channels: idle 10*0.9^20 =", r4(10 * 0.9 ** 20), " single 20*0.9^19 =", r4(20 * 0.9 ** 19), " collided =", r4(10 - 10 * 0.9 ** 20 - 20 * 0.9 ** 19), " 0.9^19 =", r4(0.9 ** 19), " 0.9^20 =", r4(0.9 ** 20))
adc = {k: F(1, 8) for k in range(8)}
print("  E3 E[X^2] = (0+1+4+...+49)/8 =", sum(k * k for k in range(8)), "/8 =", sum(k * k for k in range(8)) / 8, " minus 3.5^2 =", sum(k * k for k in range(8)) / 8 - 12.25)
print("  E3 DUnif{0..7}: E =", float(EV(adc)), " Var =", VAR(adc), "=", float(VAR(adc)), " (m^2-1)/12 =", (64 - 1) / 12, ";  V = 0.25 X: E =", 0.25 * 3.5, " Var =", 0.0625 * 5.25, " sd =", r4(sqrt(0.0625 * 5.25)))
t = {1: 0.5, 2: 0.25, 3: 0.25}
print("  E4 T=min(X,3), p=0.5: PMF", t, " E =", EV(t), " tail sum =", 1 + 0.5 + 0.25, " E[T^2] =", sum(x * x * q for x, q in t.items()), " Var =", VAR(t))
print("  E5 fixed points: E[N^2] = 1 + n(n-1)/(n(n-1)) = 2, Var = 1 (n >= 2)")
print("  E6 E[V^2] = mu^2 + 5 = 9: mu = +-", sqrt(9 - 5), " RMS =", sqrt(9), " AC RMS = sqrt(5) =", r4(sqrt(5)))

# 검토 뒤 본문에 새로 쓴 값 / values added to the text after the learner review (2026-12-22)
print("== added after the learner review")
_v = {"0.9^20": 0.9 ** 20, "P(K=1) = 20*0.1*0.9^19": 20 * 0.1 * 0.9 ** 19, "sqrt(0.26)": 0.26 ** 0.5, "0.01/0.26": 0.01 / 0.26}
for k, v in _v.items():
    print(" ", k, "=", round(v, 6))
for _p in (0.25, 0.4, 0.8):
    assert abs(_p + (1 - _p) * (1 + 2 / _p) - (2 - _p) / _p) < 1e-12   # p E[X²] = (2 − p)/p
assert abs((2 - 0.25) / 0.25 ** 2 - 28) < 1e-12
for v, w, d in [(_v["0.9^20"], 0.12158, 5e-6), (_v["P(K=1) = 20*0.1*0.9^19"], 0.27017, 5e-6), (_v["sqrt(0.26)"], 0.5099, 5e-5), (_v["0.01/0.26"], 0.0385, 5e-5)]:
    assert abs(v - w) < d, (v, w)
print("  added values OK")
