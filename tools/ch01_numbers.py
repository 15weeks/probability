# 1장의 모든 숫자를 다시 계산한다 (sample space, event, axiom, counting, birthday)
# Recompute every number in chapter 1 (sample spaces, events, axioms, counting, birthday)
# 실행 / run: python3 tools/ch01_numbers.py   (numpy, scipy)
from itertools import product, permutations, combinations, combinations_with_replacement
from math import comb, perm, factorial, prod, sqrt, log
from fractions import Fraction as F

dice = list(product(range(1, 7), repeat=2))
P = lambda ev: F(sum(1 for w in dice if ev(w)), 36)
print("== 1-2 dice")
print("|Omega| =", len(dice))
for name, ev in [("sum=7", lambda w: w[0] + w[1] == 7), ("doubles", lambda w: w[0] == w[1]), ("at least one 6", lambda w: 6 in w),
                 ("first > second", lambda w: w[0] > w[1]), ("sum>=9", lambda w: w[0] + w[1] >= 9), ("first even", lambda w: w[0] % 2 == 0)]:
    print(f"  {name}: {P(ev) * 36}/36 = {float(P(ev)):.4f}")
A = lambda w: w[0] % 2 == 0; B = lambda w: w[0] + w[1] >= 9
for name, ev in [("A&B", lambda w: A(w) and B(w)), ("A|B", lambda w: A(w) or B(w)), ("A^c", lambda w: not A(w)), ("A&B^c", lambda w: A(w) and not B(w)),
                 ("(A|B)^c", lambda w: not (A(w) or B(w))), ("A^c&B^c", lambda w: (not A(w)) and (not B(w))), ("A^c&B", lambda w: (not A(w)) and B(w))]:
    print(f"  {name}: {P(ev) * 36}/36 = {float(P(ev)):.4f}")
print("  A&B outcomes:", [w for w in dice if A(w) and B(w)])
print("  B outcomes:", [w for w in dice if B(w)])

print("== 1 bits")
bits = ["".join(b) for b in product("01", repeat=3)]
print("  3-bit words:", bits, len(bits))
print("  exactly two 1s:", [b for b in bits if b.count("1") == 2])
print("  4 coin tosses:", 2 ** 4, "exactly 2 heads:", comb(4, 2))

print("== 3 sums of two dice (PMF)")
for s in range(2, 13):
    n = sum(1 for w in dice if sum(w) == s); print(f"  sum {s}: {n}/36 = {n / 36:.4f}")
print("  wrong 'equally likely sums' answer 1/11 =", round(1 / 11, 4))

print("== 4 axioms / inclusion-exclusion")
pa, pb, pab = 0.05, 0.03, 0.01
print("  chip: P(A or B) =", round(pa + pb - pab, 4), " P(neither) =", round(1 - (pa + pb - pab), 4), " P(A only) =", round(pa - pab, 4))
print("  bound: max(0, pa+pb-1) =", max(0, pa + pb - 1), " min(pa,pb) =", min(pa, pb))
# 3-event example (problem 3): P(A)=.3, P(B)=.2, P(C)=.1, pairwise .05,.04,.02, triple .01
p3 = 0.3 + 0.2 + 0.1 - 0.05 - 0.04 - 0.02 + 0.01
print("  3 events union =", round(p3, 4))

print("== 5 multiplication rule / permutations")
print("  2^48 =", 2 ** 48, f"= {2 ** 48:.3e}")
print("  62^8 =", 62 ** 8, f"= {62 ** 8:.3e}", " seconds at 1e9/s =", 62 ** 8 / 1e9, " days =", round(62 ** 8 / 1e9 / 86400, 2))
print("  26^3*10^3 =", 26 ** 3 * 10 ** 3)
print("  5! =", factorial(5), " P(10,3) =", perm(10, 3), " 3^3 =", 3 ** 3, " 3! =", factorial(3))
print("  IPv4 2^32 =", 2 ** 32)

