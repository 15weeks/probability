# 10장의 모든 숫자를 다시 계산한다 (joint PMF·PDF, marginal, conditional, independence, 2D LOTUS, bit와 수신 신호)
# Recompute every number in chapter 10 (joint PMF/PDF, marginals, conditionals, independence, 2D LOTUS, the bit and the received signal)
# 실행 / run: python3 tools/ch10_numbers.py   (numpy, scipy)
from fractions import Fraction as F
from itertools import product
from math import log, exp, sqrt, asin, pi, isclose
import numpy as np
from scipy import stats, integrate

Q = stats.norm.sf
Phi = stats.norm.cdf
r4 = lambda v: f"{v:.4f}"

# ---------- §1 channel: 보낸 bit X, 2 bit quantizer 수준 Y / sent bit X, 2-bit quantizer level Y ----------
# bit 0 → −1, bit 1 → +1, R = s + N, N ~ N(0, σ²); Y = 0 (r < −1), 1 (−1 ≤ r < 0), 2 (0 ≤ r < 1), 3 (r ≥ 1)
EDGES = [-np.inf, -1.0, 0.0, 1.0, np.inf]
def chan(sig, p):
    rows = []
    for x, prior in [(0, 1 - p), (1, p)]:
        s = 2 * x - 1
        rows.append([prior * (Phi((EDGES[y + 1] - s) / sig) - Phi((EDGES[y] - s) / sig)) for y in range(4)])
    return np.array(rows)

print("== 1 channel table, sigma = 1, p = 1/2")
J = chan(1.0, 0.5)
print("  P(Y=y | X=1) =", [r4(v) for v in J[1] / 0.5], " (Phi(-2), Phi(-1)-Phi(-2), 0.5-Phi(-1), 0.5)")
print("  row X=0:", [r4(v) for v in J[0]], " row X=1:", [r4(v) for v in J[1]], " total =", r4(J.sum()))
print("  exact-ish: p(0,1) =", f"{J[0,1]:.5f}", " p(0,2) =", f"{J[0,2]:.5f}", " p(0,3) =", f"{J[0,3]:.5f}")
wrong = J[0, 2] + J[0, 3] + J[1, 0] + J[1, 1]
print("  P(hard decision wrong) =", r4(wrong), " Q(1) =", r4(Q(1)))
print("  P(Y in {0,3}) =", r4(J[:, 0].sum() + J[:, 3].sum()), " P(confident and wrong) =", r4(J[0, 3] + J[1, 0]), " = Phi(-2) =", r4(Phi(-2)))
print("  P(Y=3) =", r4(J[:, 3].sum()), " P(Y>=2) =", r4(J[:, 2:].sum()), " P(X=1) =", r4(J[1].sum()))
print("  Eb/N0 at sigma=1 (Eb=1, N0=2 sigma^2):", 1 / (2 * 1.0 ** 2), " Q(sqrt(2Eb/N0)) =", r4(Q(sqrt(2 * 0.5))))

print("== 2 marginals")
dice = list(product(range(1, 7), repeat=2))
Pmm = {}
for a, b in dice:
    k = (min(a, b), max(a, b)); Pmm[k] = Pmm.get(k, F(0)) + F(1, 36)
pmin = [sum(v for (x, y), v in Pmm.items() if x == k) for k in range(1, 7)]
pmax = [sum(v for (x, y), v in Pmm.items() if y == k) for k in range(1, 7)]
print("  min marginal (x36):", [int(v * 36) for v in pmin], " max marginal (x36):", [int(v * 36) for v in pmax])
print("  P(max=4) =", pmax[3], "=", r4(float(pmax[3])), " cells (1,4),(2,4),(3,4),(4,4):", [Pmm.get((x, 4), 0) * 36 for x in range(1, 5)])
print("  P(min=4) =", pmin[3], " E[min] =", sum((k + 1) * v for k, v in enumerate(pmin)), "=", r4(float(sum((k + 1) * v for k, v in enumerate(pmin)))),
      " E[max] =", sum((k + 1) * v for k, v in enumerate(pmax)), "=", r4(float(sum((k + 1) * v for k, v in enumerate(pmax)))))
print("  channel P(Y=y), sigma=1, p=1/2:", [r4(v) for v in J.sum(axis=0)])
J2 = chan(1.0, 0.2)
print("  channel p=0.2: P(Y=3) = 0.8*Phi(-2) + 0.2*0.5 =", r4(J2[:, 3].sum()), " parts:", r4(J2[0, 3]), r4(J2[1, 3]))
print("  channel p=0.2: P(Y=y):", [r4(v) for v in J2.sum(axis=0)])

