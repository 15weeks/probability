# 12장의 모든 숫자를 다시 계산한다 (conditional expectation, tower, conditional variance, MMSE, LMMSE, BPSK tanh, Gaussian shrink, 순차 추정)
# Recompute every number in chapter 12 (conditional expectation, tower, conditional variance, MMSE, LMMSE, BPSK tanh, Gaussian shrinkage, sequential estimation)
# 실행 / run: python3 tools/ch12_numbers.py   (numpy, scipy)
from fractions import Fraction as F
from math import tanh, exp, sqrt, log10, erf
import numpy as np
from scipy import integrate, stats

Q = lambda x: stats.norm.sf(x)
phi = lambda x, s: np.exp(-0.5 * (x / s) ** 2) / (s * sqrt(2 * np.pi))

# ---------- 모델 세 개 (그림 1, 5) / the three models (figures 1, 5) ----------
SX, SN = 1.0, 0.75            # Gaussian signal + noise
SB = 0.7                      # BPSK noise sd
SP = 0.5                      # 4-PAM noise sd
LEV = np.array([-3.0, -1.0, 1.0, 3.0])

def g_bpsk(y, s=SB): return np.tanh(y / s ** 2)
def g_pam(y, s=SP):
    w = np.exp(-(np.subtract.outer(np.atleast_1d(y), LEV)) ** 2 / (2 * s * s))
    return (w * LEV).sum(1) / w.sum(1)
def fy_bpsk(y, s=SB): return 0.5 * phi(y - 1, s) + 0.5 * phi(y + 1, s)
def fy_pam(y, s=SP): return sum(0.25 * phi(y - x, s) for x in LEV)

def mmse_bpsk(s):
    v, _ = integrate.quad(lambda y: (1 - np.tanh(y / s ** 2) ** 2) * fy_bpsk(y, s), -1 - 12 * s, 1 + 12 * s, limit=400)
    return v
def mmse_bpsk_check(s):   # 1 − E[tanh((1 + N)/σ²)] (직교성으로 같은 값 / equal by orthogonality)
    v, _ = integrate.quad(lambda n: np.tanh((1 + n) / s ** 2) * phi(n, s), -12 * s, 12 * s, limit=400)
    return 1 - v
def mmse_pam(s):
    v, _ = integrate.quad(lambda y: float(g_pam(y, s)[0]) ** 2 * fy_pam(y, s), -3 - 12 * s, 3 + 12 * s, limit=600)
    return 5 - v

print("== §1 slice means")
k = SX ** 2 / (SX ** 2 + SN ** 2)
print(f"  Gaussian: sx={SX} sn={SN}: Var(Y) = {SX**2 + SN**2}, sd(Y) = {sqrt(SX**2 + SN**2)}, rho = {SX / sqrt(SX**2 + SN**2):.4f}, k = slope = {k:.4f}")
print(f"  Gaussian: E[X|Y=0.8] = {k * 0.8:.4f}, Var(X|Y) = {SX**2 * SN**2 / (SX**2 + SN**2):.4f}")
print(f"  BPSK s={SB}: s^2 = {SB**2:.2f}, E[X|Y=0.8] = tanh(0.8/0.49) = tanh({0.8 / 0.49:.4f}) = {tanh(0.8 / 0.49):.4f}, P(X=1|Y=0.8) = {(1 + tanh(0.8 / 0.49)) / 2:.4f}")
for y in [0.0, 0.5, 1.0, 2.0]:
    print(f"  4-PAM s={SP}: E[X|Y={y}] = {float(g_pam(y)[0]):.4f}")
p = 0.6
print(f"  event: geometric p={p}: E[X] = {1 / p:.4f}, E[X | X > 2] = 2 + 1/p = {2 + 1 / p:.4f}")

