# 9장의 모든 숫자를 다시 계산한다 (discrete 함수, CDF 방법, monotone 변환, square-law detector, linear 변환, moment, MGF, 합의 MGF)
# Recompute every number in chapter 9 (discrete functions, the CDF method, monotone maps, the square-law detector, linear maps, moments, MGFs, MGFs of sums)
# 실행 / run: python3 tools/ch09_numbers.py   (numpy, scipy)
from math import sqrt, pi, exp, log, log10, atanh, comb, factorial
from fractions import Fraction as F
from scipy.stats import norm, chi2, binom, poisson, ncx2
from scipy.integrate import quad
import sympy as sp

Q, Phi, phi = norm.sf, norm.cdf, norm.pdf

print("== 1 discrete Y = g(X), X = K - 3, K ~ Bin(6, 1/2)")
px = {k - 3: F(comb(6, k), 64) for k in range(7)}
print("  p_X:", {x: str(p) for x, p in px.items()})
def push(g):
    out = {}
    for x, p in px.items():
        out[g(x)] = out.get(g(x), 0) + p
    return dict(sorted(out.items()))
sign = lambda x: (x > 0) - (x < 0)
for name, g in (("X^2", lambda x: x * x), ("|X|", abs), ("sign", sign), ("clip", lambda x: max(-2, min(2, x)))):
    py = push(g)
    print(f"  {name}:", {y: f"{p} = {float(p):.4f}" for y, p in py.items()}, " E[Y] =", sum(y * p for y, p in py.items()), "=", float(sum(y * p for y, p in py.items())))
print("  Var(X) = 6 * 1/4 =", 6 / 4)

print("== 2 CDF method")
print("  U -> -ln(U)/2: F_Y(1) = 1 - e^-2 =", round(1 - exp(-2), 4))
print("  Y = 1 - 2X: F_Y(2) = Phi(0.5) =", round(Phi(0.5), 4))
print("  Y = X^2: F_Y(1) =", round(2 * Phi(1) - 1, 4), " F_Y(4) =", round(2 * Phi(2) - 1, 4))
print("  Y = e^X: F_Y(2) = Phi(ln 2) = Phi(", round(log(2), 4), ") =", round(Phi(log(2)), 4))

print("== 3 monotone maps")
a9 = atanh(0.9)
print("  tanh: atanh(0.9) =", round(a9, 4), " P(|Y|>0.9) = 2Q(atanh 0.9) =", round(2 * Q(a9), 4))
print("  f_Y(0) =", round(phi(0), 4), " f_Y(0.9) = phi(", round(a9, 4), ") / (1 - 0.81) =", round(phi(a9), 4), "/ 0.19 =", round(phi(a9) / 0.19, 4))
print("  tanh x0 = 0.8: g =", round(__import__("math").tanh(0.8), 4), " g' =", round(1 - __import__("math").tanh(0.8) ** 2, 4), " f_X(0.8) =", round(phi(0.8), 4), " f_Y =", round(phi(0.8) / (1 - __import__("math").tanh(0.8) ** 2), 4))
s_dB = 8.0
c = log(10) / 10
print("  shadowing sigma = 8 dB: P(Y < 0.1) = Phi(-10/8) =", round(Phi(-1.25), 4), " E[Y] = exp((8 c)^2/2) =", round(exp((s_dB * c) ** 2 / 2), 3), " (8c =", round(s_dB * c, 4), ")")
print("  check E[Y] numerically:", round(quad(lambda x: 10 ** (x / 10) * norm.pdf(x, 0, 8), -80, 80)[0], 3))
print("  Y = 2X + 1: f_Y(1) = phi(0)/2 =", round(phi(0) / 2, 4))

