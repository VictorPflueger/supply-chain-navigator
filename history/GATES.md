# Gates: Navigator 3.0.0 on Vici 2.0

OWNS: index.html, favicon.svg, css/**, js/**, data/**, tests/**, vici/**, history/**, .github/**, README.md, DESIGN.md, DEMO_SCRIPT.md, DATA_SOURCES.md

Scope: Navigator rebuilt as a Vici 2.0 exhibit on ViciDesign bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235, with its case, figures, live run and tests intact, nothing moving on by itself, and the docs raised to 3.0.0. Run from the repository root with ViciDesign at that commit in ../ViciDesign and Playwright on NODE_PATH.

- [x] G1: vici/ holds dist/ and assets/ of the pinned commit byte for byte, and vici/README.md names that commit
  CHECK: node tests/files.mjs vici --require-vici
  EXPECT: VICI PINNED bc5a0e6
  EVIDENCE: automatic-evidence=v1; definition-sha256=a50b5cfc61927f0867d2a3540badb6bd9ae582a10801d1dd7a5de80524272756; exit=0; EXPECT=matched; output-sha256=0d05e6b07662ce211628c5231a2dc8c466d9765dc22172a6f952ab48fd33b8c8; output-bytes=411; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G2: Vici's check-page.mjs passes index.html: no 1.x name, guide, byline, writing, AI notice, exhibits, counts, short forms, panels, nothing moves on by itself, storage, security policy
  CHECK: node ../ViciDesign/integrations/claude/skills/vici/scripts/check-page.mjs index.html
  EXPECT: PAGE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cbb4cfb886b43b725e56940cd302d0b311a9c83dcc82a05ce768cb9f82a528ac; exit=0; EXPECT=matched; output-sha256=c385fa7c2d422dbcf4c7ed44ce32ada63a5fdb4661b1457d4b385d9e1c528778; output-bytes=317; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G3: Vici's guide browser test passes against the page over http, and every chapter fits 1280 × 720 and 1366 × 768
  CHECK: node tests/guide.mjs --require-vici
  EXPECT: /GUIDE BEHAVIOUR OK[\s\S]*GUIDE OK/
  EVIDENCE: automatic-evidence=v1; definition-sha256=ff1d0a9262fe9901e1ac49da303fbcfd39465f0d4a80872a441f8dfcf82d5e46; exit=0; EXPECT=matched; output-sha256=fa0550d97de0078052a00bc6b0e4a07d7e0e56114922a1c2f679afb22a820c73; output-bytes=593; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G4: No auto-advance: each of the five steps, opened and left 30 s without input, keeps its step, its claim and the bar's words, shows no countdown, and approving an option does not open Prepare by itself
  CHECK: node tests/exhibit.mjs idle
  EXPECT: IDLE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c3ffcf81e736f01791fe31f3361557f1822d5d2e4a035cf8d2d685665295dc72; exit=0; EXPECT=matched; output-sha256=3c024931a9d7282e5bc99e52ccae5a95e5ce23c7c9d15a7c8fea2ff35820df96; output-bytes=1852; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G5: The screen is an exhibit at 1280 × 720 on every step: the band with SIMULATION and the stepper marking the current step, an h1 claim with its figure in a mark, two to four key figures beside it, numbered exhibits with a source line, the decision bar with one primary action, the byline in the screen's foot, and every option with Do nothing above the bar at the decision
  CHECK: node tests/exhibit.mjs layout
  EXPECT: EXHIBIT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1d3cc1817f8b9f61469d412e5a96810ac4af67300e5c01a5eac61e027371568; exit=0; EXPECT=matched; output-sha256=841e1dc8b2e9febf1843eb643fc267594794ab1868502d26acfb7238214cd5c0; output-bytes=543; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G6: The page icon is globe, Vici 2.0's name for the card's globe-hex, in the favicon, the band and the loading screen, and no globe-hex is left
  CHECK: node tests/exhibit.mjs icon
  EXPECT: ICON OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=da6d77ac96e6140edb5f7bb5aca64a45e098a5f584c0e89c41d6786e33443687; exit=0; EXPECT=matched; output-sha256=8af62c170d980613f95a15c075523b6739ebbac270ddd2865560cd9731b6fdac; output-bytes=331; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G7: The case is unchanged: every figure on the page, in the guide and in the docs equals the engine's, for all six scenarios
  CHECK: node tests/figures.mjs
  EXPECT: /FIGURES OK[\s\S]*DOCS MATCH/
  EVIDENCE: automatic-evidence=v1; definition-sha256=43cb60fd449963c108dbb7d66f54b2084ccd6b01006caef84cc4af194d3dad4b; exit=0; EXPECT=matched; output-sha256=8ee0c09f614042cbb63eb1e003b25a8a80353c86fad249c7645c402c222ef6b8; output-bytes=2385; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G8: Navigator's whole test suite, brought to Vici 2.0, passes with no suite skipped
  CHECK: node tests/run-all.mjs --require-vici
  EXPECT: ALL SUITES PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=108add473e25279e5515e70c8c4129d69c721be438b29bd1199658eb2e82b42e; exit=0; EXPECT=matched; output-sha256=3c0b655ec4572614402190ab98a6fa397e2a6b2a7ed04c8108cd6365ecd04afb; output-bytes=23861; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G9: The live run still works against a stand-in API, the key stays in page memory only, and a full run leaves only Vici's allowed keys in the browser (storedKeyProblems empty)
  CHECK: node tests/live.mjs
  EXPECT: /LIVE OK[\s\S]*STORAGE OK/
  EVIDENCE: automatic-evidence=v1; definition-sha256=a2f2d23f442079eeb3000d58566eabacf7dc3df1bace73d4d14332997eb321a1; exit=0; EXPECT=matched; output-sha256=dbadce43872d4c97dd52bc48c357cc69b118194ab0e865b836c8454314730d85; output-bytes=2199; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G10: No test was skipped or deleted to get green: every suite of 2.1.1 is still in the runner
  CHECK: node tests/files.mjs suites
  EXPECT: SUITES KEPT
  EVIDENCE: automatic-evidence=v1; definition-sha256=e8f4365adf29cb8533c3bd6bca6f8fb086fc3d1aa2129b94c6c16c1ea3f85078; exit=0; EXPECT=matched; output-sha256=738d5d3cefb839e652b40f6dc68f2da2b95d562427887a9d6c4b1d2b59f66b93; output-bytes=285; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G11: README, DESIGN.md and DEMO_SCRIPT.md describe the page as it now is, at version 3.0.0, and name no 1.x part
  CHECK: node tests/files.mjs docs
  EXPECT: DOCS 3.0.0 OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f3ee7a3e2e28f9e6f7b062b3481947d683e15c8639f984cab40df1f89c04c2f6; exit=0; EXPECT=matched; output-sha256=328e04937a67095a9a5b1d1eaf61d384aade9eab4b4b8f833589da62a26db985; output-bytes=654; shell=/bin/sh; cwd=/home/user/nav; path=f6b375b648be/16 entries

- [x] G12: Screenshots at 1920 × 1080, 1280 × 720 and 375 px, light and dark, are on the pull request
  EVIDENCE: 12 screenshots in history/screenshots-3.0.0, shown in PR #10's body (2026-12-07)

- [x] G13: The review skills of the project instructions ran and their findings are fixed: impeccable audit and critique, unslop, accessibility review against WCAG 2.2 AA, ux-heuristics, refactoring-ui, steve-jobs-design-review, verification-before-completion, code-review
  EVIDENCE: code-review 9 findings fixed; impeccable, ux-heuristics, refactoring-ui, accessibility-review, steve-jobs, unslop: 3 must findings fixed (button names, 24 px step targets, steps on a phone); listed in PR #10 (2026-12-07)

- [x] G14: The partner review verdict is ready, with nothing on its fix list
  EVIDENCE: round 3 verdict ready, fix list empty (2026-12-07), after rounds 1 and 2 were fixed

- [ ] G15: The pull request's CI is green, and after the merge the live address serves 3.0.0
  EVIDENCE: pending
