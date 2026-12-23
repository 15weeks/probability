# 13장의 모든 숫자를 다시 계산한다 (convolution, MGF, Markov·Chebyshev, LLN, CLT, Gaussian 근사의 꼬리, 평균으로 SNR 올리기)
# Recompute every number in chapter 13 (convolution, MGF, Markov and Chebyshev, LLN, CLT, tails of the Gaussian approximation, SNR by averaging)
# 실행 / run: python3 tools/ch13_numbers.py   (numpy, scipy)
from fractions import Fraction as F
from math import comb, exp, sqrt, log10, factorial, erf, pi
import numpy as np
from scipy import stats, integrate

Q = lambda x: stats.norm.sf(x)
Phi = lambda x: stats.norm.cdf(x)

print("== §1 PMF convolution")
die = [F(1, 6)] * 6
two = np.convolve([1] * 6, [1] * 6)            # 횟수 / counts, sums 2..12
three = np.convolve(two, [1] * 6)              # sums 3..18
print("  two dice counts (s=2..12):", list(two), " p(7) =", F(int(two[5]), 36), "=", round(two[5] / 36, 4), " p(2) =", F(1, 36), "=", round(1 / 36, 4))
print("  three dice counts (s=3..18):", list(three), " total", three.sum())
print("  three dice p(10) = p(11) =", F(int(three[7]), 216), "=", round(three[7] / 216, 4), " p(3) =", F(1, 216), "=", round(1 / 216, 4))
print("  three dice mean 10.5, variance 3*35/12 =", 3 * F(35, 12), "=", 3 * 35 / 12)
print("  one die: mean 3.5, variance", F(35, 12), "=", round(35 / 12, 4))
pb = 0.3
b4 = [comb(4, k) * pb**k * (1 - pb)**(4 - k) for k in range(5)]
b3 = [comb(3, k) * pb**k * (1 - pb)**(3 - k) for k in range(4)]
b7 = np.convolve(b4, b3)
print("  Bin(4,.3) * Bin(3,.3): P(S=2) =", round(b7[2], 4), " Bin(7,.3) P(2) =", round(comb(7, 2) * .3**2 * .7**5, 4), " = 21*0.09*0.16807")
print("  Bin(4,.3) pmf:", [round(v, 4) for v in b4], " Bin(3,.3):", [round(v, 4) for v in b3], " Bin(7,.3):", [round(v, 4) for v in b7])
# 주사위 두 개 합 9, 10 이상 / two dice sum 9 and at least 10
print("  P(S=9) =", F(4, 36), "=", round(4 / 36, 4), " P(S>=10) =", F(6, 36), "=", round(6 / 36, 4))

print("== §2 PDF convolution")
print("  two U(0,1): f(0.7) = 0.7, f(1) = 1, P(Z<=0.5) = 0.5*0.5^2 =", 0.5 * 0.25, " P(Z<=1.5) = 1 - 0.5*0.5^2 =", 1 - 0.5 * 0.25)
print("  two Exp(1): f(z) = z e^-z; P(Z>3) = 4 e^-3 =", round(4 * exp(-3), 4), " mean 2, var 2; f(1) =", round(exp(-1), 4), "(peak at z=1)")
d, s = 1.0, 0.2
f0 = Phi(0.5 / s) - Phi(-0.5 / s)
print(f"  quantization U(-0.5,0.5) + N(0,0.2^2): f(0) = Phi(2.5) - Phi(-2.5) = {f0:.4f}, f(0.5) = Phi(5)-Phi(0) = {Phi(5) - Phi(0):.4f}, variance = 1/12 + 0.04 = {1 / 12 + 0.04:.4f}")
print(f"    (without noise: f(0) = 1, f(0.5) jumps from 1 to 0)")

print("== §3 MGF")
n, p = 8, 0.3
print(f"  n Bernoulli: Bin({n},{p}) mean {n * p:.2f} var {n * p * (1 - p):.4f}")
for nn in [5]:
    print(f"  Bin({nn},0.3): mean {nn * .3:.2f}, var {nn * .3 * .7:.4f}, P(S=2) = {comb(nn, 2) * .3**2 * .7**3:.4f}")