print("== §2 tower")
Ns, PN = np.array([1000, 2000, 4000]), np.array([0.5, 0.3, 0.2])
pb = 1e-3
EN = (Ns * PN).sum(); EN2 = (Ns ** 2 * PN).sum(); VN = EN2 - EN ** 2
print(f"  packets: E[N] = {EN}, E[N^2] = {EN2:.0f}, Var(N) = {VN:.0f}, sd(N) = {sqrt(VN):.2f}")
print(f"  p = {pb}: E[X|N] = {pb * Ns}, E[X] = p E[N] = {pb * EN:.4f}")
for pp in [0.5e-3, 2e-3]:
    print(f"  p = {pp}: E[X|N] = {pp * Ns}, E[X] = {pp * EN:.4f}")
pg, qg, qb = 0.7, 0.9, 0.4
EX2s = pg / qg + (1 - pg) / qb
print(f"  two-state channel: P(good)={pg}, p_good={qg}, p_bad={qb}: E[X|good] = {1 / qg:.4f}, E[X|bad] = {1 / qb:.4f}, "
      f"terms {pg / qg:.4f} + {(1 - pg) / qb:.4f}, E[X] = {EX2s:.4f}")
lam, eta = 50, 0.8
print(f"  photons: lambda={lam}, eta={eta}: E[X] = {lam * eta:.1f}")

print("== §3 variance decomposition")
sh, mu, sd = np.array([0.5, 0.3, 0.2]), np.array([99.0, 100.0, 102.5]), np.array([0.5, 1.0, 1.5])
EX = (sh * mu).sum(); between = (sh * (mu - EX) ** 2).sum(); within = (sh * sd ** 2).sum(); tot = between + within
print(f"  resistors: shares {sh}, means {mu}, sds {sd}")
print(f"  E[X] = {EX:.4f}, Var(E[X|Y]) = {between:.4f}, E[Var(X|Y)] = {within:.4f}, Var(X) = {tot:.4f}, sd(X) = {sqrt(tot):.4f}, explained = {between / tot:.4f} = {F(between).limit_denominator(100) / F(tot).limit_denominator(1000)}")
for b, w in [(0, 1), (2, 1), (1, 0.5)]:
    bb = between * b * b; ww = within * w * w
    print(f"    scales b={b}, w={w}: between {bb:.4f}, within {ww:.4f}, total {bb + ww:.4f}")
Ew = pb * (1 - pb) * EN; Vb = pb ** 2 * VN
print(f"  packets: E[Var(X|N)] = p(1-p)E[N] = {Ew:.4f}, Var(E[X|N]) = p^2 Var(N) = {Vb:.4f}, Var(X) = {Ew + Vb:.4f}, fixed N=1900: {1900 * pb * (1 - pb):.4f}")
print(f"  photons: within = lam eta (1-eta) = {lam * eta * (1 - eta):.4f}, between = eta^2 lam = {eta ** 2 * lam:.4f}, total = {lam * eta * (1 - eta) + eta ** 2 * lam:.4f}")

print("== §4 MMSE")
yb = 0.8; t = tanh(yb / SB ** 2); vcond = 1 - t * t
print(f"  BPSK unobserved: best c = 0, MSE = Var(X) = 1; c = 0.5 -> MSE = 1 + 0.25 = {1 + 0.25}")
print(f"  BPSK y=0.8: best c = {t:.4f}, Var(X|Y=0.8) = 1 - tanh^2 = {vcond:.4f}")
print(f"  guess c=1 (hard): MSE = {vcond:.4f} + ({1 - t:.4f})^2 = {vcond + (1 - t) ** 2:.4f}")
print(f"  guess c=0.5 given y=0.8: MSE = {vcond + (0.5 - t) ** 2:.4f}")
print(f"  resistors: no line info MSE = {tot:.4f}, with line MSE = {within:.4f}, ratio = {within / tot:.4f}")