print("== 3 conditionals")
pY = J.sum(axis=0)
print("  P(X=1 | Y=y), p=1/2:", [r4(v) for v in J[1] / pY])
print("  column Y=2: cells", r4(J[0, 2]), r4(J[1, 2]), " sum", r4(pY[2]), " conditional", r4(J[0, 2] / pY[2]), r4(J[1, 2] / pY[2]))
pY2 = J2.sum(axis=0)
print("  P(X=1 | Y=y), p=0.2:", [r4(v) for v in J2[1] / pY2])
print("  p=0.2, Y=2: numerator", r4(J2[1, 2]), " other", r4(J2[0, 2]))
row2 = [Pmm.get((2, y), 0) for y in range(1, 7)]
s2 = sum(row2)
print("  dice: P(max=y | min=2), y=1..6:", [v / s2 for v in row2], " P(min=2) =", s2, " E[max|min=2] =", sum((y + 1) * v / s2 for y, v in enumerate(row2)),
      "=", r4(float(sum((y + 1) * v / s2 for y, v in enumerate(row2)))))
print("  dice: P(min=2 | max=4) =", Pmm[(2, 4)] / pmax[3])

print("== 4 independence")
# 첫째 주사위와 합의 홀짝 / first die and parity of the sum
par = {}
for a, b in dice:
    k = (a, (a + b) % 2); par[k] = par.get(k, F(0)) + F(1, 36)
print("  first die & parity:", all(par[(a, e)] == F(1, 6) * F(1, 2) for a in range(1, 7) for e in (0, 1)), " each cell", par[(1, 0)])
print("  min&max: p(1,1) =", Pmm[(1, 1)], " p_X(1)p_Y(1) =", pmin[0] * pmax[0], " p(6,1) = 0 vs", pmin[5] * pmax[0])
fs = {}
for a, b in dice:
    k = (a, a + b); fs[k] = fs.get(k, F(0)) + F(1, 36)
psum2 = sum(v for (a, s), v in fs.items() if s == 2)
print("  first&sum: p(1,2) =", fs[(1, 2)], " product", F(1, 6) * psum2)
# channel: p(0,3) vs product
print("  channel: p(0,3) =", r4(J[0, 3]), " p_X(0) p_Y(3) =", r4(0.5 * pY[3]), " max |joint - product| =", r4(np.abs(J - np.outer(J.sum(axis=1), pY)).max()))
# XOR: two bits / one-time pad
x1x2 = {}
for b1, b2 in product((0, 1), repeat=2):
    k = (b1, b1 ^ b2); x1x2[k] = x1x2.get(k, F(0)) + F(1, 4)
print("  XOR: P(X1=a, X1^X2=c):", x1x2, " all 1/4 = 1/2*1/2:", all(v == F(1, 4) for v in x1x2.values()))
# 2x2 link failures / link failures
a, b, c = 0.1, 0.2, 0.08
print("  links independent table: ok-ok", round(0.9 * 0.8, 2), "ok-fail", round(0.9 * 0.2, 2), "fail-ok", round(0.1 * 0.8, 2), "fail-fail", round(a * b, 2))
print("  links common cause: ok-ok", round(1 - a - b + c, 2), "ok-fail", round(b - c, 2), "fail-ok", round(a - c, 2), "fail-fail", c, " P(B fail | A fail) =", round(c / a, 2),
      " ratio", round(c / (a * b), 2), " P(at least one works):", round(1 - a * b, 2), "vs", round(1 - c, 2))

print("== 5 joint PDFs")
# 삼각형: 두 도착 시각의 min X, max Y, f = 2 on 0 <= x <= y <= 1 / triangle: min X and max Y of two uniform arrival times
def Ftri(a, b):  # P(X <= a, Y <= b)
    a, b = min(max(a, 0), 1), min(max(b, 0), 1)
    return b * b if a >= b else 2 * a * b - a * a
