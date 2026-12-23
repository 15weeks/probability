# 14장의 모든 숫자를 다시 계산한다 (sample mean, sample variance, confidence interval, t, coverage, 측정 횟수, BER, 0/1 판정, p-value)
# Recompute every number in chapter 14 (sample mean, sample variance, confidence intervals, t, coverage, sample size, BER, 0/1 decisions, p-values)
# 실행 / run: python3 tools/ch14_numbers.py   (numpy, scipy)
import numpy as np
from math import sqrt, log, log10, ceil, exp, gamma
from scipy import stats

Q = stats.norm.sf          # Q(x) = 1 − Φ(x)
Phi = stats.norm.cdf
zq = lambda conf: stats.norm.ppf(0.5 + conf / 2)          # 양쪽 confidence level의 z / two-sided z for a confidence level
tq = lambda conf, df: stats.t.ppf(0.5 + conf / 2, df)

MU, SIG = 2.0, 0.5        # 그림의 참 DC offset과 ADC noise (mV) / true DC offset and ADC noise in the figures (mV)
DATA = np.array([2.3, 1.8, 2.6, 2.1, 1.5, 2.4, 2.0, 2.9, 1.7, 2.2])   # ADC 측정 10개 (mV) / 10 ADC readings (mV)

print("== 1 sample mean (mu = 2.0 mV, sigma = 0.5 mV)")
for n in [1, 4, 16, 64, 100]:
    print(f"  n={n}: SE = sigma/sqrt(n) = {SIG / sqrt(n):.4f} mV")
for n in [1, 16, 64]:
    z = 0.2 / (SIG / sqrt(n))
    print(f"  n={n}: P(|Xbar - mu| <= 0.2) = 2 Phi({z:.2f}) - 1 = {2 * Phi(z) - 1:.4f}")
print("  averaging 100 readings: variance /100, SNR gain =", round(10 * log10(100), 1), "dB")

print("== 2 sample variance and n - 1")
for n in [2, 5, 10, 100]:
    print(f"  n={n}: E[divide by n]/sigma^2 = (n-1)/n = {(n - 1) / n:.4f}")
x = DATA; n = len(x); xbar = x.mean(); ss = ((x - xbar) ** 2).sum()
print("  data:", [float(v) for v in x])
print(f"  n = {n}, sum = {x.sum():.2f}, xbar = {xbar:.4f}, SS = sum (x - xbar)^2 = {ss:.4f}")
print(f"  s^2 = SS/(n-1) = {ss / (n - 1):.5f}, s = {sqrt(ss / (n - 1)):.5f};  SS/n = {ss / n:.4f}")
print("  deviations:", [round(float(v), 2) for v in x - xbar], " squares:", [round(float(v), 4) for v in (x - xbar) ** 2])
c4 = lambda n: sqrt(2 / (n - 1)) * gamma(n / 2) / gamma((n - 1) / 2)
print(f"  c4(2) = {c4(2):.4f}, c4(5) = {c4(5):.4f}, c4(10) = {c4(10):.4f}, c4(30) = {c4(30):.4f}  (E[S] = c4 sigma)")
print("  sigma^2 =", SIG ** 2, " E[S_n^2] for n=5:", SIG ** 2 * 4 / 5)
# 두 측정의 S^2 / S^2 of two readings
ST = np.array([2.4, 2.1, 2.9, 2.3, 1.8])   # 유도 띠의 예 / derivation-strip example (mu = 2)
print(f"  strip sample {[float(v) for v in ST]}: mean = {ST.mean():.2f}, sum (x-mu)^2 = {((ST - MU) ** 2).sum():.2f}, sum (x-xbar)^2 = {((ST - ST.mean()) ** 2).sum():.2f}, n (xbar-mu)^2 = {5 * (ST.mean() - MU) ** 2:.2f}")
print("  two readings 2.3, 1.8: S^2 =", round(np.var([2.3, 1.8], ddof=1), 4), " divide by n:", round(np.var([2.3, 1.8]), 4))

print("== 3 z intervals")
for conf in [0.80, 0.90, 0.95, 0.99, 0.999]:
    print(f"  conf {conf}: z = {zq(conf):.4f}")
print("  z_0.025 exact =", round(zq(0.95), 6))
se10 = SIG / sqrt(10)
for conf in [0.90, 0.95, 0.99]:
    m = zq(conf) * se10
    print(f"  data xbar = {xbar:.2f}, sigma 0.5 known, n=10, conf {conf}: SE = {se10:.4f}, margin = {m:.4f}, CI = [{xbar - m:.3f}, {xbar + m:.3f}]")
for nn in [4, 10, 16, 40]:
    m = 1.96 * SIG / sqrt(nn)
    print(f"  n={nn}: 95% margin = {m:.4f}")

