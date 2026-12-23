# 8장의 모든 숫자를 다시 계산한다 (Gaussian PDF, standardization, Φ와 Q, 깊은 tail와 Q⁻¹, thermal noise, BPSK, BER 곡선, MAP threshold)
# Recompute every number in chapter 8 (Gaussian PDF, standardizing, Φ and Q, deep tails and Q⁻¹, thermal noise, BPSK, the BER curve, the MAP threshold)
# 실행 / run: python3 tools/ch08_numbers.py   (numpy, scipy)
from math import sqrt, pi, exp, log, log10, comb
from scipy.stats import norm, binom

Q, Qinv, Phi, PhiInv = norm.sf, norm.isf, norm.cdf, norm.ppf
phi = norm.pdf
dB = lambda x: 10 * log10(x)
lin = lambda d: 10 ** (d / 10)

print("== 1 Gaussian PDF")
print("  1/sqrt(2 pi) =", round(1 / sqrt(2 * pi), 6))
for s in (1, 0.5, 2, 0.1, 0.4, 2.5):
    print(f"  peak for sigma={s}: {1 / (s * sqrt(2 * pi)):.4f}")
print("  e^-1/2 =", round(exp(-0.5), 4), " e^-2 =", round(exp(-2), 4), " e^-4.5 =", round(exp(-4.5), 4))
print("  FWHM factor 2 sqrt(2 ln 2) =", round(2 * sqrt(2 * log(2)), 4))
# 센서 / sensor X ~ N(5.0, 0.1^2)
print("  sensor N(5, 0.1^2): peak =", round(1 / (0.1 * sqrt(2 * pi)), 3), " P(4.99<X<=5.01) =", round(2 * Phi(0.1) - 1, 5),
      " approx f(5)*0.02 =", round(0.02 / (0.1 * sqrt(2 * pi)), 5))
from scipy.integrate import quad
print("  area check (mu=1.5, sigma=0.7):", round(quad(lambda x: norm.pdf(x, 1.5, 0.7), -20, 20)[0], 6))

print("== 2 standardizing")
mu, s = 5, 2
print("  N(5,4): P(6<X<=9) = Phi(2)-Phi(0.5) =", round(Phi(2), 4), "-", round(Phi(0.5), 4), "=", round(Phi(2) - Phi(0.5), 4))
print("  strip: x=8 -> z=1.5, Phi(1.5) =", round(Phi(1.5), 4))
print("  battery V ~ N(3.3, 0.05^2): P(V<3.2) = Phi(-2) =", round(Phi(-2), 5))
print("  95th percentile of N(5,4): 5 + 2*", round(PhiInv(0.95), 4), "=", round(5 + 2 * PhiInv(0.95), 3))

print("== 3 Phi and Q")
for z in (0.5, 1, 1.5, 1.645, 1.96, 2, 2.5, 3):
    print(f"  z={z}: Phi={Phi(z):.5f}  Q={Q(z):.6f}  1-2Q={1 - 2 * Q(z):.4f}")
print("  resistor N(1000, 20^2): P(980<R<=1040) = Phi(2)-Phi(-1) =", round(Phi(2) - Phi(-1), 4))

print("== 4 deep tails, Q inverse")
for z in (3, 4, 5, 6, 7):
    print(f"  Q({z}) = {Q(z):.4e}")
print("  Q(4)/Q(5) =", round(Q(4) / Q(5), 1), " Q(5)/Q(6) =", round(Q(5) / Q(6), 1))
for p in (1e-1, 1e-2, 1e-3, 1e-4, 1e-6, 1e-9, 1e-12):
    print(f"  Qinv({p:g}) = {Qinv(p):.4f}")
z = 3
print("  z=3: phi/z =", round(phi(3) / 3, 6), " Q =", round(Q(3), 6), " phi/z*(1-1/z^2) =", round(phi(3) / 3 * (1 - 1 / 9), 6), " 0.5 e^{-z^2/2} =", round(0.5 * exp(-4.5), 6))
# 비교기 / comparator: noise sigma = 1 mV, 10^6 samples per second
rate = 1e6
print("  comparator: Qinv(1e-6) =", round(Qinv(1e-6), 3), "sigma; false triggers/s at 4.753 sigma:", round(Q(Qinv(1e-6)) * rate, 3))
print("  at 6 sigma: Q(6)*1e6 =", round(Q(6) * rate, 6), "per s -> one every", round(1 / (Q(6) * rate), 0), "s =", round(1 / (Q(6) * rate) / 60, 1), "min")
pday = 1 / (86400 * rate)
print("  one false trigger per day: p =", f"{pday:.3e}", " threshold =", round(Qinv(pday), 3), "sigma")

