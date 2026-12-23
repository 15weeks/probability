# 15장의 모든 숫자를 다시 계산한다 (ensemble, autocorrelation, WSS, PSD, thermal noise, RC filter, noise bandwidth, kT/C, Markov chain)
# Recompute every number in chapter 15 (ensemble, autocorrelation, WSS, PSD, thermal noise, RC filter, noise bandwidth, kT/C, Markov chain)
# 실행 / run: python3 tools/ch15_numbers.py   (numpy, scipy)
import numpy as np
from math import pi, sqrt, exp, log10, acos, atan, cos, sin
from scipy import integrate

k_B = 1.380649e-23          # J/K (SI 정의값 / exact SI value)
h_P = 6.62607015e-34        # J s (SI 정의값 / exact SI value)
T0 = 290.0
dBm = lambda P: 10 * log10(P / 1e-3)

print("== 1 ensemble (random-phase sinusoid A = 1 V, f0 = 1 kHz; telegraph lambda = 2 flips/ms)")
A, f0, lam = 1.0, 1e3, 2e3
print(f"  sinusoid: E[X(t)] = 0, Var = A^2/2 = {A ** 2 / 2}, P(X(t) > 0.5) = arccos(0.5)/pi = {acos(0.5) / pi:.4f}")
print(f"  telegraph: flips in 1 ms ~ Poisson({lam * 1e-3:.0f}): P(no flip) = e^-2 = {exp(-2):.4f}; mean flips in 4 ms = {lam * 4e-3:.0f}")
for tau in [0.25e-3, 1e-3]:
    print(f"  telegraph P(X(t+tau) = X(t)) = (1 + e^(-2 lam tau))/2 at tau = {tau * 1e3:g} ms: {(1 + exp(-2 * lam * tau)) / 2:.4f}")

print("== 2 autocorrelation")
for tau in [0.125e-3, 0.25e-3, 0.5e-3, 1e-3]:
    print(f"  sinusoid R(tau = {tau * 1e3:g} ms) = 0.5 cos(2 pi f0 tau) = {0.5 * cos(2 * pi * f0 * tau):.4f}")
for tau in [0.25e-3, 0.5e-3, 1e-3]:
    print(f"  telegraph R(tau = {tau * 1e3:g} ms) = e^(-2 lam tau) = {exp(-2 * lam * tau):.4f}")
print(f"  telegraph correlation time 1/(2 lam) = {1 / (2 * lam) * 1e3:g} ms; R(0) = 1, sinusoid R(0) = 0.5")

print("== 3 WSS")
for t in [0, 0.125e-3, 0.25e-3]:
    print(f"  random amplitude A ~ N(0,1): Var X(t) = cos^2(2 pi f0 t) at t = {t * 1e3:g} ms: {cos(2 * pi * f0 * t) ** 2:.4f}")
step, dt_w = 0.25, 0.1   # random walk: 0.1 ms마다 ±0.25 V / steps of ±0.25 V every 0.1 ms
print(f"  random walk (±{step} V every {dt_w} ms): Var X(t) = {step ** 2 / dt_w:g} t (t in ms): t = 1 -> {step ** 2 / dt_w:g}, t = 4 -> {4 * step ** 2 / dt_w:g}; R(t1, t2) = {step ** 2 / dt_w:g} min(t1, t2)")
print(f"  random phase on [0, pi] instead of [0, 2pi]: m(t) = -(2/pi) sin(2 pi f0 t); at t = 1/(4 f0): {-(2 / pi):.4f}")

print("== 4 PSD (telegraph: R = e^(-a|tau|), a = 2 lam)")
for lm in [2e3, 8e3]:
    a = 2 * lm; tc = 1 / a
    print(f"  lam = {lm / 1e3:g}/ms: a = {a:g}/s, tau_c = {tc * 1e6:g} us, S(0) = 2P/a = {2 / a:.4g} V^2/Hz = {2 / a * 1e3:.4g} V^2/kHz, half-power f = a/(2 pi) = {a / (2 * pi):.2f} Hz")
val, err = integrate.quad(lambda f: 2 * 4000 / (4000 ** 2 + (2 * pi * f) ** 2), -np.inf, np.inf)
print(f"  check: integral of S(f) over all f = {val:.6f} (power P = 1)")
for m in [1, 5]:
    print(f"  fraction of power within |f| < {m} x half-power f: (2/pi) arctan({m}) = {2 / pi * atan(m):.4f}")
