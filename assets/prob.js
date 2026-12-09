/* ENEE324 확률 도구 (외부 library 없음): distribution (pmf·pdf·cdf·quantile), random number, 기술 통계, 그래프 (Plot), 움직임 (anim). pr.js 다음에 읽는다.
   ENEE324 probability toolkit (no external library): distributions, random numbers, descriptive statistics, plots (Plot), animation (anim). Load after pr.js.
   숫자 부분 (Num, Dist, rng, Stat)은 DOM을 쓰지 않아 node에서도 돈다: tools/check_prob.py가 SciPy와 맞춰 본다.
   The numeric part (Num, Dist, rng, Stat) does not touch the DOM, so it runs in node too: tools/check_prob.py compares it with SciPy. */
"use strict";

/* ---------- 수치 함수 / numerical functions ---------- */
const Num = {
  // 감마 함수의 log (Lanczos g = 7) / log-gamma (Lanczos, g = 7), about 1e-15 relative
  lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - Num.lgamma(1 - x);
    const C = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    x -= 1; let a = C[0]; const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += C[i] / (x + i);
    return 0.9189385332046727 + (x + 0.5) * Math.log(t) - t + Math.log(a);
  },
  // n!, nCk, nPk: 작은 n은 정확한 정수, 큰 n은 log로 / exact integers for small n, via logs for large n
  fact(n) { if (n < 0) return NaN; if (n > 170) return Infinity; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; },
  choose(n, k) {
    if (k < 0 || k > n) return 0; k = Math.min(k, n - k);
    if (n <= 1000) { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r < 9e15 ? Math.round(r) : r; }
    return Math.exp(Num.lchoose(n, k));
  },
  lchoose(n, k) { return Num.lgamma(n + 1) - Num.lgamma(k + 1) - Num.lgamma(n - k + 1); },
  perm(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r *= n - i; return r; },
  // 표준 normal의 꼬리 Φ(−z) (Hart/Cody 5666, West 2005): 상대 오차 약 1e-14, 아주 작은 꼬리도 정확
  // Lower tail Φ(−z) for z ≥ 0 (Hart/Cody 5666 as given by West 2005): ~1e-14 relative, accurate deep in the tail
  _tail(z) {
    if (z > 37) return 0;
    const e = Math.exp(-z * z / 2);
    if (z < 7.07106781186547) {
      let n = 3.52624965998911e-02 * z + 0.700383064443688; n = n * z + 6.37396220353165; n = n * z + 33.912866078383; n = n * z + 112.079291497871;
      n = n * z + 221.213596169931; n = n * z + 220.206867912376;
      let d = 8.83883476483184e-02 * z + 1.75566716318264; d = d * z + 16.064177579207; d = d * z + 86.7807322029461; d = d * z + 296.564248779674;
      d = d * z + 637.333633378831; d = d * z + 793.826512519948; d = d * z + 440.413735824752;
      return e * n / d;
    }
    let b = z + 0.65; b = z + 4 / b; b = z + 3 / b; b = z + 2 / b; b = z + 1 / b;
    return e / b / 2.506628274631;
  },
  Phi(x) { return x >= 0 ? 1 - Num._tail(x) : Num._tail(-x); },
  Q(x) { return x >= 0 ? Num._tail(x) : 1 - Num._tail(-x); },          // Q(x) = 1 − Φ(x): bit error rate에 쓴다 / used for bit error rates
  erf(x) { return x >= 0 ? 1 - 2 * Num._tail(x * Math.SQRT2) : -(1 - 2 * Num._tail(-x * Math.SQRT2)); },
  erfc(x) { return 2 * Num.Q(x * Math.SQRT2); },
  // Φ⁻¹ (Acklam + Halley 한 번) / inverse normal CDF (Acklam, then one Halley step): ~1e-15
  PhiInv(p) {
    if (!(p > 0 && p < 1)) return p === 0 ? -Infinity : p === 1 ? Infinity : NaN;
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    let x, q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    const e = Num.Phi(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2);
    return x - u / (1 + x * u / 2);
  },
  QInv(p) { return -Num.PhiInv(p); },
  // 정규화된 불완전 감마 P(a, x) (급수 / 연분수) / regularized lower incomplete gamma P(a, x) (series / continued fraction)
  gammaP(a, x) {
    if (x <= 0) return 0;
    const gln = Num.lgamma(a);
    if (x < a + 1) {
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 0; n < 1000; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; }
      return sum * Math.exp(-x + a * Math.log(x) - gln);
    }
    return 1 - Num.gammaQcf(a, x, gln);
  },
  gammaQ(a, x) { if (x <= 0) return 1; if (x < a + 1) return 1 - Num.gammaP(a, x); return Num.gammaQcf(a, x, Num.lgamma(a)); },
  gammaQcf(a, x, gln) {
    const FPMIN = 1e-300; let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a); b += 2;
      d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
    }
    return Math.exp(-x + a * Math.log(x) - gln) * h;
  },
  // 정규화된 불완전 베타 I_x(a, b) / regularized incomplete beta I_x(a, b)
  betaI(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(Num.lgamma(a + b) - Num.lgamma(a) - Num.lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * Num._betacf(x, a, b) / a;
    return 1 - bt * Num._betacf(1 - x, b, a) / b;
  },
  _betacf(x, a, b) {
    const FPMIN = 1e-300; const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m < 1000; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
    }
    return h;
  },
  // 단조 증가 함수 F의 역 (구간 넓히기 + 이분법) / inverse of an increasing F (bracket, then bisection)
  invert(F, p, lo, hi) {
    let a = lo, b = hi;
    while (F(b) < p && b < 1e12) { a = b; b = b <= 0 ? 1 : b * 2; }
    while (F(a) > p && a > -1e12) { b = a; a = a >= 0 ? -1 : a * 2; }
    for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (F(m) < p) a = m; else b = m; if (b - a < 1e-13 * Math.max(1, Math.abs(m))) break; }
    return (a + b) / 2;
  },
  // 사다리꼴 integral (그림의 면적 확인용) / trapezoid rule (area checks in figures)
  integrate(f, a, b, n = 2000) { const h = (b - a) / n; let s = (f(a) + f(b)) / 2; for (let i = 1; i < n; i++) s += f(a + i * h); return s * h; }
};