print("== §5 LMMSE")
print(f"  Gaussian: b = {k:.4f}, LMMSE MSE = sx^2 (1 - rho^2) = {SX**2 * (1 - SX**2 / (SX**2 + SN**2)):.4f}; X^=Y MSE = sn^2 = {SN**2:.4f}")
bB = 1 / (1 + SB ** 2)
print(f"  BPSK s=0.7: Var(Y) = {1 + SB**2:.2f}, b = {bB:.4f}, rho^2 = {bB:.4f}, LMMSE MSE = {SB**2 / (1 + SB**2):.4f}, MMSE = {mmse_bpsk(SB):.4f} (check {mmse_bpsk_check(SB):.4f}), X^=Y MSE = {SB**2:.4f}")
bP = 5 / (5 + SP ** 2)
print(f"  4-PAM s=0.5: Var(X) = 5, Var(Y) = {5 + SP**2}, b = {bP:.4f}, LMMSE MSE = {5 * SP**2 / (5 + SP**2):.4f}, MMSE = {mmse_pam(SP):.4f}, X^=Y MSE = {SP**2:.4f}")
EXt, sXt, EYt, sYt, rt = 60, 8, 60, 10, 0.9
bt = rt * sXt / sYt
print(f"  chip temperature: b = {bt:.4f}, Xhat(Y=75) = {EXt + bt * (75 - EYt):.4f}, MSE = {sXt**2 * (1 - rt**2):.4f}, RMSE = {sqrt(sXt**2 * (1 - rt**2)):.4f}, without Y: MSE {sXt**2}")

print("== §6 BPSK tanh vs line")
for s in [0.5, 0.7, 1.0, 2.0]:
    print(f"  s={s}: SNR 1/s^2 = {1 / s**2:.4f} ({10 * log10(1 / s**2):.2f} dB), MMSE {mmse_bpsk(s):.4f}, LMMSE {s**2 / (1 + s**2):.4f} (slope {1 / (1 + s**2):.4f}), "
          f"hard 4Q(1/s) = {4 * Q(1 / s):.4f} (Q = {Q(1 / s):.4f})")
yv = 0.8
print(f"  s=0.7 y=0.8: LLR 2y/s^2 = {2 * yv / SB**2:.4f}, P(X=1|y) = {1 / (1 + exp(-2 * yv / SB**2)):.4f}, tanh = {tanh(yv / SB**2):.4f}, line = {yv / (1 + SB**2):.4f}")
# s = 2, small y: tanh(y/4) vs y/5
for yy in [0.5, 1.0]:
    print(f"  s=2 y={yy}: tanh(y/4) = {tanh(yy / 4):.4f}, y/4 = {yy / 4:.4f}, LMMSE y/5 = {yy / 5:.4f}")
# 어디서 sign이 0을 추측하는 것보다 나빠지나 / where hard decisions become worse than guessing 0: 4Q(1/s) = 1
from scipy.optimize import brentq
s_cross = brentq(lambda s: 4 * Q(1 / s) - 1, 0.3, 3)
print(f"  4Q(1/s) = 1 at s = {s_cross:.4f} (SNR {10 * log10(1 / s_cross**2):.2f} dB)")

print("== §7 Gaussian shrink")
sx, sn, y = 2.0, 3.0, 5.0
kk = sx**2 / (sx**2 + sn**2); post = sx**2 * sn**2 / (sx**2 + sn**2)
print(f"  offset sx={sx} sn={sn} y={y}: k = {F(4, 13)} = {kk:.4f}, xhat = {kk * y:.4f}, post var = {F(36, 13)} = {post:.4f}, post sd = {sqrt(post):.4f}")
print(f"  precisions: 1/sx^2 = {1 / sx**2:.4f}, 1/sn^2 = {1 / sn**2:.4f}, sum = {1 / sx**2 + 1 / sn**2:.4f}, 1/sum = {1 / (1 / sx**2 + 1 / sn**2):.4f}")
sn2 = 1.0; k2 = sx**2 / (sx**2 + sn2**2)
print(f"  sn=1: k = {k2:.4f}, xhat = {k2 * y:.4f}, post sd = {sqrt(sx**2 * sn2**2 / (sx**2 + sn2**2)):.4f}")
print(f"  MSEs: believe Y = sn^2 = {sn**2}, ignore Y = sx^2 = {sx**2}, MMSE = {post:.4f}")