print("  sinusoid: S(f) = (A^2/4)[delta(f - f0) + delta(f + f0)], each spike area", A ** 2 / 4)

print("== 5 thermal noise")
kT = k_B * T0
print(f"  kT0 = {kT:.4e} J = {dBm(kT):.2f} dBm/Hz")
for R, B in [(1e3, 2e4), (50, 1e6), (1e6, 1e6), (1e3, 1)]:
    S = 4 * kT * R
    print(f"  R = {R:g} ohm: 4kTR = {S:.4e} V^2/Hz, sqrt = {sqrt(S) * 1e9:.4f} nV/sqrt(Hz); B = {B:g} Hz: v_rms = {sqrt(S * B) * 1e6:.4f} uV")
for B in [1, 2e4, 1e6, 2e7]:
    print(f"  kTB for B = {B:g} Hz: {kT * B:.4e} W = {dBm(kT * B):.2f} dBm")
for T in [4, 77, 290, 400]:
    print(f"  T = {T} K: kT/h = {k_B * T / h_P:.4e} Hz; 1 kOhm sqrt(4kTR) = {sqrt(4 * k_B * T * 1e3) * 1e9:.4f} nV/sqrt(Hz)")
f = 1e12
print(f"  quantum factor (hf/kT)/(e^(hf/kT) - 1) at 1 THz, 290 K: {h_P * f / kT / (np.expm1(h_P * f / kT)):.4f}; at 6.04 THz: {(lambda x: x / np.expm1(x))(h_P * 6.0426e12 / kT):.4f}")

print("== 6 RC filter")
for R, C in [(1e3, 1e-9)]:
    RC = R * C; fc = 1 / (2 * pi * RC); BN = 1 / (4 * RC)
    print(f"  R = {R:g}, C = {C:g}: RC = {RC * 1e6:g} us, fc = {fc / 1e3:.2f} kHz, B_N = pi fc/2 = 1/(4RC) = {BN / 1e3:.1f} kHz")
    print(f"  thermal: v^2 = 4kTR B_N = {4 * kT * R * BN:.4e} V^2 = kT/C = {kT / C:.4e}; v_rms = {sqrt(kT / C) * 1e6:.4f} uV")
for m in [1, 3, 5]:
    print(f"  R_Y(m RC)/R_Y(0) = e^-{m} = {exp(-m):.4f}")
dts = 0.05e-6
for RCus in [0.5, 1, 5]:
    a = exp(-dts / (RCus * 1e-6))
    print(f"  simulation dt = 0.05 us, RC = {RCus} us: a = {a:.6f}, output var (input 1) = (1-a)/(1+a) = {(1 - a) / (1 + a):.6f} ~ dt/(2RC) = {0.05 / (2 * RCus):.4f}; fc = {1 / (2 * pi * RCus * 1e-6) / 1e3:.2f} kHz")
print(f"  |H|^2 at f = fc: 0.5 = {10 * log10(0.5):.2f} dB; at 10 fc: {10 * log10(1 / 101):.2f} dB")

print("== 7 noise bandwidth and kT/C")
for n in [1, 2, 4]:
    print(f"  Butterworth {n}-pole: B_N/fc = (pi/(2n))/sin(pi/(2n)) = {(pi / (2 * n)) / sin(pi / (2 * n)):.4f}")
val, err = integrate.quad(lambda x: 1 / (1 + x * x), 0, np.inf)
print(f"  check: int_0^inf dx/(1+x^2) = {val:.6f} = pi/2")
for C in [0.1e-12, 1e-12, 10e-12, 1e-9]:
    print(f"  kT/C, C = {C * 1e12:g} pF: v_rms = {sqrt(kT / C) * 1e6:.2f} uV")
for bits in [12, 14, 16]:
    for FS in [1.0, 2.0]:
        L = FS / 2 ** bits
        print(f"  {bits}-bit, FS {FS} V: LSB = {L * 1e6:.2f} uV; C for kT/C <= LSB: {kT / L ** 2 * 1e12:.4f} pF; C for <= LSB/2: {kT / (L / 2) ** 2 * 1e12:.4f} pF")