/* ---------- distribution / distributions ----------
   이산 distribution은 pmf(k), cdf(k); 연속 distribution은 pdf(x), cdf(x), q(p) (quantile); 모두 mean, var.
   Discrete: pmf(k), cdf(k). Continuous: pdf(x), cdf(x), q(p) = quantile. All have mean and var.
   이산 distribution의 support: support() → [최소, 최대] (그림의 막대 범위) / discrete support() → [min, max] for bar plots */
const Dist = {
  bern(p) {
    return { kind: "d", pmf: k => k === 1 ? p : k === 0 ? 1 - p : 0, cdf: k => k < 0 ? 0 : k < 1 ? 1 - p : 1, mean: p, var: p * (1 - p), support: () => [0, 1] };
  },
  binom(n, p) {
    const pmf = k => {
      if (k < 0 || k > n || k !== Math.floor(k)) return 0;
      if (p === 0) return k === 0 ? 1 : 0; if (p === 1) return k === n ? 1 : 0;
      return Math.exp(Num.lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
    };
    return { kind: "d", n, p, pmf, cdf: k => { let s = 0; for (let i = 0; i <= Math.min(n, Math.floor(k)); i++) s += pmf(i); return Math.min(1, s); },
      mean: n * p, var: n * p * (1 - p), support: () => [0, n] };
  },
  // 첫 성공까지의 시행 횟수 X ∈ {1, 2, …} (EE 교과서 방식). Blitzstein–Hwang의 Geom(p)는 실패 횟수 = X − 1
  // Number of trials up to and including the first success, X ∈ {1, 2, …} (EE textbooks). Blitzstein–Hwang's Geom(p) counts failures = X − 1
  geom(p) {
    return { kind: "d", p, pmf: k => (k >= 1 && k === Math.floor(k)) ? Math.pow(1 - p, k - 1) * p : 0, cdf: k => k < 1 ? 0 : 1 - Math.pow(1 - p, Math.floor(k)),
      mean: 1 / p, var: (1 - p) / (p * p), support: () => [1, Math.max(1, Math.ceil(Math.log(1e-4) / Math.log(1 - p)))] };
  },
  // N개 중 K개가 '성공'인 상자에서 n개를 꺼낼 때 성공 개수 / successes among n draws without replacement from N items with K successes
  hypergeom(N, K, n) {
    const pmf = k => (k < Math.max(0, n - (N - K)) || k > Math.min(n, K)) ? 0 : Math.exp(Num.lchoose(K, k) + Num.lchoose(N - K, n - k) - Num.lchoose(N, n));
    return { kind: "d", pmf, cdf: k => { let s = 0; for (let i = Math.max(0, n - (N - K)); i <= Math.min(Math.floor(k), n, K); i++) s += pmf(i); return Math.min(1, s); },
      mean: n * K / N, var: n * (K / N) * (1 - K / N) * (N - n) / (N - 1), support: () => [Math.max(0, n - (N - K)), Math.min(n, K)] };
  },
  poisson(lam) {
    const pmf = k => (k < 0 || k !== Math.floor(k)) ? 0 : lam === 0 ? (k === 0 ? 1 : 0) : Math.exp(-lam + k * Math.log(lam) - Num.lgamma(k + 1));
    return { kind: "d", lam, pmf, cdf: k => k < 0 ? 0 : Num.gammaQ(Math.floor(k) + 1, lam), mean: lam, var: lam,
      support: () => [0, Math.max(5, Math.ceil(lam + 6 * Math.sqrt(lam) + 4))] };
  },
  unifd(a, b) { const n = b - a + 1; return { kind: "d", pmf: k => (k >= a && k <= b && k === Math.floor(k)) ? 1 / n : 0, cdf: k => k < a ? 0 : k >= b ? 1 : (Math.floor(k) - a + 1) / n, mean: (a + b) / 2, var: (n * n - 1) / 12, support: () => [a, b] }; },
  unif(a, b) { return { kind: "c", pdf: x => (x >= a && x <= b) ? 1 / (b - a) : 0, cdf: x => x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a), q: p => a + p * (b - a), mean: (a + b) / 2, var: (b - a) * (b - a) / 12, range: () => [a, b] }; },
  expo(lam) { return { kind: "c", lam, pdf: x => x < 0 ? 0 : lam * Math.exp(-lam * x), cdf: x => x <= 0 ? 0 : 1 - Math.exp(-lam * x), q: p => -Math.log(1 - p) / lam, mean: 1 / lam, var: 1 / (lam * lam), range: () => [0, 7 / lam] }; },
  norm(mu = 0, s = 1) {
    return { kind: "c", mu, s, pdf: x => Math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * 2.5066282746310002), cdf: x => Num.Phi((x - mu) / s), sf: x => Num.Q((x - mu) / s),
      q: p => mu + s * Num.PhiInv(p), mean: mu, var: s * s, range: () => [mu - 4 * s, mu + 4 * s] };
  },
  // Erlang / gamma (모양 k, 비율 λ): Poisson process의 k번째 도착 시각 / shape k, rate λ: the k-th arrival time of a Poisson process
  gamma(k, lam) {
    return { kind: "c", pdf: x => x <= 0 ? 0 : Math.exp(k * Math.log(lam) + (k - 1) * Math.log(x) - lam * x - Num.lgamma(k)), cdf: x => Num.gammaP(k, lam * x),
      q: p => Num.invert(x => Num.gammaP(k, lam * x), p, 0, k / lam), mean: k / lam, var: k / (lam * lam), range: () => [0, (k + 6 * Math.sqrt(k) + 2) / lam] };
  },
  chi2(k) {
    return { kind: "c", pdf: x => x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.LN2 - Num.lgamma(k / 2)), cdf: x => Num.gammaP(k / 2, x / 2),
      q: p => Num.invert(x => Num.gammaP(k / 2, x / 2), p, 0, k), mean: k, var: 2 * k, range: () => [0, k + 6 * Math.sqrt(2 * k)] };
  },
  t(nu) {
    const lc = Num.lgamma((nu + 1) / 2) - Num.lgamma(nu / 2) - 0.5 * Math.log(nu * Math.PI);
    const cdf = x => { const ib = Num.betaI(nu / (nu + x * x), nu / 2, 0.5); return x >= 0 ? 1 - ib / 2 : ib / 2; };
    return { kind: "c", pdf: x => Math.exp(lc - (nu + 1) / 2 * Math.log(1 + x * x / nu)), cdf, q: p => Num.invert(cdf, p, -10, 10), mean: 0, var: nu > 2 ? nu / (nu - 2) : Infinity, range: () => [-5, 5] };
  },
  F(d1, d2) {
    const lc = 0.5 * d1 * Math.log(d1) + 0.5 * d2 * Math.log(d2) - (Num.lgamma(d1 / 2) + Num.lgamma(d2 / 2) - Num.lgamma((d1 + d2) / 2));
    const cdf = x => x <= 0 ? 0 : Num.betaI(d1 * x / (d1 * x + d2), d1 / 2, d2 / 2);
    return { kind: "c", pdf: x => x <= 0 ? 0 : Math.exp(lc + (d1 / 2 - 1) * Math.log(x) - (d1 + d2) / 2 * Math.log(d2 + d1 * x)), cdf, q: p => Num.invert(cdf, p, 0, 5),
      mean: d2 > 2 ? d2 / (d2 - 2) : Infinity, var: d2 > 4 ? 2 * d2 * d2 * (d1 + d2 - 2) / (d1 * (d2 - 2) ** 2 * (d2 - 4)) : Infinity, range: () => [0, 5] };
  },
  // 2변수 normal 밀도 / bivariate normal density
  binorm(mx, my, sx, sy, rho) {
    const k = 1 / (2 * Math.PI * sx * sy * Math.sqrt(1 - rho * rho));
    return { pdf: (x, y) => { const u = (x - mx) / sx, v = (y - my) / sy; return k * Math.exp(-(u * u - 2 * rho * u * v + v * v) / (2 * (1 - rho * rho))); } };
  }
};