print("  triangle volume:", 2 * 0.5, " P(Y<=0.5) =", Ftri(1, 0.5), " F(0.3,0.6) =", round(Ftri(0.3, 0.6), 4), " P(Y-X>1/2) =", 2 * 0.5 * 0.5 ** 2)
num = integrate.dblquad(lambda y, x: 2.0, 0, 0.3, lambda x: x, lambda x: 0.6)[0]
print("  check F(0.3,0.6) by dblquad:", round(num, 4))
# 지수 수명 X ~ Exp(1), Y ~ Exp(1/2) / exponential lifetimes
F11 = (1 - exp(-1)) * (1 - exp(-0.5))
print("  expo: F(1,1) =", r4(F11), " factors", r4(1 - exp(-1)), r4(1 - exp(-0.5)), " P(X<Y) =", F(1, 1) / (F(1, 1) + F(1, 2)))
print("  expo: P(min > 1) = e^-1.5 =", r4(exp(-1.5)), " F(2,2) =", r4((1 - exp(-2)) * (1 - exp(-1))))
# 신호 + noise: X ~ N(0,1), Y = X + N, N ~ N(0,1) / signal plus noise
rho = 1 / sqrt(2)
print("  signal+noise sigma_n=1: Var(Y) = 2, Cov = 1, rho =", r4(rho), " P(X>0,Y>0) = 1/4 + asin(rho)/(2pi) =", r4(0.25 + asin(rho) / (2 * pi)), "= 3/8:", isclose(0.25 + asin(rho) / (2 * pi), 3 / 8))
print("  P(sign agrees) =", r4(0.5 + asin(rho) / pi))
mvn = stats.multivariate_normal([0, 0], [[1, 1], [1, 2]])
print("  F(0,0) =", r4(mvn.cdf([0, 0])), " F(1,1) =", r4(mvn.cdf([1, 1])), " F(1,2) =", r4(mvn.cdf([1, 2])))
print("  peak f(0,0) = 1/(2 pi sqrt(det)) =", r4(1 / (2 * pi * sqrt(1 * 2 - 1))))

print("== 6 marginal and conditional densities")
print("  triangle f_X(0.4) = 2(1-0.4) =", round(2 * 0.6, 4), " f_{Y|X}(y|0.4) =", r4(2 / 1.2), "= 1/0.6 on [0.4,1], E[Y|X=0.4] =", (0.4 + 1) / 2)
print("  triangle f_Y(0.8) = 1.6, f_{X|Y} = 1/0.8 =", 1 / 0.8, " E[X|Y=0.8] =", 0.4, " P(X<0.2|Y=0.8) =", 0.2 / 0.8)
for y in [1.2, 2.0]:
    print(f"  signal+noise: X | Y={y} ~ N({y / 2}, 1/2): sd =", r4(sqrt(0.5)), " f_Y(y) =", r4(stats.norm.pdf(y, 0, sqrt(2))))
print("  P(X > 0 | Y = 1.2) =", r4(stats.norm.sf(0, 0.6, sqrt(0.5))))
print("  expo: f_{Y|X} = f_Y = 0.5 e^{-y/2}; E[Y|X=x] = 2")

print("== 7 2D LOTUS (min X, max Y of two dice)")
def E(g):
    return sum(v * g(x, y) for (x, y), v in Pmm.items())
EX, EY = E(lambda x, y: x), E(lambda x, y: y)
for name, g in [("XY", lambda x, y: x * y), ("Y-X", lambda x, y: y - x), ("X+Y", lambda x, y: x + y), ("(Y-X)^2", lambda x, y: (y - x) ** 2), ("1{Y-X>=3}", lambda x, y: 1 if y - x >= 3 else 0)]:
    v = E(g)
    print(f"  E[{name}] = {v} = {float(v):.4f}")
print("  E[X] =", EX, " E[Y] =", EY, " E[X]E[Y] =", EX * EY, "=", r4(float(EX * EY)), " Cov =", E(lambda x, y: x * y) - EX * EY, "=", r4(float(E(lambda x, y: x * y) - EX * EY)))
print("  (E[Y]-E[X])^2 =", (EY - EX) ** 2, "=", r4(float((EY - EX) ** 2)))
print("  counts of |d| for two dice:", {d: sum(1 for a, b in dice if abs(a - b) == d) for d in range(6)})
# 연속: 삼각형 / continuous: triangle
EXY = integrate.dblquad(lambda y, x: 2 * x * y, 0, 1, lambda x: x, lambda x: 1)[0]
Egap = integrate.dblquad(lambda y, x: 2 * (y - x), 0, 1, lambda x: x, lambda x: 1)[0]
Egap2 = integrate.dblquad(lambda y, x: 2 * (y - x) ** 2, 0, 1, lambda x: x, lambda x: 1)[0]
print("  triangle E[XY] =", round(EXY, 6), "(1/4)  E[Y-X] =", round(Egap, 6), "(1/3)  E[(Y-X)^2] =", round(Egap2, 6), "(1/6)  E[X]E[Y] = 2/9 =", r4(2 / 9), " Cov =", F(1, 4) - F(2, 9))
print("  iid U(0,1): E|U1-U2| = 1/3, E[max] = 2/3")