lam = 5
print("  Poisson 2 + 3 = Poisson(5): P(N=5) =", round(exp(-5) * 5**5 / 120, 4), " P(N=0) = e^-5 =", round(exp(-5), 4))
print("  Gaussian 3 uV and 4 uV: sigma =", sqrt(9 + 16))
# figure defaults: Poisson(1.5), Exp(1), N(1,1)
for nn in [5]:
    print(f"  Poisson(1.5) n={nn}: Poisson({1.5 * nn}) P(S=7) = {exp(-7.5) * 7.5**7 / factorial(7):.4f}")
    print(f"  Exp(1) n={nn}: Gamma({nn},1) mean {nn}, var {nn}; N(1,1) n={nn}: N({nn},{nn})")

print("== §4 Markov / Chebyshev")
mu = 2.0
for a in [4, 6, 10]:
    print(f"  Exp(mean 2): a={a}: true e^(-a/2) = {exp(-a / 2):.4f}, Markov 2/a = {mu / a:.4f}, Chebyshev 4/(a-2)^2 = {4 / (a - 2)**2:.4f}")
for a in [3, 3.5]:
    print(f"  U(0,4) (mean 2, var 4/3={4 / 3:.4f}): a={a}: true (4-a)/4 = {(4 - a) / 4:.4f}, Markov = {2 / a:.4f}, Chebyshev (4/3)/(a-2)^2 = {(4 / 3) / (a - 2)**2:.4f}")
E_absN = sqrt(2 / pi)
for k in [1, 2, 3]:
    print(f"  Gaussian |N| >= {k}: true 2Q({k}) = {2 * Q(k):.4f}, Markov E|N|/a = {E_absN / k:.4f} (E|N| = {E_absN:.4f}), Chebyshev 1/a^2 = {1 / k**2:.4f}, within: Cheb >= {1 - 1 / k**2:.4f}, Gaussian {1 - 2 * Q(k):.4f}")

print("== §5 LLN")
p = 0.1; sig2 = p * (1 - p)
print(f"  BER p={p}: sigma^2 = {sig2:.2f}, sigma = {sqrt(sig2):.1f}")
for n in [100, 1000, 5000]:
    eps = 0.02
    print(f"   n={n}: sd(Xbar) = {sqrt(sig2 / n):.6f}, Chebyshev eps=0.02: {sig2 / (n * eps**2):.4f}, CLT 2Q(eps sqrt(n)/sigma) = {2 * Q(eps * sqrt(n) / sqrt(sig2)):.4f}")
print(f"  n=1000, eps=0.02: eps sqrt(n)/sigma = {0.02 * sqrt(1000) / sqrt(sig2):.4f}")
print(f"  bits for Chebyshev <= 0.05 at eps = 0.01: n >= {sig2 / (0.05 * 1e-4):.0f}")
print(f"  die: mu 3.5 var {35 / 12:.4f}; n=100: Var(Xbar) = {35 / 12 / 100:.6f}, sd {sqrt(35 / 12 / 100):.4f}, Chebyshev P(|Xbar-3.5|>=0.5) <= {35 / 12 / 100 / 0.25:.4f}")
print(f"  exponential(mean 1) eps=0.1 n=1000: Chebyshev {1 / (1000 * 0.01):.4f}, CLT {2 * Q(0.1 * sqrt(1000)):.4f}")

print("== §6 CLT")
# Irwin-Hall n=12: P(S_12 > 9) = P(Z > 3)
def ih_cdf(x, n):
    return sum((-1)**k * comb(n, k) * (x - k)**n for k in range(0, int(np.floor(x)) + 1)) / factorial(n)
pz3 = 1 - ih_cdf(9, 12)
print(f"  12 uniforms: P(S-6 > 3) exact = {pz3:.3e}, Gaussian Q(3) = {Q(3):.3e}; two-sided exact {2 * pz3:.3e}, Gaussian {2 * Q(3):.4f}")
g = stats.gamma(10)
print(f"  10 exponentials: P(S > 15) exact = {g.sf(15):.4f}, CLT Q(5/sqrt(10)) = Q({5 / sqrt(10):.4f}) = {Q(5 / sqrt(10)):.4f}")
print(f"  10 exponentials: P(S < 5) exact = {g.cdf(5):.4f}, CLT Phi(-5/sqrt(10)) = {Phi(-5 / sqrt(10)):.4f}")
# 주사위 10개 / ten dice
c = np.array([1.0]);
for _ in range(10): c = np.convolve(c, np.ones(6) / 6)
# c[k] = P(S = 10 + k)
pge45 = c[45 - 10:].sum()
mu10, sd10 = 35, sqrt(10 * 35 / 12)
print(f"  10 dice: mean 35, sd {sd10:.4f}; P(S>=45) exact {pge45:.4f}, CLT with continuity Q((44.5-35)/sd) = Q({(44.5 - 35) / sd10:.4f}) = {Q((44.5 - 35) / sd10):.4f}, without {Q((45 - 35) / sd10):.4f}")
for nexp in [1, 2, 5, 30]:
    gz = stats.gamma(nexp)
    print(f"  Exp sum n={nexp}: P(Z > 2) exact = {gz.sf(nexp + 2 * sqrt(nexp)):.4f}  (Q(2) = {Q(2):.4f}), skewness 2/sqrt(n) = {2 / sqrt(nexp):.4f}")
