# Engineering Probability, drawn: probability for engineers in 15 chapters / 공학 확률 15장

Fifteen chapters in English and Korean, from sample spaces to random processes, with electrical-engineering examples: sample spaces and counting, conditional probability and Bayes' rule, independence and reliability, discrete random variables, expected value and variance, the Poisson distribution and process, continuous random variables, the Gaussian and the Q-function, functions of random variables and MGFs, joint distributions, covariance and Gaussian vectors, conditional expectation and estimation, sums and the limit theorems, confidence intervals and hypothesis tests, and an introduction to random processes (autocorrelation, power spectral density, noise through filters).
한국어 + English 15장, sample space에서 random process까지, 전자공학 예제와 함께: sample space와 counting, conditional probability와 Bayes' rule, independence와 reliability, discrete random variable, expected value와 variance, Poisson distribution과 process, continuous random variable, Gaussian과 Q-function, random variable의 함수와 MGF, joint distribution, covariance와 Gaussian vector, conditional expectation과 estimation, 합과 limit theorem, confidence interval과 hypothesis test, random process 입문 (autocorrelation, power spectral density, filter를 지난 noise).

- Website / 웹사이트: https://15weeks.github.io/probability/ (Korean / 한국어: https://15weeks.github.io/probability/index-KR.html)
- Source / 원본 파일: https://github.com/15weeks/probability

## How the chapters work / 장을 읽는 법
- Press ▶ and a simulation runs: samples pile up one by one and the histogram approaches the theory curve. Sliders, buttons and draggable points change every figure; every simulation uses a fixed seed, so a page always starts the same way.
- ▶를 누르면 simulation이 돌아 sample이 하나씩 쌓이고 histogram이 이론 곡선에 다가간다. slider·단추·끄는 점으로 그림을 바꾼다; simulation은 seed가 고정되어 page는 늘 같은 모습으로 시작한다.
- Every key formula is derived in a numbered "derivation strip": step pictures with the formula piece of each step in the same colour as the full formula (theory blue, simulation orange, the event being computed green, errors and thresholds red, estimates violet).
- 중요한 식마다 번호 붙은 '유도 띠': 단계 그림과, 큰 식과 같은 색으로 칠한 식 조각 (이론 파랑, simulation 주황, 구하는 event 초록, 오류·threshold 빨강, 추정값 보라).
- Each chapter ends with 7 problems, 6 exam-style problems (solutions open on click) and 3 Python exercises (numpy, scipy) with the output of a real run.
- 장마다 연습 문제 7개, 시험 대비 문제 6개 (풀이는 눌러서 펼침), Python 실습 3개 (numpy, scipy; 실제로 돌린 출력).

## Use and copy / 쓰기와 copy
- Keep the whole site: **Fork** this repository, or **Code → Download ZIP** and open `index.html` (works offline; only the font comes from the web).
- 사이트 전체: 이 repository를 **Fork**하거나 **Code → Download ZIP**으로 받아 `index.html`을 연다 (인터넷 없이도 열린다; 글꼴만 web에서).

## Sources and credits / 출처
- The topic list follows the University of Maryland ENEE 324 (Engineering Probability) course page, including the introduction to random processes in its description; the chapters, figures, examples and problems are original.
- 주제 목록은 University of Maryland ENEE 324 (Engineering Probability) 강의 소개 page (강의 설명 끝의 random process 입문 포함)를 따랐고, 장·그림·예제·문제는 모두 새로 만든 것이다.
- Further reading points to section numbers of *Introduction to Probability*, 2nd ed. (Joseph K. Blitzstein and Jessica Hwang) and to lecture numbers of MIT OpenCourseWare 6.041SC (John Tsitsiklis); nothing is copied from them.
- 더 읽을 곳은 *Introduction to Probability* 2판 (Joseph K. Blitzstein, Jessica Hwang)의 절 번호와 MIT OpenCourseWare 6.041SC (John Tsitsiklis)의 강의 번호만 적었다 (내용 복사 없음).
- `tools/chNN_numbers.py` recompute every number in each chapter (Python with numpy, scipy); `tools/check_python.py` runs a page's Python exercises and compares them with the printed output; `tools/check_prob.py` checks the figure library against SciPy.
- `tools/chNN_numbers.py`가 장마다 모든 숫자를 다시 계산하고 (Python, numpy, scipy), `tools/check_python.py`는 page의 Python 실습을 돌려 적힌 출력과 비교하며, `tools/check_prob.py`는 그림 library를 SciPy와 대조한다.
- KaTeX (MIT license) is bundled in `assets/katex/` for offline formulas. The figures use small engines with no external library: `assets/prob.js` (distributions, seeded random numbers, plots, animation) and `assets/pr3d.js` (3D).