print("== 5 thermal noise")
k, T = 1.380649e-23, 290.0
for R, B in ((1e3, 1e6), (50, 1e6)):
    v = sqrt(4 * k * T * R * B)
    print(f"  R={R:g} ohm, B={B:g} Hz: v_rms = {v:.4e} V = {v * 1e6:.3f} uV")
print("  kT =", f"{k * T:.4e}", "W/Hz =", round(10 * log10(k * T / 1e-3), 2), "dBm/Hz")
print("  P(|v| > 3 v_rms) = 2Q(3) =", round(2 * Q(3), 4))
# ±1 kick 100개 / 100 kicks of ±1: S = 2H - 100, H ~ Bin(100, 1/2)
exact = binom.cdf(55, 100, 0.5) - binom.cdf(44, 100, 0.5)
print("  100 coin kicks: P(|S|<=10) exact =", round(exact, 4), " Gaussian with half step 1-2Q(1.1) =", round(1 - 2 * Q(1.1), 4), " without 1-2Q(1) =", round(1 - 2 * Q(1), 4))
print("  12 uniform(0,1) kicks: var =", 12 / 12, " ; n uniform(-sqrt3,sqrt3) kicks var 1 each")

print("== 6 BPSK (Eb = 1)")
def pb_bpsk(d):
    return Q(sqrt(2 * lin(d)))
for d in (-2, 0, 2, 3, 4, 6, 7, 8, 9, 9.6, 10):
    e = lin(d); sg = sqrt(1 / (2 * e))
    print(f"  {d} dB: Eb/N0={e:.5f}  sigma={sg:.5f}  sqrt(2Eb/N0)={sqrt(2 * e):.4f}  Pb={pb_bpsk(d):.4e}")
d = 6; e = lin(d); sg = sqrt(1 / (2 * e)); tau = 0.2
p1e = Q((1 - tau) / sg); p0e = Q((1 + tau) / sg)
print(f"  6 dB, tau=0.2: P(e|1)=Q({(1 - tau) / sg:.4f})={p1e:.5f}  P(e|0)=Q({(1 + tau) / sg:.4f})={p0e:.6f}  avg={(p1e + p0e) / 2:.5f}  ratio to tau=0: {((p1e + p0e) / 2) / pb_bpsk(6):.2f}")
d = 3; e = lin(d); sg = sqrt(1 / (2 * e))
print(f"  3 dB: sigma^2 = {sg * sg:.5f}")

print("== 7 BER curve, required Eb/N0")
for p in (1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-9):
    z = Qinv(p); e = z * z / 2
    print(f"  BPSK Pb={p:g}: z={z:.4f}  Eb/N0={e:.4f} = {dB(e):.2f} dB   OOK: {dB(z * z):.2f} dB")
print("  BPSK dB from 1e-3 to 1e-6:", round(dB(Qinv(1e-6) ** 2 / 2) - dB(Qinv(1e-3) ** 2 / 2), 2))
for d in range(0, 10):
    print(f"  {d} dB: BPSK {pb_bpsk(d):.4e}   OOK {Q(sqrt(lin(d))):.4e}   bits for 100 errors {100 / pb_bpsk(d):.3g}")
# 링크 / link budget
Pr, Rb, N0 = -105, 1e6, -174
ebn0 = Pr - 10 * log10(Rb) - N0
print("  link: Eb/N0 =", Pr, "-", 10 * log10(Rb), "+", -N0, "=", ebn0, "dB; Pb =", f"{pb_bpsk(ebn0):.3e}", " errors/s =", round(pb_bpsk(ebn0) * Rb, 1))

print("== 8 MAP threshold (A = sqrt(Eb) = 1)")
def map_case(d, p1):
    e = lin(d); s2 = 1 / (2 * e); sg = sqrt(s2); p0 = 1 - p1
    t = s2 / 2 * log(p0 / p1)
    pe = lambda tt: p0 * Q((1 + tt) / sg) + p1 * Q((1 - tt) / sg)
    return s2, sg, t, pe(t), pe(0), pe
for d, p1 in ((3, 0.8), (3, 0.5), (0, 0.8), (3, 0.9), (6, 0.8)):
    s2, sg, t, pet, pe0, pe = map_case(d, p1)
    print(f"  {d} dB, p1={p1}: sigma^2={s2:.5f}  tau*={t:.5f}  Pe(tau*)={pet:.5f}  Pe(0)={pe0:.5f}")