print("== §8 sequential")
P = sx ** 2
for n in range(1, 11):
    K = P / (P + sn ** 2); P = (1 - K) * P
    Pn = 1 / (1 / sx**2 + n / sn**2)
    print(f"  n={n}: K_n = {K:.4f}, P_n = {P:.4f} (closed {Pn:.4f}), sd {sqrt(P):.4f}, gain on mean sx^2/(sx^2+sn^2/n) = {sx**2 / (sx**2 + sn**2 / n):.4f}, sample-mean var {sn**2 / n:.4f} (sd {sqrt(sn**2 / n):.4f})")
n34 = next(n for n in range(1, 200) if 1 / (1 / sx**2 + n / sn**2) <= 0.25)
nm = next(n for n in range(1, 200) if sn**2 / n <= 0.25)
print(f"  sd <= 0.5 mV: MMSE needs n = {n34} (P = {1 / (1 / sx**2 + n34 / sn**2):.4f}; n-1 gives {1 / (1 / sx**2 + (n34 - 1) / sn**2):.4f}), sample mean needs n = {nm} (var {sn**2 / nm:.4f})")
for n in [20, 40]:
    print(f"  n={n}: P_n = {1 / (1 / sx**2 + n / sn**2):.4f}, sd {sqrt(1 / (1 / sx**2 + n / sn**2)):.4f}; sample-mean sd {sqrt(sn**2 / n):.4f}")

print("== problems")
# P1 two-state channel
print(f"  P1: 0.6/0.8 + 0.4/0.3 = {0.6 / 0.8:.4f} + {0.4 / 0.3:.4f} = {0.6 / 0.8 + 0.4 / 0.3:.4f}")
# P2 binary channel table
print(f"  P2: E[X|Y=1] = 0.4/0.5 = {0.4 / 0.5}, E[X|Y=0] = 0.1/0.5 = {0.1 / 0.5}, tower 0.5*0.2 + 0.5*0.8 = {0.5 * 0.2 + 0.5 * 0.8}")
# P3 random sum of packet sizes: N ~ Poisson(4), B mean 1500 sd 500
lamN, mB, sB = 4, 1500, 500
ES = lamN * mB; VS = lamN * sB**2 + lamN * mB**2
print(f"  P3: E[S] = {ES}, Var = E[N]Var(B) + Var(N)E[B]^2 = {lamN * sB**2} + {lamN * mB**2} = {VS}, sd = {sqrt(VS):.1f}")
# P4 two lots
print(f"  P4: E[X] = 12, between = {0.5 * 4 + 0.5 * 4}, within = {(1 + 4) / 2}, total = {0.5 * 4 + 0.5 * 4 + (1 + 4) / 2}")
# P5 LMMSE numbers
print(f"  P5: b = 1.2/1 = 1.2, Xhat = 2 + 1.2Y, MSE = 4 - 1.44 = {4 - 1.44:.2f}, rho = {1.2 / (2 * 1):.2f}, Xhat(Y=1.5) = {2 + 1.2 * 1.5:.2f}")
# P6 BPSK s=0.5 y=0.3
print(f"  P6: tanh(0.3/0.25) = tanh(1.2) = {tanh(1.2):.4f}, LMMSE 0.3/1.25 = {0.3 / 1.25:.4f}, P(X=1|y) = {(1 + tanh(1.2)) / 2:.4f}")
# P7 Gaussian prior 10, 3; noise 4; y = 16
k7 = 9 / 25
print(f"  P7: k = 9/25 = {k7}, xhat = 10 + 0.36*6 = {10 + k7 * 6:.2f}, post var = {9 * 16 / 25:.2f}, sd = {sqrt(9 * 16 / 25):.2f}")