for nu in [1, 2, 3, 5]:
    z2 = 6  # placeholder
for nu in [2, 3, 5, 12]:
    sdv = sqrt(nu / 12)
    print(f"  uniform sum n={nu}: P(Z > 2) exact = {1 - ih_cdf(nu / 2 + 2 * sdv, nu):.4f}")
# arcsine (cos of random phase): mean 0, var 1/2
for k in [1]:
    print(f"  cos(random phase): mean 0, variance 1/2; P(|cos| > 0.9) = {1 - 2 * np.arcsin(0.9) / pi:.4f}")

print("== §7 Gaussian approximation of bit-error counts")
N = 10000
for npm, t in [(10, 20), (100, 130), (5, 12)]:
    p = npm / N
    b = stats.binom(N, p)
    sd = sqrt(N * p * (1 - p))
    exact = b.sf(t)
    clt = Q((t + 0.5 - npm) / sd)
    pois = stats.poisson(npm).sf(t)
    print(f"  n={N} p={p}: np={npm}, sd={sd:.4f}; P(X > {t}) exact {exact:.3e}, CLT Q(({t}+0.5-{npm})/sd) = Q({(t + 0.5 - npm) / sd:.4f}) = {clt:.3e}, ratio exact/CLT = {exact / clt:.2f}, Poisson {pois:.3e}")
p = 0.01; b = stats.binom(N, p); sd = sqrt(N * p * (1 - p))
bulk = b.cdf(110) - b.cdf(89)
print(f"  bulk: P(90 <= X <= 110) exact {bulk:.4f}, CLT 2Phi(10.5/sd)-1 = {2 * Phi(10.5 / sd) - 1:.4f} (10.5/sd = {10.5 / sd:.4f})")

print("== §8 SNR by averaging")
A, sg = 0.2, 1.0
snr1 = A**2 / sg**2
print(f"  A={A} V, sigma={sg} V: SNR_1 = {snr1:.2f} ({10 * log10(snr1):.2f} dB)")
for Nn in [1, 10, 100, 250, 1000, 2500]:
    print(f"   N={Nn}: noise sd of average {sg / sqrt(Nn):.4f} V, SNR = {snr1 * Nn:.2f} ({10 * log10(snr1 * Nn):.2f} dB), gain {10 * log10(Nn):.2f} dB")
print(f"  doubling: +{10 * log10(2):.2f} dB; x10: +10 dB")
print(f"  N for 20 dB: {100 / snr1:.0f}; for 10 dB: {10 / snr1:.0f}")

print("== problems")
print("  P1: P(S=9) = 4/36 =", round(4 / 36, 4), " P(S>=10) = 6/36 =", round(6 / 36, 4))
px = [0.5, 0.3, 0.2]; ps = np.convolve(px, px)
print("  P2: PMF of X+Y:", [round(v, 4) for v in ps], " P(S=2) = 0.5*0.2 + 0.3*0.3 + 0.2*0.5 =", round(ps[2], 4), " E[S] =", round(sum(k * v for k, v in enumerate(ps)), 4))
print("  P3: two U(0,1) P(Z<=1.5) =", 1 - 0.5 * 0.25)
print("  P4: Poisson(2)+Poisson(3): P(S=0) = e^-5 =", round(exp(-5), 4), " P(S=1) = 5e^-5 =", round(5 * exp(-5), 4))
print("  P5: Chebyshev mean 50 sd 5: P(40<X<60) >= 1 - 25/100 =", 1 - 25 / 100)
print("  P6: sigma=2, eps=0.5, delta=0.1: n >= 4/(0.1*0.25) =", 4 / (0.1 * 0.25))
g100 = stats.gamma(100)
print(f"  P7: 100 Exp(1 ms): P(S>110) CLT Q(1) = {Q(1):.4f}, exact {g100.sf(110):.4f}")

