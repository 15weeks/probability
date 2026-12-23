# 7장의 모든 숫자를 다시 계산한다 (PDF, CDF, uniform과 quantization noise, exponential 수명, 평균·variance, inverse transform, 직렬·병렬 system)
# Recompute every number in chapter 7 (PDF, CDF, the uniform and quantization noise, exponential lifetimes, mean and variance, inverse transform, series and parallel systems)
# 실행 / run: python3 tools/ch07_numbers.py   (numpy, scipy)
from math import exp, log, sqrt, pi, asin, sin, log10, ceil
from fractions import Fraction as Fr
import numpy as np
from scipy import stats, integrate

P4 = lambda v: f"{v:.4f}"

print("== 1 PDF = density")
print("  uniform[0,0.5]: f = 2, P(0.1<X<=0.3) =", 0.2 * 2)
Ftri = lambda x: 0 if x <= 0 else (x * x / 2 if x <= 1 else (1 - (2 - x) ** 2 / 2 if x <= 2 else 1))
print("  triangle: P(X<=0.5) =", Ftri(0.5), " f(1) = 1, P(0.9<X<=1.1) =", round(Ftri(1.1) - Ftri(0.9), 4), " vs f(1)*0.2 =", 0.2)
print("  sine sample A=1: P(|X|>0.9) = 1-(2/pi)asin(0.9) =", P4(1 - 2 / pi * asin(0.9)), " f(0) = 1/pi =", P4(1 / pi), " f(0.99) =", P4(1 / (pi * sqrt(1 - 0.99 ** 2))))
print("  exponential lam=1: P(X<=1) =", P4(1 - exp(-1)))
for N in [1000, 125000]:
    print(f"  bins 2*N^(1/3) for N={N}: {round(2 * N ** (1 / 3))}")

print("== 2 area and CDF")
print("  expo mean 2 (lam 0.5): F(1) =", P4(1 - exp(-0.5)), " P(1<T<=3) =", P4(exp(-0.5) - exp(-1.5)), " (", P4(exp(-0.5)), "-", P4(exp(-1.5)), ")")
print("  uniform(-1,1): P(-0.2<X<=0.5) =", (0.5 + 1) / 2 - (-0.2 + 1) / 2)
print("  triangle: F(1.5) =", Ftri(1.5), " P(0.5<X<=1.5) =", Ftri(1.5) - Ftri(0.5))

print("== 3 CDF <-> PDF")
F = lambda t: 1 - exp(-t / 2)
print("  f(1) = 0.5 e^-0.5 =", P4(0.5 * exp(-0.5)), " secant dx=0.1:", P4((F(1.1) - F(1)) / 0.1), " dx=0.5:", P4((F(1.5) - F(1)) / 0.5), " dx=0.01:", P4((F(1.01) - F(1)) / 0.01))
print("  block (0.2, 0.5, 0.3): F(1.5) =", 0.2 + 0.5 * 0.5, " slope on (1,2) = 0.5, F(1)=0.2, F(2)=0.7, F(3)=1.0")
print("  max of two uniforms: F = x^2, f = 2x: P(X<=0.5) =", 0.25, " f(0.5) =", 1.0)

print("== 4 uniform and quantization noise")
for b in [8, 12, 16]:
    print(f"  SQNR b={b}: {6.0206 * b + 1.7609:.2f} dB  (exact 10log10(1.5*4^b) = {10 * log10(1.5 * 4 ** b):.2f})")
print("  10log10(4) =", round(10 * log10(4), 4), " 10log10(1.5) =", round(10 * log10(1.5), 4))
d12 = 2 / 4096
print(f"  12 bit, 2 V range: Delta = {d12 * 1e3:.5f} mV, sigma_e = {d12 / sqrt(12) * 1e3:.5f} mV")
print("  half-scale sine loses 20log10(2) =", round(20 * log10(2), 2), "dB")
# 정확한 시간 평균: 균일한 phase의 sine (mid-rise quantizer) / exact time average over a uniform phase (mid-rise quantizer)
th = (np.arange(2_000_000) + 0.5) / 2_000_000 * 2 * pi
x = np.sin(th)
for b in [2, 3, 4, 5, 6, 8]:
    D = 2 / 2 ** b
    q = np.clip(D * (np.floor(x / D) + 0.5), -1 + D / 2, 1 - D / 2)
    e = q - x
    s = 10 * log10(np.mean(x ** 2) / np.mean(e ** 2))
    print(f"  b={b}: Delta={D:.4f}, Var(e)/(D^2/12) = {np.mean(e ** 2) / (D * D / 12):.4f}, SQNR sim = {s:.2f} dB, formula = {6.0206 * b + 1.7609:.2f} dB")