s2, sg, t, pet, pe0, pe = map_case(3, 0.8)
print(f"  detail 3 dB p1=0.8: p0 Q((1+t)/s) = 0.2*Q({(1 + t) / sg:.4f}) = {0.2 * Q((1 + t) / sg):.5f};  p1 Q((1-t)/s) = 0.8*Q({(1 - t) / sg:.4f}) = {0.8 * Q((1 - t) / sg):.5f}")
print("  ln(0.2/0.8) =", round(log(0.25), 4), " ln(0.1/0.9) =", round(log(1 / 9), 4))
# 결정 규칙 그대로 한 번 / brute-force check of the minimum
import numpy as np
ts = np.linspace(-1, 1, 200001); vals = [pe(x) for x in ts[::100]]
print("  brute-force argmin tau ~", round(float(ts[::100][int(np.argmin(vals))]), 3))

print("== problems")
print("  P1: Q(1.5) =", round(Q(1.5), 4), " 1-2Q(1) =", round(1 - 2 * Q(1), 4))
print("  P2: 50 + 5*", round(PhiInv(0.99), 4), "=", round(50 + 5 * PhiInv(0.99), 2))
print("  P3: Q(2.5) =", round(Q(2.5), 5), " 2Q(2.5) =", round(2 * Q(2.5), 5))
print("  P4: 7 dB: sqrt(2Eb/N0) =", round(sqrt(2 * lin(7)), 4), " Pb =", f"{pb_bpsk(7):.4e}")
z = Qinv(1e-4); print("  P5: Qinv(1e-4) =", round(z, 4), " Eb/N0 =", round(z * z / 2, 4), "=", round(dB(z * z / 2), 2), "dB")
zr = 20 / 15; print("  P6: z =", round(zr, 4), " yield =", round(1 - 2 * Q(zr), 4), " sigma for 99% yield = 20 /", round(Qinv(0.005), 4), "=", round(20 / Qinv(0.005), 3))
print("  P7: tau* = 0.25/2 * ln(1/9) =", round(0.25 / 2 * log(1 / 9), 4))

print("== exam")
print("  E1: Phi(-2) =", round(Phi(-2), 4), " Phi(2)-Phi(-1) =", round(Phi(2) - Phi(-1), 4))
print("  E2: Phi(-1) =", round(Phi(-1), 4), " Phi(2) =", round(Phi(2), 4), " -> sigma=2, mu=12")
print("  E3: (see 6 dB tau=0.2 above)")
print("  E4: (see link above)")
print("  E5: (see 3 dB p1=0.8 above)")
p = pb_bpsk(7)
print("  E6: p(7 dB) =", f"{p:.4e}", " P(1000 bits ok) =", round((1 - p) ** 1000, 4))
pmax = 1 - 0.99 ** (1 / 1000); z = Qinv(pmax)
print("  E6: p_max =", f"{pmax:.4e}", " z =", round(z, 4), " Eb/N0 =", round(z * z / 2, 3), "=", round(dB(z * z / 2), 2), "dB")

print("== extra digits (rounding checks)")
print("  0 dB Pe(0) = Q(sqrt2) =", f"{Q(sqrt(2)):.7f}", " Pe(tau*) 0 dB p1=.8 =", f"{map_case(0, 0.8)[3]:.7f}")
print("  6 dB tau=0.2: P(e|0) =", f"{Q(1.2 / sqrt(1 / (2 * lin(6)))):.7f}", " P(e|1) =", f"{Q(0.8 / sqrt(1 / (2 * lin(6)))):.7f}")
print("  E1: regulator N(1.2, 0.02^2), 1.16..1.25: Phi(2.5) - Phi(-2) =", f"{Phi(2.5):.5f} - {Phi(-2):.5f} = {Phi(2.5) - Phi(-2):.4f}")
s2, sg, t, pet, pe0, pe = map_case(3, 0.8)
print("  E5: sigma =", f"{sg:.4f}", " (1+t) =", f"{1 + t:.4f}", " (1-t) =", f"{1 - t:.4f}", " reduction 1-Pe*/Pe0 =", f"{1 - pet / pe0:.4f}")
print("  phi(6)/6 / Q(6) =", f"{phi(6) / 6 / Q(6):.4f}", " phi(3)/3 / Q(3) =", f"{phi(3) / 3 / Q(3):.4f}")
print("  E6 wrong approx 1 - 1000 p =", f"{1 - 1000 * pb_bpsk(7):.4f}", " 1000p =", f"{1000 * pb_bpsk(7):.3f}")
print("  P5: Qinv(1e-4)^2/2 =", f"{Qinv(1e-4) ** 2 / 2:.5f}")
print("  3 dB: sigma^2/2 =", f"{lin(3) and (1 / (2 * lin(3))) / 2:.6f}", " -> * ln(0.25) =", f"{(1 / (2 * lin(3))) / 2 * log(0.25):.5f}")
print("  6 dB sigma =", f"{sqrt(1 / (2 * lin(6))):.4f}", " 0.8/sigma =", f"{0.8 / sqrt(1 / (2 * lin(6))):.4f}", " 1.2/sigma =", f"{1.2 / sqrt(1 / (2 * lin(6))):.4f}")
print("  9 dB Eb/N0 =", f"{lin(9):.4f}", " sqrt(2x) =", f"{sqrt(2 * lin(9)):.4f}")
print("  Q(1.998) =", f"{Q(1.998):.5f}", " Q(2.822) =", f"{Q(2.822):.6f}", " Q(1.651) =", f"{Q(1.651):.5f}", " Q(2.345) =", f"{Q(2.345):.6f}")