/* ---------- random number: 씨앗이 같으면 같은 수열 (그림이 늘 같은 예로 시작) / seeded random numbers: same seed, same sequence ---------- */
function rng(seed = 1) {
  let a = seed >>> 0, spare = null;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = {
    u,
    int: (lo, hi) => lo + Math.floor(u() * (hi - lo + 1)),          // lo..hi 정수 / integer in lo..hi
    bern: p => (u() < p ? 1 : 0),
    norm(mu = 0, s = 1) {                                              // Box–Muller
      if (spare !== null) { const z = spare; spare = null; return mu + s * z; }
      let v1, v2, r; do { v1 = 2 * u() - 1; v2 = 2 * u() - 1; r = v1 * v1 + v2 * v2; } while (r >= 1 || r === 0);
      const f = Math.sqrt(-2 * Math.log(r) / r); spare = v2 * f; return mu + s * v1 * f;
    },
    expo: lam => -Math.log(1 - u()) / lam,
    geom: p => Math.max(1, Math.ceil(Math.log(1 - u()) / Math.log(1 - p))),   // 첫 성공까지 시행 수 / trials to the first success
    binom(n, p) { let k = 0; for (let i = 0; i < n; i++) if (u() < p) k++; return k; },
    poisson(lam) {                                                     // 역함수 방법 / inversion
      let k = 0, p = Math.exp(-lam), F = p; const x = u();
      if (lam > 500) return Math.max(0, Math.round(R.norm(lam, Math.sqrt(lam))));
      while (x > F && k < 10000) { k++; p *= lam / k; F += p; }
      return k;
    },
    pick: arr => arr[Math.floor(u() * arr.length)],
    shuffle(arr) { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; },
    reseed(s) { a = s >>> 0; spare = null; }
  };
  return R;
}