print("== exam")
px = [0.25] * 4; py = [0.5, 0.5]; ps = np.convolve(px, py)
print("  E1: PMF:", [str(F(v).limit_denominator(16)) for v in ps], " mean", sum(k * v for k, v in enumerate(ps)), " var", sum(k * k * v for k, v in enumerate(ps)) - 4, "= 1.25 + 0.25")
print(f"  E2: two Exp(2): P(Z<=1) = 1 - 3e^-2 = {1 - 3 * exp(-2):.4f}, mean 1, var 0.5")
print(f"  E3: 4 sources N(0,1 mV^2): S ~ N(0,4): P(|S|>4) = 2Q(2) = {2 * Q(2):.4f}")
pz = stats.poisson(4)
print(f"  E4: Poisson(4) P(X>=10): Markov 4/10 = 0.4, Chebyshev P(|X-4|>=6) <= 4/36 = {4 / 36:.4f}, exact {pz.sf(9):.4f}")
p = 1e-3; eps = 1e-4
nclt = 1.96**2 * p * (1 - p) / eps**2
ncheb = p * (1 - p) / (0.05 * eps**2)
print(f"  E5: BER 1e-3, +-10% at 95%: CLT n = 1.96^2 p(1-p)/eps^2 = {nclt:.0f} (errors ~ {nclt * p:.0f}); Chebyshev n = {ncheb:.0f}")
print(f"  E6: A=1 mV, sigma=10 mV: SNR1 = {1 / 100} ({10 * log10(0.01):.0f} dB); N for 10 dB = {10 / 0.01:.0f}; N=100 gives {10 * log10(0.01 * 100):.0f} dB")

# 학습자 검토 (2026-12-23)에서 더한 식의 숫자 / numbers of the expressions added in the learner review
from scipy import stats as _st, integrate as _ig
import math as _m
print("review: Erlang(2,1) tail (1 + z)e^-z at 3:", round(4 * _m.exp(-3), 4), " gamma sf:", round(_st.gamma(2).sf(3), 4))
print("review: E2 tail at lam z = 2: 1 - 3e^-2 =", round(1 - 3 * _m.exp(-2), 4), " gamma(2, scale 1/2).cdf(1) =", round(_st.gamma(2, scale=0.5).cdf(1), 4))
_fz0 = _ig.quad(lambda x: _st.norm.pdf(0 - x, 0, 0.2), -0.5, 0.5)[0]
print("review: int f_N(0 - x) dx over (-0.5, 0.5) =", round(_fz0, 4), " Phi(2.5) - Phi(-2.5) =", round(_st.norm.cdf(2.5) - _st.norm.cdf(-2.5), 4))
print("review: Markov 10 x P(X >= 10) > 10 x 0.2 = 2; Chebyshev d = 8: 4/64 =", 4 / 64)
print("review: 2Q(0.02/0.009487) =", round(2 * _st.norm.sf(0.02 / 0.009487), 4), " arg", round(0.02 / 0.009487, 3))
print("review: sqrt(10) =", round(_m.sqrt(10), 4))
_n = 200; _t = 0.7; _MU = lambda t: _m.exp(-t) / (1 - t)
print("review: [M_U(t/sqrt n)]^n at t = 0.7, n = 200:", round(_MU(_t / _m.sqrt(_n)) ** _n, 4), " e^(t^2/2) =", round(_m.exp(_t ** 2 / 2), 4))
print("review: standardized uniform sums P(Z_n > 2) for n = 2, 3, 5, 12 (Irwin-Hall):")
def _ih_cdf(x, n):
    return sum((-1) ** k * _m.comb(n, k) * (x - k) ** n for k in range(int(_m.floor(x)) + 1)) / _m.factorial(n)
for n in (2, 3, 5, 12):
    x = n / 2 + 2 * _m.sqrt(n / 12)
    print("   n =", n, round(1 - _ih_cdf(x, n), 4))
print("   P(|Z_12| > 3) =", round(2 * (1 - _ih_cdf(6 + 3, 12)), 4), " Gaussian 2Q(3) =", round(2 * _st.norm.sf(3), 4))