print("== 4 t intervals")
for df in [1, 2, 4, 9, 15, 29, 39]:
    print(f"  t_0.975,{df} = {tq(0.95, df):.4f}")
s = sqrt(ss / (n - 1)); t9 = tq(0.95, 9)
mt = t9 * s / sqrt(n); mz = 1.96 * s / sqrt(n)
print(f"  data: s/sqrt(n) = {s / sqrt(n):.5f}, t-margin = {mt:.4f}, CI = [{xbar - mt:.3f}, {xbar + mt:.3f}]")
print(f"  wrong 1.96 * s/sqrt(n) = {mz:.4f}, CI = [{xbar - mz:.3f}, {xbar + mz:.3f}]")
for nn in [2, 3, 5, 10, 30]:
    print(f"  n={nn}: coverage of 1.96*s/sqrt(n) = P(|T_{nn - 1}| <= 1.96) = {1 - 2 * stats.t.sf(1.96, nn - 1):.4f};  t/z ratio = {tq(0.95, nn - 1) / 1.96:.3f}")
print(f"  n=30, s = {s:.4f}: t_0.975,29 = {tq(0.95, 29):.4f}, margin = {tq(0.95, 29) * s / sqrt(30):.4f}")
print(f"  tail P(|T_4| > 2.776) = {2 * stats.t.sf(2.7764, 4):.4f};  P(|Z| > 2.776) = {2 * Q(2.7764):.5f}")

print("== 5 coverage of 100 intervals")
b = stats.binom(100, 0.05)
print(f"  misses ~ Bin(100, 0.05): mean {b.mean():.1f}, sd {b.std():.3f}, P(=5) = {b.pmf(5):.4f}, P(2..8) = {b.cdf(8) - b.cdf(1):.4f}, P(>=10) = {b.sf(9):.4f}, P(0) = {b.pmf(0):.4f}")

print("== 6 sample size and BER")
for conf, E in [(0.95, 0.1), (0.95, 0.05), (0.99, 0.1), (0.90, 0.1)]:
    nn = (zq(conf) * SIG / E) ** 2
    print(f"  sigma 0.5, E = {E}, conf {conf}: n = (z sigma/E)^2 = {nn:.2f} -> {ceil(nn)}")
k, N = 37, 10 ** 6
ph = k / N; se = sqrt(ph * (1 - ph) / N)
print(f"  BER: k={k}, N={N}: phat = {ph:.2e}, SE = {se:.4e}, margin = {1.96 * se:.4e}, CI = [{ph - 1.96 * se:.3e}, {ph + 1.96 * se:.3e}], rel half-width 1.96/sqrt(k) = {1.96 / sqrt(k):.4f}")
for r in [0.5, 0.2, 0.1]:
    print(f"  errors to count for +-{r:.0%} at 95%: (1.96/r)^2 = {(1.96 / r) ** 2:.2f}")
for p, r in [(1e-4, 0.2), (1e-6, 0.2)]:
    NN = zq(0.95) ** 2 * (1 - p) / (p * r ** 2)
    print(f"  p={p:g}, rel +-{r}: N = z^2 (1-p)/(p r^2) = {NN:.4g} bits, expected errors {NN * p:.1f}")
print(f"  zero errors: 95% upper bound = 1 - 0.05^(1/N) ~ -ln(0.05)/N = {-log(0.05):.4f}/N")
for target, rate in [(1e-9, 10e9), (1e-12, 10e9)]:
    NN = -log(0.05) / target
    print(f"  claim BER < {target:g}: N = {NN:.4g} bits; at {rate:.0e} b/s: {NN / rate:.4g} s")
print("  exact vs approx for N = 1e6:", 1 - 0.05 ** (1 / 1e6), -log(0.05) / 1e6)

print("== 7 0/1 decision (OOK: 0 -> 0 mV, 1 -> A = 3 mV, sigma = 1 mV)")
A, s7 = 3.0, 1.0
g_ml = A / 2
print(f"  ML threshold {g_ml}: alpha = beta = Q(1.5) = {Q(1.5):.4f}, Pe = {Q(1.5):.4f}")
for p0 in [0.5, 0.8, 0.9, 0.99]:
    p1 = 1 - p0
    g = A / 2 + s7 ** 2 / A * log(p0 / p1)
    al, be = Q(g / s7), Phi((g - A) / s7)
    pe = p0 * al + p1 * be
    pe_ml = p0 * Q(g_ml / s7) + p1 * Phi((g_ml - A) / s7)
    print(f"  pi0={p0}: MAP gamma = {g:.4f}, alpha = {al:.4f}, beta = {be:.4f}, Pe(MAP) = {pe:.4f}, Pe(ML thr) = {pe_ml:.4f}, ln(pi0/pi1) = {log(p0 / p1):.4f}")