/* ---------- 기술 통계 / descriptive statistics ---------- */
const Stat = {
  sum: x => x.reduce((a, b) => a + b, 0),
  mean: x => x.reduce((a, b) => a + b, 0) / x.length,
  // sample variance (n − 1로 나눔) / sample variance (divide by n − 1); pop = true면 n으로 / pop = true divides by n
  var(x, pop = false) { const m = Stat.mean(x); return x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - (pop ? 0 : 1)); },
  sd(x, pop = false) { return Math.sqrt(Stat.var(x, pop)); },
  // numpy 기본과 같은 quantile (선형 보간, type 7) / quantile like numpy's default (linear interpolation, type 7)
  quantile(x, q) { const s = x.slice().sort((a, b) => a - b), h = (s.length - 1) * q, i = Math.floor(h); return i + 1 < s.length ? s[i] + (h - i) * (s[i + 1] - s[i]) : s[i]; },
  median: x => Stat.quantile(x, 0.5),
  // 구간 edges (길이 m + 1)에 들어간 개수; 마지막 칸은 오른쪽 끝 포함 (numpy.histogram과 같음)
  // counts in bins given by edges (length m + 1); the last bin includes its right edge (like numpy.histogram)
  hist(x, edges) {
    const m = edges.length - 1, c = new Array(m).fill(0);
    x.forEach(v => {
      if (v < edges[0] || v > edges[m]) return;
      let i = Math.min(m - 1, Math.floor((v - edges[0]) / (edges[m] - edges[0]) * m));
      while (i > 0 && v < edges[i]) i--; while (i < m - 1 && v >= edges[i + 1]) i++;
      c[i]++;
    });
    return c;
  },
  edges(a, b, m) { return Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m); },
  cov(x, y) { const mx = Stat.mean(x), my = Stat.mean(y); let s = 0; for (let i = 0; i < x.length; i++) s += (x[i] - mx) * (y[i] - my); return s / (x.length - 1); },
  corr(x, y) { return Stat.cov(x, y) / (Stat.sd(x) * Stat.sd(y)); }
};

