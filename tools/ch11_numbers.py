# 11장의 모든 숫자를 다시 계산한다 (covariance, correlation, 무상관과 dependence, covariance matrix, AΣAᵀ, 2변수 Gaussian, Cholesky·whitening, 상관된 noise 평균)
# Recompute every number in chapter 11 (covariance, correlation, uncorrelated vs dependent, covariance matrices, AΣAᵀ, the bivariate Gaussian, Cholesky and whitening, averaging correlated noise)
# 실행 / run: python3 tools/ch11_numbers.py   (numpy, scipy)
from fractions import Fraction as F
from itertools import product
from math import sqrt, exp, log10, pi, cos, sin
import numpy as np
from scipy import stats, integrate

r4 = lambda v: f"{v:.4f}"
Q = stats.norm.sf

print("== 1 covariance")
dice = list(product(range(1, 7), repeat=2))
def E(g): return sum(F(1, 36) * g(min(a, b), max(a, b)) for a, b in dice)
EX, EY = E(lambda x, y: x), E(lambda x, y: y)
cov = E(lambda x, y: x * y) - EX * EY
vx, vy = E(lambda x, y: x * x) - EX ** 2, E(lambda x, y: y * y) - EY ** 2
print("  dice min/max: Cov =", cov, "=", r4(float(cov)), " Var(min) =", vx, "=", r4(float(vx)), " Var(max) =", vy, " rho =", cov / sqrt(vx * vy), "=", r4(float(cov) / sqrt(float(vx * vy))))
print("  dice rho exact:", F(1225, 2555), "=", r4(1225 / 2555))
# 삼각형 (두 도착 시각) / triangle (two arrival times)
EXt, EYt, EXYt = F(1, 3), F(2, 3), F(1, 4)
VXt = F(1, 6) - EXt ** 2  # E[X^2] for min of two U(0,1) = 1/6
VYt = F(1, 2) - EYt ** 2  # E[Y^2] = 1/2
print("  triangle: Cov =", EXYt - EXt * EYt, " Var(X) =", VXt, " Var(Y) =", VYt, " rho =", (EXYt - EXt * EYt) / VXt)
chk = integrate.dblquad(lambda y, x: 2 * x * x, 0, 1, lambda x: x, lambda x: 1)[0]
print("  check E[min^2] =", round(chk, 6))
# 두 sensor / two sensors: sigma 2 mV, 3 mV, Cov 3 mV^2
s1, s2, c = 2.0, 3.0, 3.0
print("  sensors: rho =", c / (s1 * s2), " Var(sum) =", s1 ** 2 + s2 ** 2 + 2 * c, " Var(diff) =", s1 ** 2 + s2 ** 2 - 2 * c)
print("  default figure rho 0.6, sigma_x = sigma_y = 1: Cov = 0.6; with sigma_y = 2: Cov = 1.2")

print("== 2 correlation coefficient")
for rho in [0.8, 0.6, 0.3]:
    print(f"  rho = {rho}: explained rho^2 = {rho ** 2:.2f}, residual 1 - rho^2 = {1 - rho ** 2:.2f}, residual sd = {sqrt(1 - rho ** 2):.4f}")
sx, sy, cxy = 2.0, 10.0, 12.0
print("  temperature/voltage: rho =", cxy / (sx * sy), " slope =", cxy / sx ** 2, "mV per degC  residual sd =", sy * sqrt(1 - (cxy / (sx * sy)) ** 2), "mV")
print("  in volts: Cov =", cxy / 1000, " rho unchanged")

print("== 3 uncorrelated but dependent")
X3 = [-1, 0, 1]
print("  X in {-1,0,1}: E[X] =", sum(F(x, 3) for x in X3), " E[X^3] =", sum(F(x ** 3, 3) for x in X3), " Cov(X, X^2) = 0;  P(X=0,Y=0) = 1/3 vs", F(1, 3) * F(1, 3))
for a in [0.0, 0.5, 1.0]:
    covg = -2 * a; varY = 2 + 4 * a * a
    print(f"  Gaussian: a = {a}: Cov(X,(X-a)^2) = {covg}, Var((X-a)^2) = {varY}, rho = {covg / sqrt(varY):.4f}")
rng = np.random.default_rng(0)
x = rng.standard_normal(200_000)
print("  check rho(a=1) by simulation:", round(np.corrcoef(x, (x - 1) ** 2)[0, 1], 3))
# cos, sin
th = np.linspace(0, 2 * pi, 100001)[:-1]
print("  cos/sin: Cov =", round(float(np.mean(np.cos(th) * np.sin(th))), 6), " X^2 + Y^2 = 1")
print("  X in {-2,-1,1,2}, Y = X^2: E[X^3] =", sum(F(x ** 3, 4) for x in [-2, -1, 1, 2]), " P(X=1, Y=4) = 0 vs", F(1, 4) * F(1, 2))