print("== 4 square-law detector")
print("  P(Y>1) = 2Q(1) =", round(2 * Q(1), 4), " P(Y>4) = 2Q(2) =", round(2 * Q(2), 4), " chi2(1).sf(1) =", round(chi2(1).sf(1), 4))
print("  E = 1, Var = 2; 2Q(sqrt3) =", round(2 * Q(sqrt(3)), 4), " 2Q(3) =", round(2 * Q(3), 4))
m, s = 2, 1
p_det = Q((2 - m) / s) + Phi((-2 - m) / s)
print("  m=2, s=1: P(Y>4) =", round(p_det, 5), " (Q(0) =", Q(0), ", Phi(-4) =", f"{Phi(-4):.3e})", " E[Y] =", m * m + s * s, " Var =", 4 * m * m * s * s + 2 * s ** 4)
print("  ncx2 check: P(Y>4) =", round(ncx2(1, m * m).sf(4), 5))
print("  strip y=1: f_Y(1) = (phi(1)+phi(-1))/2 =", round(phi(1), 4))

print("== 5 linear maps")
print("  F = 1.8 C + 32, C ~ N(25, 0.5^2): mean", 1.8 * 25 + 32, " sd", 1.8 * 0.5, " P(F > 78.8) = Q(2) =", round(Q(2), 4))
print("  amplifier: sd = 100 * 2 uV =", 100 * 2, "uV = 0.2 mV; P(|Y - 1 mV| > 0.5 mV) = 2Q(2.5) =", round(2 * Q(2.5), 4))
print("  Y = -2X + 1, X ~ N(2, 9): mean", -2 * 2 + 1, " var", 4 * 9, " P(Y > 0) = Q(3/6) =", round(Q(0.5), 4))
print("  any Gaussian: 3.3 + 0.05 * 1.2 =", round(3.3 + 0.05 * 1.2, 2))

print("== 6 moments")
x = sp.symbols("x", real=True)
def moms(pdf, lo, hi, kmax=4):
    return [sp.nsimplify(sp.integrate(x ** k * pdf, (x, lo, hi))) for k in range(1, kmax + 1)]
g01 = sp.exp(-x ** 2 / 2) / sp.sqrt(2 * sp.pi)
g11 = sp.exp(-(x - 1) ** 2 / 2) / sp.sqrt(2 * sp.pi)
print("  N(0,1):", moms(g01, -sp.oo, sp.oo))
print("  N(1,1):", moms(g11, -sp.oo, sp.oo))
print("  U(0,1):", moms(sp.Integer(1), 0, 1))
print("  Exp(1):", moms(sp.exp(-x), 0, sp.oo))
print("  skew/kurt: Gaussian 0/3, uniform 0 /", float(F(9, 5)), ", exponential 2/9 ->", "scipy:", __import__("scipy.stats", fromlist=["uniform"]).uniform.stats(moments="sk"), __import__("scipy.stats", fromlist=["expon"]).expon.stats(moments="sk"))
print("  DC + noise: E[X^2] = 1 + 0.5^2 =", 1 + 0.25)
print("  Exp(2): E[X] =", 1 / 2, " E[X^2] =", 2 / 4, " Var =", 2 / 4 - 1 / 4)

print("== 7 MGF")
t, lam, mu, sg, p = sp.symbols("t lambda mu sigma p", positive=True)
cases = {"Exp(2)": 2 / (2 - t), "N(1, 0.5^2)": sp.exp(t + sp.Rational(1, 8) * t ** 2), "Bern(0.3)": sp.Rational(7, 10) + sp.Rational(3, 10) * sp.exp(t), "Poisson(1)": sp.exp(sp.exp(t) - 1)}
for name, M in cases.items():
    m1 = sp.diff(M, t).subs(t, 0); m2 = sp.diff(M, t, 2).subs(t, 0)
    print(f"  {name}: M'(0) = {sp.nsimplify(m1)}  M''(0) = {sp.nsimplify(m2)}  Var = {sp.nsimplify(m2 - m1 ** 2)}  M(0.5) = {float(M.subs(t, 0.5)):.4f}  M(1) = {float(M.subs(t, 1)):.4f}")