print("== 8 two-state Markov chain (Gilbert-Elliott: p = P(G->B) = 0.02, r = P(B->G) = 0.18)")
p, r, eG, eB = 0.02, 0.18, 0.001, 0.2
piB = p / (p + r); piG = 1 - piB
P = np.array([[1 - p, p], [r, 1 - r]])
w, v = np.linalg.eig(P.T); st = np.real(v[:, np.argmin(abs(w - 1))]); st = st / st.sum()
print(f"  pi_G = {piG:.4f}, pi_B = {piB:.4f}; eigvec check {st.round(4)}; second eigenvalue 1-p-r = {1 - p - r:.2f}")
ber = piG * eG + piB * eB
print(f"  BER = pi_G eG + pi_B eB = {piG * eG:.4f} + {piB * eB:.4f} = {ber:.4f}")
print(f"  mean stay in B = 1/r = {1 / r:.4f}, in G = 1/p = {1 / p:.1f}")
for n in [1, 5, 20]:
    print(f"  P(B at step n | G at 0) = pi_B (1 - 0.8^n), n = {n}: {piB * (1 - (1 - p - r) ** n):.4f}  (0.8^n = {(1 - p - r) ** n:.4f})")
print(f"  P(burst >= 10) = (1 - r)^9 = {(1 - r) ** 9:.4f}; P(burst = 1) = r = {r}")
pee = piG * eG * ((1 - p) * eG + p * eB) + piB * eB * (r * eG + (1 - r) * eB)
print(f"  P(two errors in a row) = {pee:.6f}; P(error | previous error) = {pee / ber:.4f}; iid channel with same BER: {ber ** 2:.6f}, ratio {pee / ber ** 2:.2f}")
print("  P^20 =", np.linalg.matrix_power(P, 20).round(4).tolist())

print("== problems")
print(f"  P1: X = 2 cos(2 pi 50 t + Theta): power = {2 ** 2 / 2:g} V^2, R(5 ms) = 2 cos(pi/2) = {2 * cos(2 * pi * 50 * 5e-3):.4f}, R(10 ms) = {2 * cos(2 * pi * 50 * 10e-3):.4f}")
print(f"  P2: lam = 500/s: R(1 ms) = e^-1 = {exp(-1):.4f}, P(same sign) = {(1 + exp(-1)) / 2:.4f}")
print("  P3: A cos + B sin with A, B iid var sigma^2: R = sigma^2 cos(2 pi f0 tau)")
a4 = 2000.0
print(f"  P4: R = 4 e^(-2000|tau|): S(0) = 2*4/2000 = {2 * 4 / a4:g} V^2/Hz, half-power f = 2000/(2 pi) = {a4 / (2 * pi):.2f} Hz, power = 4")
print(f"  P5: R = 10 kOhm, T = 300 K, B = 100 kHz: v_rms = {sqrt(4 * k_B * 300 * 1e4 * 1e5) * 1e6:.4f} uV")
N0h = 1e-12; RC6 = 10e-6
print(f"  P6: N0/2 = 1e-12 V^2/Hz, RC = 10 us: P = N0/(4RC) = {2 * N0h / (4 * RC6):.4e} V^2, v_rms = {sqrt(2 * N0h / (4 * RC6)) * 1e3:.4f} mV, B_N = {1 / (4 * RC6) / 1e3:g} kHz")
p7, r7 = 0.05, 0.45
print(f"  P7: p = 0.05, r = 0.45: pi_B = {p7 / (p7 + r7):.4f}, BER (eG = 0, eB = 0.5) = {p7 / (p7 + r7) * 0.5:.4f}, mean burst = {1 / r7:.4f}")
print("== exam")
print(f"  E1: Theta ~ U[0, pi]: m(t) = -(2/pi) sin(2 pi f0 t), at t = 1/(4 f0): {-(2 / pi):.4f}, at t = 0: 0")
W, N0h2 = 1e6, 1e-9
print(f"  E2: ideal low-pass white, N0/2 = 1e-9, W = 1 MHz: power = N0 W = {2 * N0h2 * W:g} V^2; first zero of sinc at 1/(2W) = {1 / (2 * W) * 1e6:g} us")
print(f"  E3: kT = {dBm(kT):.3f} dBm/Hz, 10 log10(2e7) = {10 * log10(2e7):.3f} dB, kTB(20 MHz) = {dBm(kT * 2e7):.3f} dBm; SNR for -80 dBm = {-80 - dBm(kT * 2e7):.3f} dB")
L14 = 2.0 / 2 ** 14
print(f"  E4: 14-bit 2 V: LSB = {L14 * 1e6:.2f} uV, LSB/2 = {L14 / 2 * 1e6:.2f} uV, C >= kT/(LSB/2)^2 = {kT / (L14 / 2) ** 2 * 1e12:.4f} pF")
print(f"  E5: RC = 2 us: correlation 0.01 at tau = RC ln 100 = {2 * np.log(100):.4f} us; R = 2 kOhm, C = 1 nF: v_rms = sqrt(kT/C) = {sqrt(kT / 1e-9) * 1e6:.4f} uV; fc = {1 / (2 * pi * 2e-6) / 1e3:.2f} kHz, B_N = {1 / (4 * 2e-6) / 1e3:g} kHz")
print(f"  E6: r = 0.18: P(L = 1) = 0.18, P(L >= 10) = 0.82^9 = {0.82 ** 9:.4f}, P(L = 3) = 0.82^2 * 0.18 = {0.82 ** 2 * 0.18:.4f}, mean = {1 / 0.18:.4f}")