print("== exam")
# E1 joint table
tab = {(0, 0): .2, (1, 0): .2, (2, 0): .1, (0, 1): .1, (1, 1): .1, (2, 1): .3}
for yv in (0, 1):
    py = sum(v for (x, y_), v in tab.items() if y_ == yv)
    m1 = sum(x * v for (x, y_), v in tab.items() if y_ == yv) / py
    m2 = sum(x * x * v for (x, y_), v in tab.items() if y_ == yv) / py
    print(f"  E1: P(Y={yv}) = {py:.1f}, E[X|Y={yv}] = {m1:.4f}, E[X^2|Y={yv}] = {m2:.4f}, Var(X|Y={yv}) = {m2 - m1 * m1:.4f}")
EXe = sum(x * v for (x, y_), v in tab.items()); EX2e = sum(x * x * v for (x, y_), v in tab.items())
print(f"  E1: E[X] = {EXe:.4f}, E[X^2] = {EX2e:.4f}, Var(X) = {EX2e - EXe**2:.4f}, E[Var] = {0.5 * 0.56 + 0.5 * 0.64:.4f}, Var(E) = {0.5 * (0.8 - 1.1)**2 + 0.5 * (1.4 - 1.1)**2:.4f}")
# E2 compound Poisson: N ~ Poisson(3), Q mean 2 var 1
print(f"  E2: E[S] = 3*2 = 6, Var(S) = E[N]Var(Q) + Var(N)E[Q]^2 = 3*1 + 3*4 = {3 * 1 + 3 * 4} = lam E[Q^2] = {3 * (1 + 4)}, sd = {sqrt(15):.4f}")
# E3 LMMSE: E[X]=5, Var X = 9, E[Y]=2, Var Y = 4, Cov = 3
b3 = 3 / 4
print(f"  E3: b = {b3}, Xhat = 5 + 0.75(Y - 2), Y=4 -> {5 + b3 * 2:.2f}, MSE = 9 - 9/4 = {9 - 9 / 4:.2f}, rho = {3 / (3 * 2):.2f}, rho^2 = {0.25:.2f}")
# E4: prior N(0, 4^2)?? sx=4, sn=2 -> k, post; readings for sd <= 0.5
sx4, sn4 = 4.0, 2.0
k4 = sx4**2 / (sx4**2 + sn4**2); p4 = sx4**2 * sn4**2 / (sx4**2 + sn4**2)
n4 = next(n for n in range(1, 500) if 1 / (1 / sx4**2 + n / sn4**2) <= 0.25)
print(f"  E4: k = {k4:.2f}, y = 3 -> xhat = {k4 * 3:.2f}, post var = {p4:.2f}, sd = {sqrt(p4):.4f}; sd <= 0.5 needs n = {n4} (P = {1 / (1 / sx4**2 + n4 / sn4**2):.4f}, n-1: {1 / (1 / sx4**2 + (n4 - 1) / sn4**2):.4f})")
# E5 BPSK s = 0.6, y = 0.3
s5 = 0.6
print(f"  E5: s=0.6: y/s^2 = {0.3 / 0.36:.4f}, tanh = {tanh(0.3 / 0.36):.4f}, P(X=1|y) = {(1 + tanh(0.3 / 0.36)) / 2:.4f}, hard MSE 4Q(1/0.6) = {4 * Q(1 / 0.6):.4f} (Q = {Q(1 / 0.6):.4f}), MMSE = {mmse_bpsk(s5):.4f}, LMMSE = {s5**2 / (1 + s5**2):.4f}")
# E6 X uniform on {-1,0,1}, Y = X^2
print(f"  E6: Cov(X, X^2) = E[X^3] = 0, E[X|Y] = 0, MSE = Var(X) = {F(2, 3)} = {2 / 3:.4f}, P(Y=1) = 2/3")