print("== 6 combinations / bit errors")
print("  C(8,2) =", comb(8, 2), " C(8,0)+C(8,1) =", comb(8, 0) + comb(8, 1), " C(8,k) row:", [comb(8, k) for k in range(9)], " sum =", sum(comb(8, k) for k in range(9)))
print("  C(7,0)+C(7,1) =", comb(7, 0) + comb(7, 1), " 16*(1+7) =", 16 * 8, " 2^7 =", 2 ** 7)
print("  C(52,5) =", comb(52, 5), " C(10,3) =", comb(10, 3), " P(10,3)/3! =", perm(10, 3) // factorial(3))
print("  C(12,k):", [comb(12, k) for k in range(13)])
print("  Pascal check C(7,3) = C(6,2)+C(6,3):", comb(7, 3), comb(6, 2) + comb(6, 3))

print("== 7 four ways (n=4, k=2)")
items = "abcd"
print("  ordered, replacement:", len(list(product(items, repeat=2))), "= 4^2")
print("  ordered, no replacement:", len(list(permutations(items, 2))), "= 4!/2!")
print("  unordered, no replacement:", len(list(combinations(items, 2))), "= C(4,2)")
print("  unordered, replacement:", len(list(combinations_with_replacement(items, 2))), "= C(5,2)")
print("  stars and bars C(n+k-1,k) for n=6,k=3:", comb(8, 3))
# 4-1 예: 순서 없는 중복 뽑기는 같은 가능성이 아님 / unordered-with-replacement outcomes are not equally likely
pairs = list(product(range(1, 3), repeat=2))  # two fair coins as 1,2
print("  two coins unordered: {1,1}:", sum(1 for p in pairs if sorted(p) == [1, 1]), "/4, {1,2}:", sum(1 for p in pairs if sorted(p) == [1, 2]), "/4")

print("== 8 birthday / collisions")
def p_match(k, N):
    return 1 - prod((N - i) / N for i in range(k))
for k in [10, 20, 23, 30, 40, 50, 57, 70]:
    print(f"  N=365 k={k}: {p_match(k, 365):.4f}")
N = 2 ** 16
k50 = next(k for k in range(1, 2000) if p_match(k, N) >= 0.5)
print("  N=65536: k50 =", k50, f" p(k50-1) = {p_match(k50 - 1, N):.4f}  p(k50) = {p_match(k50, N):.4f}", " approx 1.1774*sqrt(N) =", round(1.1774 * sqrt(N), 1))
print("  N=365 approx 1.1774*sqrt(N) =", round(1.1774 * sqrt(365), 2))
print("  N=2^32 approx k50 =", round(1.1774 * sqrt(2 ** 32)))
for k in [100, 300, 1000]:
    print(f"  N=65536 k={k}: {p_match(k, N):.4f}")
# 첫 충돌까지 뽑은 수 K의 분포 / distribution of K = draws until the first collision (N=365)
def pK(k, N):  # P(K = k): 처음 k−1개는 모두 다르고 k번째가 겹침 / first k−1 distinct, k-th collides
    return prod((N - i) / N for i in range(k - 1)) * (k - 1) / N
EK = sum(k * pK(k, 365) for k in range(2, 367))
print("  N=365: E[K] =", round(EK, 3), " mode =", max(range(2, 367), key=lambda k: pK(k, 365)))

print("== problems")
# P1: 4-bit words with at least one 1 → 15/16
print("  P1:", 2 ** 4 - 1, "/16 =", 15 / 16)
# P2: two dice, P(max = 4) = 7/36
print("  P2 max=4:", sum(1 for w in dice if max(w) == 4), "/36")
# P4: PIN of 4 digits all different: 10*9*8*7
print("  P4:", perm(10, 4), " P(all different) =", perm(10, 4) / 10 ** 4)
# P5: 10-bit word, exactly 3 errors and first bit correct: C(9,3)
print("  P5:", comb(10, 3), comb(9, 3))
# P6: committee 3 of 5 EE + 4 CE with at least 1 CE: C(9,3) - C(5,3)
print("  P6:", comb(9, 3), comb(5, 3), comb(9, 3) - comb(5, 3))
# P7: 5 balls into 3 bins unordered with replacement: C(7,5)
print("  P7:", comb(7, 5))
print("== exam")
# E1: 3 dice P(sum = 10) = 27/216
three = list(product(range(1, 7), repeat=3))
print("  E1 three dice sum 10:", sum(1 for w in three if sum(w) == 10), "/216 =", round(27 / 216, 4))
# E2: P(A)=.6, P(B)=.5, P(A∪B)=.8 → P(A∩B)=.3, P(exactly one)=.5
print("  E2:", round(0.6 + 0.5 - 0.8, 2), round(0.8 - 0.3, 2))
# E3: 8 bit 오류 pattern 중 오류 수가 짝수인 것 = 128 / E3: 8-bit error patterns with an even number of errors = 128
print("  E3:", sum(comb(8, k) for k in range(0, 9, 2)), "=", 2 ** 8 // 2)
# P3 (바뀐 숫자) / P3 (new numbers): 0.4+0.3+0.2-(0.1+0.05+0.05)+0.02 = 0.72, 영역 7개 모두 ≥ 0 / all 7 regions ≥ 0
pa, pb, pc, pab, pac, pbc, pabc = 0.4, 0.3, 0.2, 0.1, 0.05, 0.05, 0.02
regions = [pa - pab - pac + pabc, pb - pab - pbc + pabc, pc - pac - pbc + pabc, pab - pabc, pac - pabc, pbc - pabc, pabc]
print("  P3 new:", round(pa + pb + pc - (pab + pac + pbc) + pabc, 4), "regions", [round(r, 2) for r in regions], "sum", round(sum(regions), 4))
# 4절 기운 주사위 / §4 loaded die: P(even) = 0.1 + 0.1 + 0.5 = 0.7
print("  loaded die P(even):", round(0.1 + 0.1 + 0.5, 4))
# E4: anagrams of LEVEL = 5!/(2!2!) = 30
print("  E4:", factorial(5) // (factorial(2) * factorial(2)))
# E5: poker-like: 5 cards from 52, exactly 2 aces: C(4,2)C(48,3)/C(52,5)
pe5 = comb(4, 2) * comb(48, 3) / comb(52, 5)
print("  E5:", comb(4, 2) * comb(48, 3), "/", comb(52, 5), "=", round(pe5, 4))
# E6: k random 8-bit IDs (N=256), P(collision) for k = 20
print("  E6 N=256 k=20:", round(p_match(20, 256), 4), " k50:", next(k for k in range(1, 300) if p_match(k, 256) >= 0.5))
print("== python practice")
print("  M1: len(list(product(range(1,7),repeat=2))) = 36; sum==7 count 6")
print("  M2: comb(8,2) =", comb(8, 2), " perm(10,4) =", perm(10, 4))
print("  M3: p_match(23,365) =", round(p_match(23, 365), 4))