gnp = stats.norm.isf(0.01)
print(f"  MAP shift for pi0 = 0.9: (sigma^2/A) ln 9 = {log(9) / 3:.4f}, log10(9) = {log10(9):.4f}")
print(f"  NP alpha = 0.01: gamma = Q^-1(0.01) = {gnp:.4f}, beta = Phi({gnp - A:.4f}) = {Phi(gnp - A):.4f}")
gnp5 = stats.norm.isf(0.05)
print(f"  NP alpha = 0.05: gamma = {gnp5:.4f}, beta = {Phi(gnp5 - A):.4f}")
for y in [1.5, 2.0, 2.2324]:
    print(f"  likelihood ratio at y={y}: exp(A y/sigma^2 - A^2/(2 sigma^2)) = {exp(A * y - A ** 2 / 2):.4f}")
# 그림의 오류 곡선 최소 / minimum of the error curve in the figure
gs = np.linspace(-1, 5, 60001); pe = 0.9 * Q(gs) + 0.1 * Phi(gs - A)
print(f"  numeric argmin Pe (pi0 = 0.9): {gs[pe.argmin()]:.4f}, min Pe = {pe.min():.4f}")

print("== 8 p-values (H0: offset = 0, sigma = 0.5 mV, n = 25)")
se25 = SIG / sqrt(25)
for xb in [0.21, 0.15, 0.30]:
    z = xb / se25
    print(f"  xbar = {xb}: z = {z:.2f}, two-sided p = 2Q(|z|) = {2 * Q(abs(z)):.4f}, 95% CI = [{xb - 1.96 * se25:.3f}, {xb + 1.96 * se25:.3f}]")
for d in [0.1, 0.2, 0.3]:
    sh = d / se25
    print(f"  power (alpha 0.05) for true offset {d}: Q(1.96 - {sh:.0f}) + Q(1.96 + {sh:.0f}) = {Q(1.96 - sh) + Q(1.96 + sh):.4f}")
print("  under H0, P(p < 0.05) = 0.05; P(p < 0.01) = 0.01")

print("== problems")
print(f"  P1: SE = {2 / sqrt(25):.2f}, P(|Xbar-mu| > 1) = 2Q(2.5) = {2 * Q(2.5):.4f}")
p2 = np.array([4.1, 3.8, 4.4, 4.0, 3.7])
print(f"  P2: sum = {p2.sum():.1f}, mean = {p2.mean():.2f}, deviations = {[round(float(v), 2) for v in p2 - p2.mean()]}, SS = {((p2 - p2.mean()) ** 2).sum():.4f}, s^2 = {p2.var(ddof=1):.4f}, s = {p2.std(ddof=1):.5f}, SS/n = {p2.var():.4f}")
m3 = 1.96 * 3 / 6
print(f"  P3: SE = {3 / 6:.2f}, margin = {m3:.4f}, CI = [{50.2 - m3:.2f}, {50.2 + m3:.2f}]")
t4 = tq(0.95, 4); m4 = t4 * p2.std(ddof=1) / sqrt(5)
print(f"  P4: t_0.975,4 = {t4:.4f}, margin = {m4:.4f}, CI = [{4.0 - m4:.3f}, {4.0 + m4:.3f}]")
n5 = (zq(0.99) * 4 / 0.5) ** 2
print(f"  P5: n = (2.5758*4/0.5)^2 = {n5:.2f} -> {ceil(n5)}")
ph6, N6 = 12 / 1e8, 1e8; se6 = sqrt(ph6 * (1 - ph6) / N6)
print(f"  P6: phat = {ph6:.2e}, SE = {se6:.4e}, margin = {1.96 * se6:.4e}, CI = [{ph6 - 1.96 * se6:.3e}, {ph6 + 1.96 * se6:.3e}], rel = {1.96 / sqrt(12):.3f}")
A7, s7b = 2.0, 0.5
print(f"  P7: ML thr 1.0: Pe = Q(2) = {Q(2):.5f}")
g7 = A7 / 2 + s7b ** 2 / A7 * log(0.75 / 0.25); a7, b7 = Q(g7 / s7b), Phi((g7 - A7) / s7b)
print(f"  P7: pi1 = 0.25: MAP gamma = {g7:.4f}, alpha = Q({g7 / s7b:.4f}) = {a7:.5f}, beta = Phi({(g7 - A7) / s7b:.4f}) = {b7:.5f}, Pe = {0.75 * a7 + 0.25 * b7:.5f}, Pe(ML thr) = {0.75 * Q(2) + 0.25 * Q(2):.5f}")