u = (np.arange(2_000_000) + 0.5) / 2_000_000 * 2 - 1
for b in [3]:
    D = 2 / 2 ** b
    q = np.clip(D * (np.floor(u / D) + 0.5), -1 + D / 2, 1 - D / 2)
    print(f"  uniform input b={b}: Var(e)/(D^2/12) = {np.mean((q - u) ** 2) / (D * D / 12):.4f}")
print("  P4: 10-bit 0-5 V: Delta =", round(5 / 1024 * 1e3, 4), "mV, sigma_e =", round(5 / 1024 / sqrt(12) * 1e3, 4), "mV, SQNR =", round(6.0206 * 10 + 1.7609, 2))
need = [(b, 6.0206 * b + 1.7609) for b in range(10, 15)]
print("  E2: bits for 80 dB:", [(b, round(v, 2)) for b, v in need], " min b =", next(b for b, v in need if v >= 80), " (80-1.7609)/6.0206 =", round((80 - 1.7609) / 6.0206, 3))

print("== 5 exponential lifetime, memoryless")
lam = 0.2
print("  mu=5 yr: P(T>1) =", P4(exp(-lam)), " P(T>6|T>5) =", P4(exp(-6 * lam) / exp(-5 * lam)))
print("  median = 5 ln2 =", round(5 * log(2), 3), " P(T>mu) =", P4(exp(-1)))
S3 = lambda t, L=0.6: exp(-L * t) * (1 + L * t + (L * t) ** 2 / 2)
print("  Erlang(3, 0.6/yr) mean =", 3 / 0.6, " P(T>1) =", P4(S3(1)), " P(T>6|T>5) =", P4(S3(6) / S3(5)), " S(5) =", P4(S3(5)), " S(6) =", P4(S3(6)))
h3 = lambda t, L=0.6: (L * (L * t) ** 2 / 2 * exp(-L * t)) / S3(t)
print("  Erlang hazard at t=1, 5, 10:", P4(h3(1)), P4(h3(5)), P4(h3(10)), " -> 0.6")
print("  default figure s=5, u=1 (expo):", P4(exp(-0.2)), " (wear-out):", P4(S3(6) / S3(5)))

print("== 6 mean and variance")
print("  uniform(2,6): mean 4, var =", Fr(16, 12), "=", P4(16 / 12), " sd =", P4(4 / sqrt(12)))
print("  expo lam=0.2: mean 5, sd 5, E[T^2] = 2/lam^2 =", 2 / lam ** 2)
print("  triangle: mean 1, var 1/6 =", P4(1 / 6), " sd =", P4(sqrt(1 / 6)))
m, _ = integrate.quad(lambda t: exp(-0.2 * t), 0, np.inf)
print("  int S(t) dt (lam 0.2) =", round(m, 6))
print("  block (0.2,0.5,0.3 on [0,1],[1,2],[2,3]): mean =", 0.2 * 0.5 + 0.5 * 1.5 + 0.3 * 2.5,
      " E[X^2] =", round(0.2 * (1 / 3) + 0.5 * (7 / 3) + 0.3 * (19 / 3), 6), " var =", round(0.2 * (1 / 3) + 0.5 * (7 / 3) + 0.3 * (19 / 3) - (0.2 * 0.5 + 0.5 * 1.5 + 0.3 * 2.5) ** 2, 4))

print("== 7 inverse transform")
for U in [0.3, 0.9]:
    print(f"  expo lam=2, U={U}: x = {-log(1 - U) / 2:.4f}")
print("  lam=4, U=0.5: x =", P4(-log(0.5) / 4))
tri_inv = lambda u: sqrt(2 * u) if u <= 0.5 else 2 - sqrt(2 * (1 - u))
print("  triangle inverse: U=0.125 ->", tri_inv(0.125), " U=0.875 ->", tri_inv(0.875))
print("  sine inverse sin(pi(u-1/2)): U=0.25 ->", P4(sin(pi * (0.25 - 0.5))))
print("  P6: F=x^3, X=U^(1/3): U=0.512 ->", round(0.512 ** (1 / 3), 6), " E[X] =", Fr(3, 4))