print("== 8 sent bit and received signal (R = 2X - 1 + N)")
def post(r, sig, p):
    return 1 / (1 + (1 - p) / p * exp(-2 * r / sig ** 2))
for r in [0.5, 1.0, 2.0]:
    print(f"  sigma=1 p=1/2: P(X=1 | R={r}) =", r4(post(r, 1, 0.5)))
def thr(sig, p):
    return sig ** 2 / 2 * log((1 - p) / p)
def pe(sig, p, t=None):
    t = thr(sig, p) if t is None else t
    return (1 - p) * Q((t + 1) / sig) + p * Q((1 - t) / sig)
print("  p=1/2: r* =", thr(1, 0.5), " Pe = Q(1) =", r4(pe(1, 0.5)))
print("  p=0.2: r* =", r4(thr(1, 0.2)), " Pe(MAP) =", r4(pe(1, 0.2)), " parts:", r4(0.8 * Q(1 + thr(1, 0.2))), r4(0.2 * Q(1 - thr(1, 0.2))), " Q(1.6931) =", r4(Q(1 + thr(1, 0.2))), " Q(0.3069) =", r4(Q(1 - thr(1, 0.2))))
print("  p=0.2 with threshold 0: Pe =", r4(pe(1, 0.2, 0.0)))
print("  p=0.2: P(X=1 | R=0.5) =", r4(post(0.5, 1, 0.2)), " P(X=1|R=1) =", r4(post(1, 1, 0.2)))
print("  sigma=0.5, p=1/2: Pe = Q(2) =", r4(pe(0.5, 0.5)))
print("  mixture f_R(0) at sigma=1,p=1/2 =", r4(0.5 * stats.norm.pdf(0, -1, 1) + 0.5 * stats.norm.pdf(0, 1, 1)))
print("  LLR slope 2/sigma^2 at sigma=1:", 2.0)

print("== problems")
# P1: erasure channel / binary erasure channel, P(X=1)=0.6, erasure 0.1
p1 = {(0, '0'): 0.4 * 0.9, (0, 'e'): 0.4 * 0.1, (1, 'e'): 0.6 * 0.1, (1, '1'): 0.6 * 0.9}
print("  P1 table:", {k: round(v, 2) for k, v in p1.items()}, " P(Y=e) =", round(p1[(0, 'e')] + p1[(1, 'e')], 2), " P(X=1|Y=e) =", round(p1[(1, 'e')] / (p1[(0, 'e')] + p1[(1, 'e')]), 4))
# P2: p(x,y) = c(x+y), x,y in {1,2,3}
tot = sum(x + y for x in range(1, 4) for y in range(1, 4))
c = F(1, tot)
print("  P2: c =", c, " p_X(x) =", [c * (3 * x + 6) for x in range(1, 4)], " P(X>Y) =", c * sum(x + y for x in range(1, 4) for y in range(1, 4) if x > y),
      " p(1,1) =", c * 2, " p_X(1)p_Y(1) =", (c * 9) ** 2, "=", r4(float((c * 9) ** 2)), " vs", r4(float(c * 2)))
# P3: P(min=2 | max=4) = 2/7
print("  P3: P(min=2|max=4) =", Pmm[(2, 4)] / pmax[3])
# P4: XOR independent pairwise but not mutually
print("  P4: P(X1=1, X2=1, Y=1) = 0 vs 1/8")
# P5: f = 6x on 0 <= x <= y <= 1
print("  P5: int =", integrate.dblquad(lambda x, y: 6 * x, 0, 1, lambda y: 0, lambda y: y)[0], " f_Y = 3y^2, f_X = 6x(1-x), E[X|Y=0.9] = 2/3*0.9 =", round(2 / 3 * 0.9, 4))
# P6: expo lifetimes
print("  P6: P(X<Y) = 2/3, P(min>1) =", r4(exp(-1.5)), " P(both fail within 1) =", r4(F11))
# P7: triangle E[Y-X] = 1/3, E[XY] = 1/4
print("== exam")
pr, e = 0.3, 0.1
print("  E1 BSC: P(Y=1) =", round(pr * (1 - e) + (1 - pr) * e, 2), " P(X=1|Y=1) =", r4(pr * (1 - e) / (pr * (1 - e) + (1 - pr) * e)), " P(X=1|Y=0) =", r4(pr * e / (pr * e + (1 - pr) * (1 - e))))
print("  E2: c = 1/2 on x+y<=2; f_X = (2-x)/2; P(X>1) =", integrate.quad(lambda x: (2 - x) / 2, 1, 2)[0], " E[X] =", round(integrate.quad(lambda x: x * (2 - x) / 2, 0, 2)[0], 4))
print("  E3: p(1,0) = 0.6*0.3 =", round(0.6 * 0.3, 2), " p(1,1) =", round(0.6 * 0.7, 2), " (P(X=0)=0.4, P(Y=0)=0.12/0.4 =", round(0.12 / 0.4, 2), ")")
print("  E4: P(X<0.2|Y=0.8) =", 0.2 / 0.8, " E[X|Y=0.8] =", 0.4)
print("  E5: r* =", r4(thr(1, 0.2)), " Pe =", r4(pe(1, 0.2)))
print("  E6: E|U1-U2| = 1/3 m for a 1 m cable; E[(U1-U2)^2] = 1/6")

