# 6장의 모든 숫자를 다시 계산한다 (Poisson PMF, binomial → Poisson, Poisson process, exponential 간격, 합치기·걸러내기, shot noise, router, Erlang)
# Recompute every number in chapter 6 (Poisson PMF, binomial → Poisson, the Poisson process, exponential gaps, superposition and thinning, shot noise, router, Erlang)
# 실행 / run: python3 tools/ch06_numbers.py   (numpy, scipy)
from math import exp, log, sqrt, factorial, comb, log10, floor
import numpy as np
from scipy import stats

pois = stats.poisson
binom = stats.binom
P4 = lambda v: f"{v:.4f}"


def pmf(k, lam):
    return exp(-lam) * lam ** k / factorial(k)


print("== 1 Poisson PMF")
lam = 2
print("  lam=2: p0 =", P4(pmf(0, 2)), " p1 =", P4(pmf(1, 2)), " p2 =", P4(pmf(2, 2)), " P(X<=2) = 5e^-2 =", P4(5 * exp(-2)), " P(X>=3) =", P4(1 - 5 * exp(-2)))
print("  lam=1 (1 Gb/s, BER 1e-9, 1 s): lam =", 1e9 * 1e-9, " P(0) =", P4(exp(-1)), " P(>=2) = 1-2/e =", P4(1 - 2 * exp(-1)))
print("  lam=3.5: mode =", floor(3.5), " p3 =", P4(pmf(3, 3.5)), " p4 =", P4(pmf(4, 3.5)), " p4/p3 =", 3.5 / 4)
print("  lam=3: p2 =", P4(pmf(2, 3)), " p3 =", P4(pmf(3, 3)), " (two equal tallest bars)")
print("  default figure lam=2, k=3: P(X=3) =", P4(pmf(3, 2)), " P(X<=3) =", P4(pois.cdf(3, 2)), " P(X>3) =", P4(pois.sf(3, 2)), " sd =", P4(sqrt(2)))
print("  sum check e^-lam * sum lam^k/k! (lam=2, k<=30) =", sum(pmf(k, 2) for k in range(31)))

print("== 2 binomial -> Poisson")
print("  (0.999)^1000 =", P4(0.999 ** 1000), " e^-1 =", P4(exp(-1)))
print("  P(X<=2) Bin(1000,0.001) =", P4(binom.cdf(2, 1000, 0.001)), " Poisson(1) =", P4(pois.cdf(2, 1)))
for n in [10, 100, 1000]:
    print(f"  (1-2/n)^n n={n}: {(1 - 2 / n) ** n:.4f}")
print("  e^-2 =", P4(exp(-2)))
def maxgap(n, lam, K=60):
    ks = np.arange(0, K + 1)
    g = np.abs(binom.pmf(ks, n, lam / n) - pois.pmf(ks, lam))
    return g.max(), int(ks[g.argmax()])
for n in [4, 10, 20, 100, 1000]:
    g, kk = maxgap(n, 2)
    print(f"  lam=2 n={n}: max |gap| = {g:.4f} at k={kk}")
# n=4, lam=2: Poisson mass above 4
print("  lam=2: Poisson P(X>=5) =", P4(pois.sf(4, 2)), " (binomial n=4 has none)")
# 1e6 bits at 1e-6
print("  Bin(1e6,1e-6) P(0) =", P4((1 - 1e-6) ** 1e6))
# example: n=20, p=0.05 vs Poisson(1)
g, kk = maxgap(20, 1)
print(f"  n=20,p=0.05 (lam=1): max gap {g:.4f} at k={kk}")

print("== 3 Poisson process")
print("  lam=4,tau=1: P(N=0) =", P4(pmf(0, 4)), " P(N=4) =", P4(pmf(4, 4)), " P(N>=8) =", P4(pois.sf(7, 4)))
print("  tau=0.5: P(N=0) =", P4(pmf(0, 2)), " squared =", P4(pmf(0, 2) ** 2), " = e^-4 =", P4(exp(-4)))
print("  10 ms: mean 40, sd =", P4(sqrt(40)), " P(N<=30) =", P4(pois.cdf(30, 40)), " P(N>=50) =", P4(pois.sf(49, 40)))
print("  slot model: delta = 0.001 ms, n per ms = 1000, p = lam*delta =", 4 * 0.001)
g, kk = maxgap(1000, 4)
print(f"  Bin(1000, 0.004) vs Poisson(4): max gap {g:.5f} at k={kk}")