print("== 8 series and parallel")
mu, n = 5.0, 3
print("  series n=3: mean =", round(mu / n, 4), " P(survive 1 yr) = e^-0.6 =", P4(exp(-0.6)))
H = lambda n: sum(1 / j for j in range(1, n + 1))
for k in [1, 2, 3, 6]:
    print(f"  parallel n={k}: mean = 5*H_{k} = {mu * H(k):.4f}")
print("  parallel n=3: P(survive 5 yr) = 1-(1-e^-1)^3 =", P4(1 - (1 - exp(-1)) ** 3), " (1-e^-1)^3 =", P4((1 - exp(-1)) ** 3))
print("  P(unit i first) = 1/3 =", P4(1 / 3))
print("  series n=6 mean =", round(mu / 6, 4))

print("== problems")
print("  P1: c = 3/8, P(X>1) = 1 - 1/8 =", 7 / 8)
print("  P2: f = 2/x^3, P(2<X<=4) = 1/4 - 1/16 =", 3 / 16)
print("  P3: uniform(10,30): P(X>25) = 0.25, mean 20, sd =", P4(20 / sqrt(12)))
print("  P5: expo mean 2000: P(T>3000) = e^-1.5 =", P4(exp(-1.5)), " P(T>3000|T>1000) = e^-1 =", P4(exp(-1)))
print("  P7: parallel 2, mean 4: P(fail by 4) = (1-e^-1)^2 =", P4((1 - exp(-1)) ** 2), " mean = 4*1.5 =", 6.0)

print("== exam")
print("  E1: F = 2x - x^2, median = 1 - 1/sqrt2 =", P4(1 - 1 / sqrt(2)), " mean = 1/3")
print("  E3: mean 4 ms, extra mean 4; P(T>6|T>3) = e^-0.75 =", P4(exp(-0.75)))
print("  E4: uniform(-2,2): P(|X|>1.5) = 0.25, E[X^2] = 16/12 =", P4(16 / 12), " sd =", P4(4 / sqrt(12)))
print("  E5: rates 1,2,3,4 e-5: MTTF =", 1 / 1e-4, "h, P(4 first) =", 4 / 10, " P(survive 5000 h) = e^-0.5 =", P4(exp(-0.5)))
print("  E6: Rayleigh median sqrt(2 ln2) =", P4(sqrt(2 * log(2))), " P(R>3) = e^-4.5 =", P4(exp(-4.5)), " U=0.9 -> r =", P4(sqrt(-2 * log(0.1))))

# 학습자 검토(2026-12-22)에서 새로 넣은 값 / values added in the learner review
print("== review additions")
F_tri = lambda x: x * x / 2 if x <= 1 else 1 - (2 - x) ** 2 / 2
print("  triangle F(0.5) = 0.5^2/2 =", F_tri(0.5), " F(1.1)-F(0.9) =", round(F_tri(1.1) - F_tri(0.9), 6))
print("  expo mean 2 yr: lam = 1/2 =", 1 / 2)
for b in [8, 12]:
    print(f"  6*4^(b-1) = 1.5*4^b for b={b}:", 6 * 4 ** (b - 1), 1.5 * 4 ** b)
print("  Erlang k=3 lam=0.6: mean 3/0.6 =", 3 / 0.6, " S(t) = e^-x(1+x+x^2/2)")
S3 = lambda t: exp(-0.6 * t) * (1 + 0.6 * t + (0.6 * t) ** 2 / 2)
print("  1+0.6+0.18 =", round(1 + 0.6 + 0.18, 6), " S(1) =", P4(S3(1)), " 1+3.6+6.48 =", round(1 + 3.6 + 3.6 ** 2 / 2, 6), " 1+3+4.5 =", 1 + 3 + 4.5, " S(6)/S(5) =", P4(S3(6) / S3(5)))
print("  median ln2/0.2 =", P4(log(2) / 0.2))
lam = 0.2
print("  E[T] by parts =", integrate.quad(lambda t: t * lam * exp(-lam * t), 0, np.inf)[0], " E[T^2] =", round(integrate.quad(lambda t: t * t * lam * exp(-lam * t), 0, np.inf)[0], 6), " 2/lam^2 =", 2 / lam ** 2)
print("  parallel mean ratio n=6 vs n=3:", round(H(6) / H(3), 4))
print("  E1 roots 1 +- 1/sqrt2:", P4(1 - 1 / sqrt(2)), P4(1 + 1 / sqrt(2)), " mean 1 - 2/3 =", Fr(1, 3))
print("  E4 (1/4)(16/3) =", Fr(1, 4) * Fr(16, 3))