print("== 4 covariance matrix and directions")
S4 = np.array([[2.25, 0.9], [0.9, 1.0]])
lam, vec = np.linalg.eigh(S4)
print("  Sigma = [[2.25, 0.9], [0.9, 1]] (sx 1.5, sy 1, rho 0.6): eigenvalues", [r4(v) for v in lam], " sqrt", [r4(sqrt(v)) for v in lam],
      " major axis angle 0.5*atan2(2c, sx^2 - sy^2) =", r4(np.degrees(0.5 * np.arctan2(2 * 0.9, 2.25 - 1.0))), "deg")
for deg in [0, 30, 45, 90, 135]:
    a = np.array([cos(np.radians(deg)), sin(np.radians(deg))])
    print(f"  a^T S a at {deg} deg = {a @ S4 @ a:.4f}  sd = {sqrt(a @ S4 @ a):.4f}")
S3 = np.array([[1, 0.5, 0.2], [0.5, 1, 0.5], [0.2, 0.5, 1]])
one = np.ones(3)
print("  3 antennas: 1^T S 1 =", one @ S3 @ one, " Var(mean) =", round(one @ S3 @ one / 9, 4), " eigenvalues", [r4(v) for v in np.linalg.eigvalsh(S3)])
w = np.array([1, -2, 1])
print("  3 antennas: Var(X1 - 2X2 + X3) =", round(w @ S3 @ w, 4))

print("== 5 linear transformation")
S5 = np.array([[1, 0.6], [0.6, 1]])
As = {"sum/diff": np.array([[1, 1], [1, -1]]), "rotate -45": np.array([[1, 1], [-1, 1]]) / sqrt(2), "scale": np.diag([2, 0.5]), "shear": np.array([[1, 0], [-0.6, 1]])}
for k, A in As.items():
    print(f"  {k}: A S A^T =", np.round(A @ S5 @ A.T, 4).tolist())
print("  eigen of S5:", np.linalg.eigvalsh(S5))
print("  correlated sum/diff check: Var(X1+X2) = 2 + 2*0.6 =", 2 + 1.2, " Var(X1-X2) =", round(2 - 1.2, 4))

print("== 6 bivariate Gaussian")
for k in [1, 2, 3]:
    print(f"  P(inside k={k} ellipse) = 1 - e^(-k^2/2) = {1 - exp(-k * k / 2):.4f}   1D P(|Z| <= k) = {1 - 2 * Q(k):.4f}")
print("  chi2(2).cdf(4) =", r4(stats.chi2.cdf(4, 2)))
rho = 0.6
print("  rho 0.6: peak 1/(2 pi sqrt(1-rho^2)) =", r4(1 / (2 * pi * sqrt(1 - rho ** 2))), " E[Y|X=1] =", rho, " sd(Y|X) =", sqrt(1 - rho ** 2))
print("  rho 0: peak =", r4(1 / (2 * pi)))
# E2 exam: sx 2, sy 3, rho 0.5
sx, sy, rho = 2.0, 3.0, 0.5
m = rho * sy / sx * 2; s = sy * sqrt(1 - rho ** 2)
print("  E2: E[Y|X=2] =", m, " Var(Y|X) =", s * s, " sd =", r4(s), " P(Y>3|X=2) = Q(", r4((3 - m) / s), ") =", r4(Q((3 - m) / s)))
print("  regression slope rho*sy/sx (sx=sy=1, rho=0.6) = 0.6; major axis slope = 1")

print("== 7 Cholesky and whitening")
for sy_, rho_ in [(1.0, 0.6), (1.5, 0.6)]:
    Sg = np.array([[1, rho_ * sy_], [rho_ * sy_, sy_ ** 2]])
    L = np.linalg.cholesky(Sg)
    print(f"  sigma_y={sy_}, rho={rho_}: Sigma={Sg.tolist()}, L={np.round(L, 4).tolist()}, L^-1={np.round(np.linalg.inv(L), 4).tolist()}")
S7 = np.array([[4.0, 2.0], [2.0, 5.0]])
L7 = np.linalg.cholesky(S7)
xv = np.array([2.0, 3.0]); wv = np.linalg.solve(L7, xv)
print("  P7/E6: L =", L7.tolist(), " L^-1 =", np.round(np.linalg.inv(L7), 4).tolist(), " w = L^-1 (2,3) =", wv.tolist(), " |w|^2 =", wv @ wv, " P(Q<=2) =", r4(1 - exp(-1)))
print("  check x^T S^-1 x =", round(xv @ np.linalg.solve(S7, xv), 6))