# ---------- 학습자 검토 뒤 더한 숫자 (2절 칸 수, 3절 반올림 전 값, 4절 link 표, 5절 F(a, b), 6절 완전제곱, 8절 비, 새 E4·E5·P7) ----------
# ---------- numbers added after the learner review (cell counts, unrounded values, link table, F(a, b), completing the square, the ratio, new E4/E5/P7) ----------
print("== review additions")
print("  section 1: four cells sum (4 decimals) =", round(0.0680 + 0.0114 + 0.0114 + 0.0680, 4), " unrounded =", f"{wrong:.5f}", " Q(1) =", f"{Q(1):.5f}")
print("  section 2: p_Y(y) = (1 + 2(y-1))/36 =", [F(1 + 2 * (y - 1), 36) for y in range(1, 7)], " p_X(x) = (1 + 2(6-x))/36 =", [F(1 + 2 * (6 - x), 36) for x in range(1, 7)])
print("  section 3: column Y=2 cells =", f"{J[0,2]:.5f}", f"{J[1,2]:.5f}", " sum =", f"{J[0,2] + J[1,2]:.5f}", " posterior =", r4(J[0,2] / (J[0,2] + J[1,2])), r4(J[1,2] / (J[0,2] + J[1,2])))
print("  section 3: E[Y|X=2] = (2*1 + 3*2 + 4*2 + 5*2 + 6*2)/9 =", F(2 * 1 + 3 * 2 + 4 * 2 + 5 * 2 + 6 * 2, 9))
Jl = np.array([[0.9 * 0.8, 0.9 * 0.2], [0.1 * 0.8, 0.1 * 0.2]])
print("  section 4: independent link table =", np.round(Jl, 2).tolist(), " dependent = [[0.78, 0.12], [0.02, 0.08]] margins A down", round(0.02 + 0.08, 2), " B down", round(0.12 + 0.08, 2))
a, b = 0.3, 0.6
print("  section 5: F(a,b) = b^2 - (b-a)^2 =", round(b * b - (b - a) ** 2, 4), " = 2ab - a^2 =", round(2 * a * b - a * a, 4), " f(0,0) = 1/(2 pi) =", r4(1 / (2 * pi)))
xs = np.linspace(-3, 3, 7); yv = 1.2
print("  section 6: x^2 + (y-x)^2 - [2(x - y/2)^2 + y^2/2] max abs =", float(np.max(np.abs(xs ** 2 + (yv - xs) ** 2 - (2 * (xs - yv / 2) ** 2 + yv ** 2 / 2)))))
print("  section 8: f(r|1)/f(r|0) at r = 0.3, sigma = 0.8 =", r4(stats.norm.pdf(0.3, 1, 0.8) / stats.norm.pdf(0.3, -1, 0.8)), " e^{2r/sigma^2} =", r4(exp(2 * 0.3 / 0.64)))
print("  P6: int f_X(x) P(Y > x) dx =", r4(integrate.quad(lambda x: exp(-x) * exp(-x / 2), 0, np.inf)[0]))
print("  P7 (new): E[(Y-X)^2] =", r4(integrate.dblquad(lambda y, x: 2 * (y - x) ** 2, 0, 1, lambda x: x, lambda x: 1)[0]), " Var(Y-X) = 1/6 - 1/9 =", F(1, 6) - F(1, 9))
print("  E4 (new): f_Y(0.5) =", 2 * 0.5, " P(X<0.1|Y=0.5) =", 0.1 / 0.5, " E[X|Y=0.5] =", 0.25)
r5 = thr(1, 0.3)
print("  E5 (new): r* = ln(7/3)/2 =", r4(r5), " Q(1+r*) =", f"{Q(1 + r5):.5f}", " Q(1-r*) =", f"{Q(1 - r5):.5f}", " Pe =", r4(pe(1, 0.3)), " vs Q(1) =", r4(Q(1)), " 1 - Pe/Q(1) =", round(1 - pe(1, 0.3) / Q(1), 3))