print("  strip: Exp(2) quadratic 1 + 0.5 t + 0.25 t^2; M(0.5) =", round(2 / 1.5, 4), " quad(0.5) =", 1 + 0.25 + 0.0625)
print("  shadowing mean via MGF M_X(ln10/10) with sigma 8 dB:", round(exp((8 * log(10) / 10) ** 2 / 2), 3))
print("  N(3, 4): E[X^3] = mu^3 + 3 mu sigma^2 =", 27 + 3 * 3 * 4)
Mn = sp.exp(3 * t + 2 * t ** 2)
print("  check sympy E[X^3] from exp(3t + 2t^2):", sp.diff(Mn, t, 3).subs(t, 0))

print("== 8 MGF of sums")
print("  Bin(8, 0.1): mean", 8 * 0.1, " P(0) =", round(0.9 ** 8, 4), " P(<=1) =", round(binom(8, 0.1).cdf(1), 4))
print("  Poisson(5): P(0) =", round(exp(-5), 5), " P(<=2) =", round(poisson(5).cdf(2), 4))
print("  3 uV and 4 uV rms -> sqrt(9 + 16) =", sqrt(9 + 16), "uV")
for n_ in (1, 2, 8, 30):
    print(f"  Bin({n_}, 0.1) pmf[0:4] =", [round(binom(n_, 0.1).pmf(k), 4) for k in range(4)])

print("== figure labels and extra checks")
print("  central moments: U(0,1):", [sp.nsimplify(sp.integrate((x - sp.Rational(1, 2)) ** k, (x, 0, 1))) for k in (2, 3, 4)],
      " Exp(1):", [sp.nsimplify(sp.integrate((x - 1) ** k * sp.exp(-x), (x, 0, sp.oo))) for k in (2, 3, 4)])
print("  uniform kurtosis (1/80)/(1/12)^2 =", float(F(1, 80) / F(1, 12) ** 2))
print("  square law, y = 1: each branch phi(1)/2 =", round(phi(1) / 2, 4), " total =", round(phi(1), 4))
print("  E4 ratio P(Y>4 | m=2) / P(Y>4 | m=0) =", round((Q(0) + Phi(-4)) / (2 * Q(2)), 2))
print("  1.2 V regulator etc. not used here; strip d7: M(0.5) = 4/3 =", round(4 / 3, 4))

print("== problems")
p1 = {}
for xx in (-2, -1, 0, 1, 2):
    p1[xx * xx] = p1.get(xx * xx, 0) + F(1, 5)
print("  P1:", {k: str(v) for k, v in sorted(p1.items())}, " E[Y] =", sum(k * v for k, v in p1.items()))
print("  P2: X ~ U(0,1), Y = X^2: F_Y(0.25) = sqrt(0.25) =", sqrt(0.25), " f_Y(0.25) = 1/(2*0.5) =", 1 / (2 * 0.5))
print("  P3: X ~ Exp(1), Y = sqrt(X): P(Y > 1) = e^-1 =", round(exp(-1), 4), " f_Y(y) = 2y e^{-y^2}; mode at 1/sqrt2 =", round(1 / sqrt(2), 4))
print("  P4: a = 1/3, b = -2/3")
print("  P5: X ~ N(0,4), Y = X^2: P(Y > 16) = 2Q(2) =", round(2 * Q(2), 4), " E =", 4, " Var =", 2 * 16)
print("  P6: Bin(5, 0.4): mean", 5 * 0.4, " var", 5 * 0.4 * 0.6)
M = sp.exp(lam * (sp.exp(t) - 1))
print("  P7: Poisson M'(0) =", sp.diff(M, t).subs(t, 0), " M''(0) =", sp.expand(sp.diff(M, t, 2).subs(t, 0)))

print("== exam")
pe1 = {}
for k in range(5):
    y = abs(k - 2); pe1[y] = pe1.get(y, 0) + F(comb(4, k), 16)