print("== 8 two receivers / M receivers")
for rho in [-0.5, 0.0, 0.3, 0.5, 0.9, 1.0]:
    v = (1 + rho) / 2; g = 1 / v if v > 0 else float("inf")
    print(f"  M=2 rho={rho}: Var(avg)/sigma^2 = {v:.4f}, SNR gain = {g:.4f} = {10 * log10(g) if g != float('inf') else float('inf'):.2f} dB, Var(diff)/sigma^2 = {2 * (1 - rho):.4f}")
for M, rho in [(4, 0.3), (8, 0.3), (4, 0.0), (8, 0.5)]:
    v = (1 + (M - 1) * rho) / M
    print(f"  M={M} rho={rho}: Var(avg)/sigma^2 = {v:.4f}, gain = {1 / v:.4f} = {10 * log10(1 / v):.2f} dB")
print("  floor rho=0.3: gain -> 1/0.3 =", r4(1 / 0.3), "=", round(10 * log10(1 / 0.3), 2), "dB")
print("  rho >= -1/(M-1): M=3 ->", -0.5, " M=4 ->", r4(-1 / 3))

print("== problems")
print("  P1: Var(X+Y) =", 4 + 9 + 2 * (-0.5) * 2 * 3, " Var(X-Y) =", 4 + 9 - 2 * (-0.5) * 2 * 3)
pX1, e = 0.3, 0.1
EXY = pX1 * (1 - e); EXb = pX1; EYb = pX1 * (1 - e) + (1 - pX1) * e
covb = EXY - EXb * EYb; vX = pX1 * (1 - pX1); vY = EYb * (1 - EYb)
print("  P2 BSC: E[XY] =", round(EXY, 4), " E[Y] =", round(EYb, 4), " Cov =", round(covb, 4), " Var X =", round(vX, 4), " Var Y =", round(vY, 4), " rho =", r4(covb / sqrt(vX * vY)))
print("  P5: Sigma = [[1,1],[1,1.25]], rho =", r4(1 / sqrt(1.25)))
print("  P6: Var(mean of 3) =", round(5.4 / 9, 4), " Var(sum) = 5.4")
print("  P7: L L^T =", (L7 @ L7.T).tolist())
print("== exam")
print("  E1: E[XY]=7, E[X]=2, E[Y]=3, Var X=4, Var Y=1: Cov =", 7 - 2 * 3, " rho =", 1 / (2 * 1), " Var(2X - 3Y) =", 4 * 4 + 9 * 1 - 2 * 2 * 3 * 1)
s1, s2, r = 1.0, 2.0, 0.25
c = r * s1 * s2
w1 = (s2 ** 2 - c) / (s1 ** 2 + s2 ** 2 - 2 * c)
vmin = (s1 ** 2 * s2 ** 2 - c ** 2) / (s1 ** 2 + s2 ** 2 - 2 * c)
veq = 0.25 * (s1 ** 2 + s2 ** 2 + 2 * c)
print("  E5: w1 =", w1, " w2 =", 1 - w1, " Var min =", vmin, " equal weights Var =", veq, " receiver 1 alone = 1")
print("  E5 check:", w1 ** 2 * s1 ** 2 + (1 - w1) ** 2 * s2 ** 2 + 2 * w1 * (1 - w1) * c)
print("  E4: 2-sigma ellipse 0.8647 vs 1D 0.9545; k for 95% ellipse: sqrt(-2 ln 0.05) =", r4(sqrt(-2 * np.log(0.05))))
# E2: σ_X = 1, σ_Y = 2, ρ = −0.5, X = 1 / E2
mE2 = -0.5 * 2 / 1 * 1; sE2 = 2 * sqrt(1 - 0.25)
print("  E2: E[Y|X=1] =", mE2, " sd =", r4(sE2), " P(Y<0|X=1) = Phi(", r4(-mE2 / sE2), ") =", r4(stats.norm.cdf(-mE2 / sE2)))
# P7: Σ = [[1, 2], [2, 13]]
print("  P7: L =", np.linalg.cholesky(np.array([[1.0, 2.0], [2.0, 13.0]])).tolist())
# E6: Σ = [[9, 3], [3, 5]], x = (3, 3)
L6 = np.linalg.cholesky(np.array([[9.0, 3.0], [3.0, 5.0]])); w6 = np.linalg.solve(L6, np.array([3.0, 3.0]))
print("  E6: L =", L6.tolist(), " w =", w6.tolist(), " D^2 =", w6 @ w6, " P(D^2 > 2) = e^-1 =", r4(exp(-1)), " P(D^2 <= 2) =", r4(1 - exp(-1)))