/* ---------- 그래프 (canvas): data 좌표 ↔ 화면 / plots on a canvas: data coordinates ↔ screen ----------
   const P = new Plot(ctx, c, box, [x0, x1], [y0, y1]);  P.axes({xt, yt, xlabel, ylabel});  P.curve(f); P.area(f, a, b); P.bars(...)
   색 이름 (c의 key: ink, muted, sig, ok, miss, fa, vio …) 또는 CSS 색 / colours are keys of col() or CSS colours */
class Plot {
  constructor(ctx, c, box, xr, yr) { this.ctx = ctx; this.c = c; this.b = box; this.xr = xr; this.yr = yr; }
  col(k, fb) { return k ? (this.c[k] || k) : (fb ? (this.c[fb] || fb) : this.c.ink); }
  X(x) { return this.b.l + (x - this.xr[0]) / (this.xr[1] - this.xr[0]) * this.b.w; }
  Y(y) { return this.b.t + this.b.h - (y - this.yr[0]) / (this.yr[1] - this.yr[0]) * this.b.h; }
  ix(sx) { return this.xr[0] + (sx - this.b.l) / this.b.w * (this.xr[1] - this.xr[0]); }        // 화면 → data / screen → data
  iy(sy) { return this.yr[0] + (this.b.t + this.b.h - sy) / this.b.h * (this.yr[1] - this.yr[0]); }
  axes(o = {}) { axes(this.ctx, this.c, this.b, this.xr, this.yr, o); return this; }
  clip(fn) { clipBox(this.ctx, { l: this.b.l, t: this.b.t - 1, w: this.b.w, h: this.b.h + 1 }); fn(); this.ctx.restore(); }
  // 함수 그래프 / graph of f on [a, b]
  curve(f, a = this.xr[0], b = this.xr[1], o = {}) {
    const n = o.n || 240, pts = [];
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); if (isFinite(y)) pts.push([this.X(x), this.Y(y)]); }
    this.clip(() => line(this.ctx, pts, this.col(o.color), o.lw || 2, o.dash || null));
  }
  // f 아래 넓이 (a에서 b까지) 칠하기 / shade the area under f from a to b
  area(f, a, b, o = {}) {
    a = Math.max(a, this.xr[0]); b = Math.min(b, this.xr[1]); if (!(b > a)) return;
    const n = o.n || 160, pts = [[this.X(a), this.Y(o.base ?? 0)]];
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; pts.push([this.X(x), this.Y(f(x))]); }
    pts.push([this.X(b), this.Y(o.base ?? 0)]);
    this.clip(() => { this.ctx.save(); this.ctx.globalAlpha = o.alpha ?? 0.3; poly2(this.ctx, pts, this.col(o.color, "sig"), null); this.ctx.restore(); });
  }
  // 막대 (pmf): xs 위치, hs 높이, 폭 w (데이터 단위) / bars (pmf) at xs with heights hs and width w (data units)
  bars(xs, hs, o = {}) {
    const w = o.w ?? 0.7, ctx = this.ctx;
    this.clip(() => xs.forEach((x, i) => {
      const h = hs[i]; if (!(h > 0)) return;
      const x0 = this.X(x - w / 2), x1 = this.X(x + w / 2), y0 = this.Y(0), y1 = this.Y(h);
      const fill = typeof o.color === "function" ? o.color(x, i) : this.col(o.color, "sig");
      ctx.save(); ctx.globalAlpha = o.alpha ?? 0.85; ctx.fillStyle = fill; ctx.fillRect(x0, y1, Math.max(1, x1 - x0), y0 - y1); ctx.restore();
      if (o.stroke) { ctx.save(); ctx.strokeStyle = this.col(o.stroke); ctx.lineWidth = 1; ctx.strokeRect(x0, y1, Math.max(1, x1 - x0), y0 - y1); ctx.restore(); }
    }));
  }
  // 막대 대신 막대기 + 동그라미 / stems with dots instead of bars
  stems(xs, hs, o = {}) {
    const ctx = this.ctx, colr = this.col(o.color, "sig");
    this.clip(() => xs.forEach((x, i) => { if (!(hs[i] > 0)) return; line(ctx, [[this.X(x), this.Y(0)], [this.X(x), this.Y(hs[i])]], colr, o.lw || 2); dot(ctx, this.X(x), this.Y(hs[i]), o.r || 4, colr); }));
  }
  // histogram: edges (길이 m + 1)와 높이 / histogram from edges (length m + 1) and heights
  hist(edges, hs, o = {}) {
    const ctx = this.ctx, fill = this.col(o.color, "sig");
    this.clip(() => hs.forEach((h, i) => {
      if (!(h > 0)) return; const x0 = this.X(edges[i]), x1 = this.X(edges[i + 1]), y0 = this.Y(0), y1 = this.Y(h);
      ctx.save(); ctx.globalAlpha = o.alpha ?? 0.55; ctx.fillStyle = fill; ctx.fillRect(x0 + 0.5, y1, Math.max(1, x1 - x0 - 1), y0 - y1); ctx.restore();
    }));
  }
  // 계단 (CDF) / step function (CDF)
  steps(xs, Fs, o = {}) {
    const ctx = this.ctx, colr = this.col(o.color, "sig");
    this.clip(() => {
      for (let i = 0; i < xs.length; i++) {
        const x0 = xs[i], x1 = i + 1 < xs.length ? xs[i + 1] : this.xr[1];
        line(ctx, [[this.X(x0), this.Y(Fs[i])], [this.X(x1), this.Y(Fs[i])]], colr, o.lw || 2);
        dot(ctx, this.X(x0), this.Y(Fs[i]), 3.5, colr);
        if (i + 1 < xs.length) dot(ctx, this.X(x1), this.Y(Fs[i]), 3.5, this.c.bg, colr);
      }
    });
  }
  pts(ps, o = {}) { const ctx = this.ctx, colr = this.col(o.color, "sig"); this.clip(() => ps.forEach(p => { ctx.save(); ctx.globalAlpha = o.alpha ?? 0.8; dot(ctx, this.X(p[0]), this.Y(p[1]), o.r || 3, typeof o.color === "function" ? o.color(p) : colr); ctx.restore(); })); }
  vline(x, o = {}) { if (x < this.xr[0] || x > this.xr[1]) return; line(this.ctx, [[this.X(x), this.b.t], [this.X(x), this.b.t + this.b.h]], this.col(o.color, "muted"), o.lw || 1.5, o.dash === undefined ? [5, 4] : o.dash); }
  hline(y, o = {}) { if (y < this.yr[0] || y > this.yr[1]) return; line(this.ctx, [[this.b.l, this.Y(y)], [this.b.l + this.b.w, this.Y(y)]], this.col(o.color, "muted"), o.lw || 1.5, o.dash === undefined ? [5, 4] : o.dash); }
  seg(x0, y0, x1, y1, o = {}) { line(this.ctx, [[this.X(x0), this.Y(y0)], [this.X(x1), this.Y(y1)]], this.col(o.color), o.lw || 2, o.dash || null); }
  label(x, y, s, o = {}) { txt(this.ctx, s, this.X(x) + (o.dx || 0), this.Y(y) + (o.dy || 0), { color: this.col(o.color, "ink"), size: o.size || 12, align: o.align || "left", w: o.w, it: o.it, mono: o.mono }); }
  // 범례 (오른쪽 위) / legend (top right): items = [[색, 글], …]
  legend(items, o = {}) {
    const ctx = this.ctx; let y = this.b.t + 6; const x = this.b.l + this.b.w - (o.w || 150);
    items.forEach(([cl, s]) => { ctx.save(); ctx.fillStyle = this.col(cl); ctx.globalAlpha = 0.85; ctx.fillRect(x, y, 12, 10); ctx.restore(); txt(ctx, s, x + 17, y + 9, { color: this.c.ink, size: 11.5 }); y += 17; });
  }
}
// 깔끔한 눈금 / nice tick values for a range
function niceTicks(a, b, n = 5) {
  const span = b - a, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  const st = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out = [];
  for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + 1e-9 * st; v += st) out.push(+v.toFixed(10));
  return out;
}
// 그래프 상자: 여백을 둔 box / a plot box with margins
const plotBox = (w, h, m = {}) => ({ l: m.l ?? 52, t: m.t ?? 22, w: w - (m.l ?? 52) - (m.r ?? 16), h: h - (m.t ?? 22) - (m.b ?? 38) });