print("== 4 exponential gaps")
print("  lam=4: P(T>0.5) =", P4(exp(-2)), " P(T<=0.1) =", P4(1 - exp(-0.4)), " mean =", 1 / 4, " median ln2/4 =", P4(log(2) / 4))
print("  dead time 50 ns at 1e6/s: lam*t =", 1e6 * 50e-9, " P(T<50ns) =", P4(1 - exp(-0.05)))
print("  P(T > mean) = e^-1 =", P4(exp(-1)))
print("  lam=4: P(T>0.25) =", P4(exp(-1)))

print("== 5 superposition and thinning")
print("  3+5 = 8 per ms; P(0 in 0.25 ms) = e^-2 =", P4(exp(-2)), " P(from link 1) = 3/8 =", 3 / 8)
print("  drop 10%: delivered rate =", 0.9 * 8, " P(N>=10 in 1 ms) =", P4(pois.sf(9, 7.2)))
print("  photons 50 x 0.6 = 30: sd =", P4(sqrt(30)), " rel =", P4(sqrt(30) / 30))
# thinning identity numerically for lam=5, p=0.3, k=2
lam5, p5 = 5, 0.3
lhs = sum(pmf(n, lam5) * comb(n, 2) * p5 ** 2 * (1 - p5) ** (n - 2) for n in range(2, 80))
print("  thinning check lam=5,p=0.3,k=2:", P4(lhs), " Poisson(1.5) pmf(2) =", P4(pmf(2, 1.5)))
print("  figure defaults merge lam1=3, lam2=5 -> 8; thin lam=8, p=0.45 -> 3.6")

print("== 6 shot noise / photon counting")
for L in [1, 100, 10000]:
    print(f"  lam={L}: sd = {sqrt(L):.4g}, sd/mean = {1 / sqrt(L):.4f}, SNR = {L} = {10 * log10(L):.1f} dB")
print("  1% precision -> lam = (1/0.01)^2 =", (1 / 0.01) ** 2, " at 1e6 photons/s -> gate =", 1e4 / 1e6, "s")
q = 1.602176634e-19
I, B = 1e-3, 100e6
sI = sqrt(2 * q * I * B)
T = 1 / (2 * B)
Ne = I * T / q
print(f"  I=1 mA, B=100 MHz: sigma_I = {sI:.4e} A = {sI * 1e6:.3f} uA, rel = {sI / I:.3e}")
print(f"  T = 1/(2B) = {T:.1e} s, electrons per T = {Ne:.4e}, 1/sqrt = {1 / sqrt(Ne):.3e}")
print("  Fano: var/mean = 1")

print("== 7 router capacity")
def cstar(lam, target=1e-3):
    c = 0
    while pois.sf(c, lam) > target:
        c += 1
    return c
print("  lam=5: P(N>5) =", P4(pois.sf(5, 5)), " P(N>12) =", f"{pois.sf(12, 5):.5f}", " P(N>13) =", f"{pois.sf(13, 5):.6f}", " c* =", cstar(5))
print("  lam+3sqrt(lam) for lam=5 =", round(5 + 3 * sqrt(5), 2), " P(N>11) =", f"{pois.sf(11, 5):.4f}", " P(N>12) =", f"{pois.sf(12, 5):.4f}")
for L in [5, 50, 500]:
    c = cstar(L)
    print(f"  lam={L}: c* = {c}, c/lam = {c / L:.2f}, P(N>c*) = {pois.sf(c, L):.2e}, (c*-lam)/sqrt(lam) = {(c - L) / sqrt(L):.2f}")
print("  lam=10: c* =", cstar(10), " lam=20: c* =", cstar(20))
print("  default figure lam=5, c=10: P(N>10) =", f"{pois.sf(10, 5):.4f}")

print("== 8 Erlang (k-th arrival)")
print("  lam=2,k=3,t=1: P(T3<=1) = 1-5e^-2 =", P4(1 - 5 * exp(-2)), " gamma cdf =", P4(stats.gamma.cdf(1, 3, scale=1 / 2)))
print("  mean k/lam =", 3 / 2, " sd sqrt(k)/lam =", P4(sqrt(3) / 2), " mode (k-1)/lam =", (3 - 1) / 2)
print("  lam=4/ms, k=10: mean =", 10 / 4, " sd =", P4(sqrt(10) / 4), " P(T10<=2) = P(N(2)>=10), N(2)~Pois(8):", P4(pois.sf(9, 8)))
print("  Erlang pdf lam=2,k=3 at t=1:", P4(stats.gamma.pdf(1, 3, scale=0.5)))
print("  default figure k=3, lam=2, t=1.5: P(T3<=1.5) =", P4(stats.gamma.cdf(1.5, 3, scale=0.5)), " = P(N(1.5)>=3) =", P4(pois.sf(2, 3)))