# ---------- 학습자 검토 뒤 더한 숫자 (1절 variance 단계, 3절 offset, 4절 방향 variance, 6절 conditional, 7절 L⁻¹, 8절 C + E, 새 P6, E4, E5) ----------
# ---------- numbers added after the learner review (variance steps, offset, directional variance, conditional, L⁻¹, C + E model, new P6, E4, E5) ----------
print("== review additions")
pmin = {k: F(13 - 2 * k, 36) for k in range(1, 7)}
Em2 = sum(k * k * p for k, p in pmin.items())
print("  section 1: E[min^2] =", Em2, " Var(min) =", Em2 - F(91, 36) ** 2, " triangle Var X =", F(1, 6) - F(1, 9), " Var Y =", F(1, 2) - F(4, 9))
print("  section 1: triangle E[X] =", integrate.quad(lambda x: x * 2 * (1 - x), 0, 1)[0], " E[X^2] =", round(integrate.quad(lambda x: x * x * 2 * (1 - x), 0, 1)[0], 6), " E[Y^2] =", integrate.quad(lambda y: y ** 3 * 2, 0, 1)[0])
print("  section 2: best-line check, Var(Y - bX) at b = Cov/Var X: sigma_Y^2 - Cov^2/sigma_X^2 =", 100 - 12 ** 2 / 4, " = 100 * (1 - 0.36) =", 100 * 0.64)
print("  section 3: rho(a=0.5) = -1/sqrt3 =", r4(-1 / sqrt(3)), " rho(a=1) = -2/sqrt6 =", r4(-2 / sqrt(6)), " Var((X-a)^2) = 4a^2 + 2 at a = 1:", 4 + 2)
th = np.radians(45)
print("  section 4: a'Sa at 45 deg =", round(2.25 * cos(th) ** 2 + 1.8 * cos(th) * sin(th) + sin(th) ** 2, 4), " 1.625 +- sqrt(0.625^2 + 0.9^2) =", r4(1.625 + sqrt(0.625 ** 2 + 0.81)), r4(1.625 - sqrt(0.625 ** 2 + 0.81)), " sqrt =", r4(sqrt(0.625 ** 2 + 0.81)), " theta =", round(np.degrees(np.arctan2(1.8, 1.25)) / 2, 2))
print("  section 6: 1/(2 pi) =", r4(1 / (2 * pi)), " sqrt(6.75) =", r4(sqrt(6.75)), " 1.5/sqrt(6.75) =", r4(1.5 / sqrt(6.75)), " Q =", r4(Q(1.5 / sqrt(6.75))))
print("  section 6: chapter 10 link: rho = 1/sqrt2 =", r4(1 / sqrt(2)), " slope rho*sx/sy =", round((1 / sqrt(2)) * (1 / sqrt(2)), 4), " var =", round(1 - 0.5, 4))
print("  section 6: ring integral 1 - e^{-k^2/2} at k = 2:", r4(integrate.quad(lambda r: r * exp(-r * r / 2), 0, 2)[0]), " =", r4(1 - exp(-2)))
L = np.array([[1.0, 0.0], [0.6, 0.8]])
print("  section 7: L^-1 =", np.round(np.linalg.inv(L), 4).tolist(), " Sigma = [[4,2],[2,5]] x = (2,3): w =", np.linalg.solve(np.array([[2.0, 0.0], [1.0, 2.0]]), np.array([2.0, 3.0])).tolist())
print("  section 8: C + E model rho = 0.3, M = 4:", round(0.3 + 0.7 / 4, 4), " formula:", round((1 + 3 * 0.3) / 4, 4), " limit gain 1/0.3 =", r4(1 / 0.3), " dB =", round(10 * log10(1 / 0.3), 2))
print("  section 8: 1'S1 for M = 3, rho = 0.3:", round(3 + 3 * 2 * 0.3, 4), " = M + M(M-1)rho")
print("  P2: E[Y] = 0.3*0.9 + 0.7*0.1 =", round(0.27 + 0.07, 4), " Cov =", round(0.27 - 0.3 * 0.34, 4))
print("  new P6: 1'S1 = 3 + 2(0.4 + 0.1 + 0.4) =", round(3 + 2 * 0.9, 4), " mean =", r4(4.8 / 9))
print("  E4: (1.5, 1.5) round case D^2 =", 1.5 ** 2 + 1.5 ** 2)
print("  E5: dV/dw = 8w - 7 at w = 7/8:", 8 * 7 / 8 - 7, " V(7/8) =", F(49, 64) + F(4, 64) + F(7, 64), "=", float(F(60, 64)))