/* ---------- 움직임: 재생·멈춤·한 걸음·처음으로 / animation: play, pause, one step, reset ----------
   const A = anim({ step: dt => {...; return 계속할지 / keep going?}, draw: () => f.repaint(), play: "b1p", once: "b1s", reset: "b1r", onReset: () => {...} })
   - 화면에 보일 때만 돈다 (IntersectionObserver), 탭이 숨으면 멈춘다 / runs only while visible and while the tab is shown
   - prefers-reduced-motion이면 저절로 시작하지 않는다 (누르면 돈다) / with reduced motion it never starts by itself (a click still runs it) */
const REDUCED = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function anim(o) {
  const st = { on: false, raf: 0, last: 0, visible: true };
  const btn = o.play ? document.getElementById(o.play) : null;
  const label = () => { if (btn) btn.textContent = st.on ? tr("❚❚ 멈춤", "❚❚ Pause") : tr("▶ 재생", "▶ Play"); };
  const frame = t => {
    if (!st.on) return;
    const dt = st.last ? Math.min(0.1, (t - st.last) / 1000) : 0; st.last = t;
    if (st.visible && !document.hidden) { const more = o.step(dt); o.draw(); if (more === false) { stop(); return; } }
    st.raf = requestAnimationFrame(frame);
  };
  const start = () => { if (st.on) return; st.on = true; st.last = 0; label(); st.raf = requestAnimationFrame(frame); };
  const stop = () => { st.on = false; cancelAnimationFrame(st.raf); label(); };
  if (btn) btn.addEventListener("click", () => (st.on ? stop() : start()));
  if (o.once) { const b = document.getElementById(o.once); if (b) b.addEventListener("click", () => { stop(); o.step(o.stepDt ?? 1 / 30, true); o.draw(); }); }
  if (o.reset) { const b = document.getElementById(o.reset); if (b) b.addEventListener("click", () => { stop(); if (o.onReset) o.onReset(); o.draw(); }); }
  if (o.target && "IntersectionObserver" in window) new IntersectionObserver(es => { st.visible = es[0].isIntersecting; }).observe(document.getElementById(o.target));
  label();
  if (o.auto && !REDUCED) start();
  return { start, stop, get running() { return st.on; } };
}

/* 읽기 칸에 글과 식을 섞어 쓴다: parts = ["글", {tex: "…"}, "글", …] (KaTeX 안에는 한글을 넣지 않는다)
   Write text mixed with formulas into a readout: parts = ["text", {tex: "…"}, …] (no Korean inside KaTeX) */
function readMix(id, parts) {
  const el = typeof id === "string" ? document.getElementById(id) : id; if (!el) return;
  el.textContent = "";
  parts.forEach(p => {
    if (p && typeof p === "object" && p.br) { el.appendChild(document.createElement("br")); return; }
    if (p && typeof p === "object" && "tex" in p) { const s = document.createElement("span"); texInto(s, p.tex, false); el.appendChild(s); return; }
    el.appendChild(document.createTextNode(String(p)));
  });
}

/* node에서 숫자 검사용 / for numeric checks in node */
if (typeof module !== "undefined") module.exports = { Num, Dist, rng, Stat, niceTicks };