print("== figure labels (derivation strips)")
print("  d2: Phi(1.5) =", round(Phi(1.5), 4), " (x = 8, mu = 5, sigma = 2; x - mu = 3)")
print("  d4: z = 1.5: Q =", round(Q(1.5), 4), " phi(1.5)/1.5 =", round(phi(1.5) / 1.5, 4))
s3 = sqrt(1 / (2 * lin(3)))
print("  d6: 3 dB sigma =", round(s3, 4), " sqrt(Eb)/sigma =", round(1 / s3, 3), " Pb =", round(Q(1 / s3), 4))
print("  d8: 3 dB p1=0.8: p0/p1 = 0.25, ln =", round(log(0.25), 3), " 2A/sigma^2 =", round(2 / s3 ** 2, 3), " tau* =", round(s3 ** 2 / 2 * log(0.25), 3))
print("  2Q(2) =", round(2 * Q(2), 4), " (sim readout reference in section 5)")

print("== python practice")
print("  M1:", round(Phi(1.0), 4), round(Q(2.0), 5), round(Q(3.0), 6))
print("  M1:", [round(1 - 2 * Q(kk), 4) for kk in (1, 2, 3)])
X = norm(loc=1000, scale=20)
print("  M1:", round(X.cdf(1040) - X.cdf(980), 4), round(X.ppf(0.99), 2))

# 학습자 검토(2026-12-22)에서 새로 넣은 값 / values added in the learner review
from math import log10 as _l10
from scipy.stats import norm as _n
_Q = _n.sf
print("== review additions")
print("  3.9894*0.02 =", round(3.9894 * 0.02, 6), " pdf(5|5,0.1) =", round(_n.pdf(5, 5, 0.1), 4))
print("  Phi(9|5,2) = Phi(2) =", round(_n.cdf(2), 5), " 0.97725-0.69146 =", round(0.97725 - 0.69146, 5), " 0.97725-0.15866 =", round(0.97725 - 0.15866, 5))
print("  phi(3)/3 vs Q(3): ratio", round(_n.pdf(3) / 3 / _Q(3), 4))
print("  2Q(3) =", round(2 * _Q(3), 5), " 3 sigma =", round(3 * (4 * 1.380649e-23 * 290 * 1e3 * 1e6) ** 0.5 * 1e6, 3), "uV")
print("  kT(290 K) =", 1.380649e-23 * 290, " dBm/Hz =", round(10 * _l10(1.380649e-23 * 290 / 1e-3), 3))
print("  OOK: Q(sqrt(Eb/N0)) vs BPSK Q(sqrt(2Eb/N0)) distance sqrt2")
print("  1/sqrt(191) =", round(191 ** -0.5, 4))
print("  P5: 3.719^2/2 =", round(3.719 ** 2 / 2, 4), " 10log10(6.92) =", round(10 * _l10(6.92), 3))
print("  P6: 1-2Q(4/3) =", round(1 - 2 * _Q(4 / 3), 5), " 20/2.5758 =", round(20 / 2.5758, 4))
_s = (1 / (2 * 10 ** 0.3)) ** 0.5; _t = _s * _s / 2 * log(0.2 / 0.8)
_pe = 0.2 * _Q((1 + _t) / _s) + 0.8 * _Q((1 - _t) / _s)
print("  E5: 1/sigma =", round(1 / _s, 4), " Q(1/sigma) =", round(_Q(1 / _s), 5), " Pe(tau*) =", round(_pe, 5), " 1 - 0.01750/0.02288 =", round(1 - 0.01750 / 0.02288, 4))
print("  E4: 10^0.9 =", round(10 ** 0.9, 4), " Pb*Rb =", round(_Q((2 * 10 ** 0.9) ** 0.5) * 1e6, 2))