print("== exam")
print("  E1: Var of (X1+2X2)/3 = 5/9 sigma^2 =", round(5 / 9, 4), "; mean of (X1+X2+X3)/2 = 1.5 mu")
mE2 = 1.96 * 5 / sqrt(20); mE2b = zq(0.99) * 5 / sqrt(20)
print(f"  E2: SE = {5 / sqrt(20):.4f}, 95% margin = {mE2:.4f}, CI = [{1003.4 - mE2:.2f}, {1003.4 + mE2:.2f}]; 99% margin = {mE2b:.4f}, CI = [{1003.4 - mE2b:.2f}, {1003.4 + mE2b:.2f}]")
t7 = tq(0.95, 7); mE3 = t7 * 1.8 / sqrt(8)
print(f"  E3: t_0.975,7 = {t7:.4f}, SE = {1.8 / sqrt(8):.4f}, margin = {mE3:.4f}, CI = [{12.6 - mE3:.3f}, {12.6 + mE3:.3f}]")
nE4 = 1.96 ** 2 * 0.25 / 0.01 ** 2; nE4b = 1.96 ** 2 * 0.02 * 0.98 / 0.01 ** 2
print(f"  E4: worst case n = {nE4:.2f} -> {ceil(nE4)};  p ~ 0.02: n = {nE4b:.2f} -> {ceil(nE4b)}")
A5, s5 = 1.0, 0.4
g5 = A5 / 2 + s5 ** 2 / A5 * log(0.8 / 0.2); a5, b5 = Q(g5 / s5), Phi((g5 - A5) / s5)
print(f"  E5: ML thr 0.5: alpha = beta = Q(1.25) = {Q(1.25):.5f}; MAP gamma = {g5:.5f} (shift {s5 ** 2 / A5 * log(4):.5f}), alpha = Q({g5 / s5:.4f}) = {a5:.5f}, beta = Phi({(g5 - A5) / s5:.4f}) = {b5:.5f}, Pe = {0.8 * a5 + 0.2 * b5:.5f}")
seE6 = 0.8 / 4; zE6 = 0.45 / seE6
print(f"  E6: SE = {seE6}, z = {zE6:.2f}, p = {2 * Q(zE6):.5f}, 95% CI = [{0.45 - 1.96 * seE6:.3f}, {0.45 + 1.96 * seE6:.3f}], 99% CI = [{0.45 - zq(0.99) * seE6:.3f}, {0.45 + zq(0.99) * seE6:.3f}]")

# 학습자 검토 (2026-12-23)에서 더한 유도의 숫자 / numbers of the derivations added in the learner review
from scipy import stats as _st
import math as _m
print("review: rule of three -ln 0.05 =", round(-_m.log(0.05), 4), " (1 - p)^N vs e^-Np at p = 3/N, N = 1e6:", round((1 - 3e-6) ** 1e6, 5), round(_m.exp(-3), 5))
print("review: 96.04 x 4 =", round(96.04 * 4, 2), " exact z:", round((_st.norm.ppf(0.975) * 0.5 / 0.05) ** 2, 2))
print("review: (2.5758 x 8)^2 =", round((2.5758 * 8) ** 2, 2), " exact z:", round((_st.norm.ppf(0.995) * 8) ** 2, 2))
print("review: Phi(-1.7253) =", round(_st.norm.cdf(-1.7253), 5), " 0.75 x 0.01146 + 0.25 x 0.04224 =", round(0.75 * 0.01146 + 0.25 * 0.04224, 5))
print("review: Phi(-0.6955) =", round(_st.norm.cdf(-0.6955), 5), " P_e =", round(0.8 * 0.03558 + 0.2 * 0.24337, 5))
print("review: power at 1 SE: Q(0.96) + Q(2.96) =", round(_st.norm.sf(0.96) + _st.norm.sf(2.96), 4), " P(|N(1,1)| > 1.96) =", round(_st.norm.sf(1.96 - 1) + _st.norm.cdf(-1.96 - 1), 4))
print("review: relative error 1.96 sqrt((1-p)/(Np)) for k = 37, N = 1e6:", round(1.96 * _m.sqrt((1 - 3.7e-5) / 37), 4), " 1.96/sqrt(37) =", round(1.96 / _m.sqrt(37), 4))
_A, _s, _y = 3.0, 1.0, 2.1
print("review: f1/f0 vs e^((Ay - A^2/2)/s^2):", round(_st.norm.pdf(_y, _A, _s) / _st.norm.pdf(_y, 0, _s), 6), round(_m.exp((_A * _y - _A ** 2 / 2) / _s ** 2), 6))
print("review: P(-1.96 <= Z <= 1.96) =", round(_st.norm.cdf(1.96) - _st.norm.cdf(-1.96), 6), " t.ppf(0.975, 9) =", round(_st.t.ppf(0.975, 9), 4))
print("review: n for +-0.01 at p = 0.02:", round(1.96 ** 2 * 0.02 * 0.98 / 0.01 ** 2, 2), " at p = 0.5:", round(1.96 ** 2 * 0.25 / 0.01 ** 2, 2))