# 학습자 검토 (2026-12-23)에서 더한 유도의 숫자 / numbers of the derivations added in the learner review
from math import factorial as _fact
print("review: P(even flips) by the sum", round(sum(exp(-0.5) * 0.5 ** k / _fact(k) for k in range(0, 40, 2)), 4), "(μ = λτ = 0.5) = (1 + e^-1)/2", round((1 + exp(-1)) / 2, 4))
print("review: P(X > 0.5) = (2π/3)/(2π)", round((2 * pi / 3) / (2 * pi), 4))
print("review: random walk Var per ms = 10 × 0.25²", 10 * 0.25 ** 2)
_a, _f = 4000.0, np.linspace(-2e6, 2e6, 4_000_001)
print("review: Lorentzian area (P = 1)", round(np.trapezoid(2 * _a / (_a ** 2 + (2 * pi * _f) ** 2), _f), 3))
print("review: 1 MΩ / 50 Ω voltage ratio", round(sqrt(1e6 / 50), 2))
print("review: |H(10 f_c)|² = 1/101", round(1 / 101, 4), round(10 * log10(1 / 101), 2), "dB")
_p, _r, _eG, _eB = 0.02, 0.18, 0.001, 0.2
_piB = _p / (_p + _r); _ber = (1 - _piB) * _eG + _piB * _eB; _pBe = _piB * _eB / _ber
_next = (1 - _pBe) * ((1 - _p) * _eG + _p * _eB) + _pBe * (_r * _eG + (1 - _r) * _eB)
print("review: P(B | error)", round(_pBe, 3), " P(error | previous error)", round(_next, 4), " ratio", round(_next / _ber, 2))
_q = 0.0
for _n in range(1, 21):
    _q = _p + (1 - _p - _r) * _q
    if _n in (1, 5, 20): print("review: q_n by recursion", _n, round(_q, 4), " π_B(1 − 0.8^n)", round(_piB * (1 - 0.8 ** _n), 4))
_W, _tau = 1e6, 0.2e-6; _ff = np.linspace(-_W, _W, 200_001)
print("review: ∫ e^{j2πfτ} df vs sin(2πWτ)/(πτ)", round(np.trapezoid(np.cos(2 * pi * _ff * _tau), _ff), 1), round(sin(2 * pi * _W * _tau) / (pi * _tau), 1))
_kT = 1.380649e-23 * 290
print("review: C ≥ kT/LSB² (16 bit, 1 V)", round(_kT / (1 / 2 ** 16) ** 2 * 1e12, 4), "pF; E4 kT/(LSB/2)² (14 bit, 2 V)", round(_kT / (2 / 2 ** 14 / 2) ** 2 * 1e12, 4), "pF")
_aa = exp(-0.05 / 1.0)
print("review: AR(1) variance (1 − a)²/(1 − a²) = (1 − a)/(1 + a)", round((1 - _aa) ** 2 / (1 - _aa ** 2), 6), round((1 - _aa) / (1 + _aa), 6))