print("== figure-axis helpers")
print(f"  BPSK curve values s=0.7: tanh(1/0.49) = {tanh(1 / 0.49):.4f}, tanh(2/0.49) = {tanh(2 / 0.49):.4f}")

# ---------- 학습자 검토 뒤 더한 숫자 (1절 높이, 3절 Var(L), 4절 항등식, 6절 σ 경계, 7절 precision 평균, 8절 K_9, P3, P6, E2) ----------
# ---------- numbers added after the learner review (heights, Var(L), the identity, σ threshold, precision average, K_9, P3, P6, E2) ----------
print("== review additions")
h1, h2 = np.exp(-(0.8 - 1) ** 2 / (2 * 0.49)), np.exp(-(0.8 + 1) ** 2 / (2 * 0.49))
print("  section 1: heights", f"{h1:.4f}", f"{h2:.4f}", " P =", f"{h1 / (h1 + h2):.4f}", " k = 1/(1 + 0.75^2) =", round(1 / (1 + 0.75 ** 2), 4), " spread =", round(1 - 1 / (1 + 0.75 ** 2), 4))
EL2 = 0.5 * 1000 ** 2 + 0.3 * 2000 ** 2 + 0.2 * 4000 ** 2
print("  section 3: E[L^2] =", EL2, " Var(L) =", EL2 - 1900 ** 2, " within =", round(1900 * 0.001 * 0.999, 6), " resistor mean =", 0.5 * 99 + 0.3 * 100 + 0.2 * 102.5)
xs, ps = np.array([1.0, -1.0]), np.array([0.9632, 0.0368]); c0 = 0.5; mu = (xs * ps).sum()
print("  section 4: E[(X-c)^2] =", round(((xs - c0) ** 2 * ps).sum(), 6), " Var + (c-mu)^2 =", round(((xs - mu) ** 2 * ps).sum() + (c0 - mu) ** 2, 6), " 1 - tanh^2(0.8/0.49) =", f"{1 - np.tanh(0.8 / 0.49) ** 2:.4f}")
from scipy.optimize import brentq
sig = brentq(lambda s_: 4 * stats.norm.sf(1 / s_) - 1, 0.5, 5)
print("  section 6: 4Q(1/sigma) = 1 at sigma =", f"{sig:.4f}", " 1/sigma =", f"{1 / sig:.4f}", " tanh identity at t = 0.7:", f"{(1 - np.exp(-1.4)) / (1 + np.exp(-1.4)):.6f}", f"{np.tanh(0.7):.6f}")
print("  section 7: precision average (0/4 + 5/9)/(1/4 + 1/9) =", f"{(5 / 9) / (1 / 4 + 1 / 9):.4f}", " = 0 + (4/13)*5 =", f"{4 / 13 * 5:.4f}")
P8 = 1 / (1 / 4 + 8 / 9)
print("  section 8: P_8 =", f"{P8:.4f}", " K_9 = P_8/(P_8 + 9) =", f"{P8 / (P8 + 9):.4f}", " shrink k_9 =", 4 / (4 + 9 / 9))
print("  P3: within =", 4 * 500 ** 2, " between =", 1500 ** 2 * 4, " total =", 4 * 500 ** 2 + 1500 ** 2 * 4, " sd =", f"{np.sqrt(1e7):.1f}")
print("  P6: (1 + tanh 1.2)/2 =", f"{(1 + np.tanh(1.2)) / 2:.4f}", "  E2: sqrt(15) =", f"{np.sqrt(15):.3f}", "  E5: 4Q(1/0.6) =", f"{4 * stats.norm.sf(1 / 0.6):.4f}")
print("  chip: 64*(1 - 0.81) =", round(64 * (1 - 0.81), 4), " sqrt =", f"{np.sqrt(12.16):.4f}")