print("  E1: Y = |X|:", {k: str(v) for k, v in sorted(pe1.items())}, " E[Y] =", sum(k * v for k, v in pe1.items()))
z = 10 * log10(2) / 4
print("  E2: sigma = 4 dB: P(Y > 2) = P(X > 3.0103) = Q(", round(z, 4), ") =", round(Q(z), 4), " P(Y < 0.5) =", round(Phi(-z), 4))
print("  E3: tan of U(-pi/2, pi/2): P(|Y| <= 1) =", 0.5, " f_Y(0) = 1/pi =", round(1 / pi, 4), " P(Y > 1) =", 0.25)
print("  E4: (see m=2 above)")
print("  E5: N(3,4): E[X^3] = 63, E[X^2] =", 9 + 4)
print("  E6: Poisson(1.5)+Poisson(2.5) = Poisson(4): P(N >= 2) = 1 - 5 e^-4 =", round(1 - 5 * exp(-4), 4), " P(N=0) =", round(exp(-4), 4))

# ---------- 학습자 검토 뒤 더한 숫자 / numbers added after the learner review ----------
print("== review additions")
from math import comb as _comb
import numpy as np
from scipy import stats
pk = [_comb(6, k) for k in range(7)]
print("  section 1: X = K - 3, counts", pk, " Var(K) = 6/4 =", 6 / 4, " E|X| = (0*20 + 1*30 + 2*12 + 3*2)/64 =", (0 * 20 + 1 * 30 + 2 * 12 + 3 * 2) / 64)
print("  section 3: 1 - 0.9^2 =", round(1 - 0.9 ** 2, 4), " artanh 0.9 =", round(np.arctanh(0.9), 5), " phi(1.4722)/0.19 =", round(stats.norm.pdf(1.4722) / 0.19, 4))
t_db = np.log(10) / 10
print("  section 3/7: t = ln10/10 =", round(t_db, 4), " 64 t^2/2 =", round(64 * t_db ** 2 / 2, 4), " e^(...) =", round(np.exp(64 * t_db ** 2 / 2), 4), " -10/8 =", -10 / 8, " Phi(-1.25) =", round(stats.norm.cdf(-1.25), 4))
m_, s_ = 2.0, 1.0
EX4 = m_ ** 4 + 6 * m_ ** 2 * s_ ** 2 + 3 * s_ ** 4
print("  section 4: E[X^4] (m=2, s=1) =", EX4, " Var(Y) = E[X^4] - (m^2+s^2)^2 =", EX4 - (m_ ** 2 + s_ ** 2) ** 2, " = 4m^2s^2 + 2s^4 =", 4 * m_ ** 2 * s_ ** 2 + 2 * s_ ** 4,
      " MC E[X^4] =", round(float(np.mean(np.random.default_rng(1).normal(2, 1, 2_000_000) ** 4)), 2))
print("  section 4: Q(0) + Phi(-4) =", round(stats.norm.sf(0) + stats.norm.cdf(-4), 5))
print("  section 5: 1.8*25 + 32 =", 1.8 * 25 + 32, " 1.8*0.5 =", 1.8 * 0.5, " (78.8 - 77)/0.9 =", round((78.8 - 77) / 0.9, 6))
print("  section 7: M(0.5) for Expo(2) = 4/3 =", round(2 / 1.5, 4), " int lam e^{-(lam-t)x} dx at lam=2, t=0.5 =", round(2 / (2 - 0.5), 4))
print("  section 8: P(S<=1) = 0.9^8 + 0.8*0.9^7 =", round(0.9 ** 8, 4), "+", round(8 * 0.1 * 0.9 ** 7, 4), "=", round(0.9 ** 8 + 8 * 0.1 * 0.9 ** 7, 4),
      " P(N<=2) = e^-5 (1 + 5 + 12.5) =", round(np.exp(-5) * 18.5, 4))
mu_, v_ = 3.0, 4.0
print("  E5: M'''(0) = 3 mu s^2 + mu^3 =", 3 * mu_ * v_ + mu_ ** 3)
