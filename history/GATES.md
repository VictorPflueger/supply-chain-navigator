# Gates: Navigator 3.0.0 on Vici 2.0

OWNS: index.html, favicon.svg, css/**, js/**, data/**, tests/**, vici/**, history/**, .github/**, README.md, DESIGN.md, DEMO_SCRIPT.md, DATA_SOURCES.md

Scope: Navigator rebuilt as a Vici 2.0 exhibit on ViciDesign bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235, with its case, figures, live run and tests intact, nothing moving on by itself, and the docs raised to 3.0.0. Run from the repository root with ViciDesign at that commit in ../ViciDesign and Playwright on NODE_PATH.

- [ ] G1: vici/ holds dist/ and assets/ of the pinned commit byte for byte, and vici/README.md names that commit
  CHECK: node tests/files.mjs vici --require-vici
  EXPECT: VICI PINNED bc5a0e6
  EVIDENCE: pending

- [ ] G2: Vici's check-page.mjs passes index.html: no 1.x name, guide, byline, writing, AI notice, exhibits, counts, short forms, panels, nothing moves on by itself, storage, security policy
  CHECK: node ../ViciDesign/integrations/claude/skills/vici/scripts/check-page.mjs index.html
  EXPECT: PAGE OK
  EVIDENCE: pending

- [ ] G3: Vici's guide browser test passes against the page over http, and every chapter fits 1280 × 720 and 1366 × 768
  CHECK: node tests/guide.mjs --require-vici
  EXPECT: /GUIDE BEHAVIOUR OK[\s\S]*GUIDE OK/
  EVIDENCE: pending

- [ ] G4: No auto-advance: each of the five steps, opened and left 30 s without input, keeps its step, its claim and the bar's words, shows no countdown, and approving an option does not open Prepare by itself
  CHECK: node tests/exhibit.mjs idle
  EXPECT: IDLE OK
  EVIDENCE: pending

- [ ] G5: The screen is an exhibit at 1280 × 720 on every step: the band with SIMULATION and the stepper marking the current step, an h1 claim with its figure in a mark, two to four key figures beside it, numbered exhibits with a source line, the decision bar with one primary action, the byline in the screen's foot, and every option with Do nothing above the bar at the decision
  CHECK: node tests/exhibit.mjs layout
  EXPECT: EXHIBIT OK
  EVIDENCE: pending

- [ ] G6: The page icon is globe, Vici 2.0's name for the card's globe-hex, in the favicon, the band and the loading screen, and no globe-hex is left
  CHECK: node tests/exhibit.mjs icon
  EXPECT: ICON OK
  EVIDENCE: pending

- [ ] G7: The case is unchanged: every figure on the page, in the guide and in the docs equals the engine's, for all six scenarios
  CHECK: node tests/figures.mjs
  EXPECT: /FIGURES OK[\s\S]*DOCS MATCH/
  EVIDENCE: pending

- [ ] G8: Navigator's whole test suite, brought to Vici 2.0, passes with no suite skipped
  CHECK: node tests/run-all.mjs --require-vici
  EXPECT: ALL SUITES PASSED
  EVIDENCE: pending

- [ ] G9: The live run still works against a stand-in API, the key stays in page memory only, and a full run leaves only Vici's allowed keys in the browser (storedKeyProblems empty)
  CHECK: node tests/live.mjs
  EXPECT: /LIVE OK[\s\S]*STORAGE OK/
  EVIDENCE: pending

- [ ] G10: No test was skipped or deleted to get green: every suite of 2.1.1 is still in the runner
  CHECK: node tests/files.mjs suites
  EXPECT: SUITES KEPT
  EVIDENCE: pending

- [ ] G11: README, DESIGN.md and DEMO_SCRIPT.md describe the page as it now is, at version 3.0.0, and name no 1.x part
  CHECK: node tests/files.mjs docs
  EXPECT: DOCS 3.0.0 OK
  EVIDENCE: pending

- [ ] G12: Screenshots at 1920 × 1080, 1280 × 720 and 375 px, light and dark, are on the pull request
  EVIDENCE: pending

- [ ] G13: The review skills of the project instructions ran and their findings are fixed: impeccable audit and critique, unslop, accessibility review against WCAG 2.2 AA, ux-heuristics, refactoring-ui, steve-jobs-design-review, verification-before-completion, code-review
  EVIDENCE: pending

- [ ] G14: The partner review verdict is ready, with nothing on its fix list
  EVIDENCE: pending

- [ ] G15: The pull request's CI is green, and after the merge the live address serves 3.0.0
  EVIDENCE: pending
