# assets/prob.js의 숫자 함수를 SciPy와 맞춰 본다 (분포의 pmf·pdf·cdf·quantile, Q 함수, 조합 수)
# Check the numeric functions of assets/prob.js against SciPy (pmf, pdf, cdf, quantiles, the Q function, counting)
# 실행 / run: python3 tools/check_prob.py
import json, subprocess, pathlib, math
import numpy as np
from scipy import stats, special

root = pathlib.Path(__file__).resolve().parent.parent
cases = []  # (JS 식 / JS expression, 기대값 / expected)
def add(expr, val): cases.append((expr, float(val)))

for z in [-8, -5, -3.2, -1.96, -0.5, 0, 0.3, 1, 1.645, 2.5, 4, 6, 9]:
    add(f"Num.Phi({z})", stats.norm.cdf(z)); add(f"Num.Q({z})", stats.norm.sf(z))
for p in [1e-10, 1e-6, 0.001, 0.025, 0.1, 0.5, 0.8, 0.975, 0.999, 1 - 1e-9]:
    add(f"Num.PhiInv({p!r})", stats.norm.ppf(p))
for x in [0.1, 0.5, 1, 2.2, 3.5]:
    add(f"Num.erf({x})", special.erf(x)); add(f"Num.erfc({x})", special.erfc(x))
for x in [0.3, 1, 2.5, 7.3, 30, 120.5]:
    add(f"Num.lgamma({x})", special.gammaln(x))
for n, k in [(5, 2), (10, 3), (52, 5), (100, 50), (64, 8), (2000, 7)]:
    add(f"Num.choose({n},{k})", special.comb(n, k, exact=False))
for a, x in [(0.5, 0.2), (2, 1.5), (5, 9), (10, 3), (30, 35), (1, 0.01)]:
    add(f"Num.gammaP({a},{x})", special.gammainc(a, x))
for x, a, b in [(0.2, 2, 3), (0.5, 0.5, 0.5), (0.9, 10, 2), (0.01, 1.5, 20), (0.7, 30, 40)]:
    add(f"Num.betaI({x},{a},{b})", special.betainc(a, b, x))
# 이산 분포 / discrete distributions
for n, p, k in [(10, 0.3, 3), (20, 0.05, 0), (100, 0.01, 2), (8, 0.5, 4), (1000, 1e-3, 1)]:
    add(f"Dist.binom({n},{p}).pmf({k})", stats.binom.pmf(k, n, p)); add(f"Dist.binom({n},{p}).cdf({k})", stats.binom.cdf(k, n, p))
for lam, k in [(0.5, 0), (3, 2), (10, 15), (2.5, 7), (50, 40)]:
    add(f"Dist.poisson({lam}).pmf({k})", stats.poisson.pmf(k, lam)); add(f"Dist.poisson({lam}).cdf({k})", stats.poisson.cdf(k, lam))
for N, K, n, k in [(52, 4, 5, 1), (20, 7, 12, 4), (100, 10, 10, 0)]:
    add(f"Dist.hypergeom({N},{K},{n}).pmf({k})", stats.hypergeom.pmf(k, N, K, n))
for p, k in [(0.2, 1), (0.2, 5), (0.9, 2)]:
    add(f"Dist.geom({p}).pmf({k})", stats.geom.pmf(k, p)); add(f"Dist.geom({p}).cdf({k})", stats.geom.cdf(k, p))
# 연속 분포 / continuous distributions
for nu, x in [(1, 1.0), (4, 2.776), (10, -1.2), (30, 2.0), (2, 0.0)]:
    add(f"Dist.t({nu}).cdf({x})", stats.t.cdf(x, nu)); add(f"Dist.t({nu}).pdf({x})", stats.t.pdf(x, nu))
for nu, p in [(4, 0.975), (9, 0.95), (29, 0.995), (2, 0.9)]:
    add(f"Dist.t({nu}).q({p})", stats.t.ppf(p, nu))
for k, x in [(1, 3.84), (5, 11.07), (10, 4), (2, 0.1), (30, 40)]:
    add(f"Dist.chi2({k}).cdf({x})", stats.chi2.cdf(x, k)); add(f"Dist.chi2({k}).pdf({x})", stats.chi2.pdf(x, k))
for k, p in [(1, 0.95), (5, 0.025), (9, 0.975), (24, 0.5)]:
    add(f"Dist.chi2({k}).q({p})", stats.chi2.ppf(p, k))
for d1, d2, x in [(3, 10, 2.5), (5, 5, 1), (1, 20, 4.35), (10, 30, 0.6)]:
    add(f"Dist.F({d1},{d2}).cdf({x})", stats.f.cdf(x, d1, d2)); add(f"Dist.F({d1},{d2}).pdf({x})", stats.f.pdf(x, d1, d2))
for d1, d2, p in [(3, 10, 0.95), (4, 20, 0.99), (9, 9, 0.025)]:
    add(f"Dist.F({d1},{d2}).q({p})", stats.f.ppf(p, d1, d2))
for k, lam, x in [(3, 2, 1.0), (1, 0.5, 2), (10, 1, 12)]:
    add(f"Dist.gamma({k},{lam}).cdf({x})", stats.gamma.cdf(x, k, scale=1 / lam)); add(f"Dist.gamma({k},{lam}).pdf({x})", stats.gamma.pdf(x, k, scale=1 / lam))
add("Dist.norm(3,2).cdf(5)", stats.norm.cdf(5, 3, 2)); add("Dist.norm(3,2).q(0.9)", stats.norm.ppf(0.9, 3, 2)); add("Dist.expo(0.5).q(0.5)", stats.expon.ppf(0.5, scale=2))
# 기술 통계 (numpy와 같은 정의) / descriptive statistics (same definitions as numpy)
xs = [2.1, 3.7, 1.9, 4.4, 3.0, 2.8, 5.2, 3.3]
add(f"Stat.var({xs})", np.var(xs, ddof=1)); add(f"Stat.quantile({xs},0.25)", np.quantile(xs, 0.25)); add(f"Stat.median({xs})", np.median(xs))

js = "const {Num,Dist,rng,Stat}=require(" + json.dumps(str(root / "assets" / "prob.js")) + ");\nconst out=[];\n" + \
     "\n".join(f"try{{out.push({e});}}catch(err){{out.push(null);}}" for e, _ in cases) + "\nconsole.log(JSON.stringify(out));"
res = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
bad = 0; worst = 0.0
for (e, want), got in zip(cases, res):
    if got is None: print("ERROR", e); bad += 1; continue
    err = abs(got - want) / max(abs(want), 1e-300) if abs(want) > 1e-12 else abs(got - want)
    worst = max(worst, err)
    if err > 1e-9: bad += 1; print(f"MISMATCH {e}: js {got!r} scipy {want!r} rel {err:.2e}")
print(f"{len(cases)} checks, {bad} problems, worst relative error {worst:.1e}")