print("== problems")
print("  P1 Pois(3): P(0) =", P4(exp(-3)), " P(>=2) = 1-4e^-3 =", P4(1 - 4 * exp(-3)))
print("  P2 120/min -> 2/s: P(0 in 1 s) =", P4(exp(-2)), " P(>4) =", P4(pois.sf(4, 2)))
print("  P3 Bin(500,0.004) P(<=1) =", P4(binom.cdf(1, 500, 0.004)), " Poisson(2) 3e^-2 =", P4(3 * exp(-2)))
print("  P4 6 per hour: P(T>20 min) = e^-2 =", P4(exp(-2)), " mean 10 min")
print("  P5 2/s + 3/s: P(5 in 1 s) =", P4(pmf(5, 5)), " P(first from source 1) = 2/5 =", 2 / 5)
print("  P6 20 x 0.25 = 5: P(0) =", P4(exp(-5)), " sd =", P4(sqrt(5)))
print("  P7 lam=1/min: P(T2>3) = P(N(3)<=1) = 4e^-3 =", P4(4 * exp(-3)))

print("== exam")
print("  E1 1 Mb x 2e-6 = 2: P(>=1) =", P4(1 - exp(-2)), " P(>=2) = 1-3e^-2 =", P4(1 - 3 * exp(-2)))
print("  E2 Bin(200,0.01) P(X=2) =", P4(binom.pmf(2, 200, 0.01)), " Poisson(2) =", P4(pmf(2, 2)), " rel err =", f"{abs(binom.pmf(2, 200, 0.01) - pmf(2, 2)) / binom.pmf(2, 200, 0.01):.4f}")
a = pmf(2, 3) * pmf(1, 3)
print("  E3 lam=3/ms: P(N1=2, N2=1) =", P4(a), " = 13.5 e^-6 =", P4(13.5 * exp(-6)))
cond = pmf(3, 3) * pmf(0, 3) / pmf(3, 6)
print("  E3b P(all 3 in first ms | 3 in 2 ms) =", cond, " = 1/8")
print("  E4 (4+6)*0.95 = 9.5/ms, 0.2 ms -> 1.9: P(0) =", P4(exp(-1.9)))
I5, B5 = 10e-6, 10e6
s5 = sqrt(2 * q * I5 * B5)
snr5 = I5 ** 2 / s5 ** 2
print(f"  E5 I=10 uA, B=10 MHz: sigma = {s5:.4e} A, SNR = {snr5:.4e} = {10 * log10(snr5):.1f} dB")
print("  E6 lam=2/s, k=4, t=3: P(T4>3) = P(N(3)<=3) = 61e^-6 =", P4(61 * exp(-6)), " check", P4(pois.cdf(3, 6)), " E[T4] =", 4 / 2)

print("== python practice (run the page code itself, see below)")

# 검토 뒤 본문에 새로 쓴 값 / values added to the text after the learner review (2026-12-22)
print("== added after the learner review")
from math import comb as _comb, exp as _exp, log as _log, sqrt as _sqrt
_b = _comb(200, 2) * 0.01 ** 2 * 0.99 ** 198; _p = 2 * _exp(-2)
_v = {"E2 binomial": _b, "E2 Poisson": _p, "E2 relative error": abs(_p - _b) / _b, "median ln2/4": _log(2) / 4,
      "(13-5)/sqrt5": 8 / _sqrt(5), "(571-500)/sqrt500": 71 / _sqrt(500), "(e^-2)^2": _exp(-2) ** 2}
for k, v in _v.items():
    print(" ", k, "=", round(v, 6))
_lam, _t, _h = 2.0, 0.7, 1e-6
_F = lambda t: 1 - _exp(-_lam * t) * (1 + _lam * t)
assert abs((_F(_t + _h) - _F(_t - _h)) / (2 * _h) - _lam ** 2 * _t * _exp(-_lam * _t)) < 1e-6   # k = 2 미분 / k = 2 derivative
for v, w, d in [(_b, 0.27203, 5e-6), (_p, 0.27067, 5e-6), (_v["E2 relative error"], 0.0050, 5e-5), (_v["median ln2/4"], 0.1733, 5e-5),
                (_v["(13-5)/sqrt5"], 3.58, 5e-3), (_v["(571-500)/sqrt500"], 3.18, 5e-3), (_v["(e^-2)^2"], 0.0183, 5e-5)]:
    assert abs(v - w) < d, (v, w)
print("  added values OK")
