# Navigator: design

One screen a presenter drives in five minutes, for partners and their customers in automotive and logistics. The test for every element: would a visitor with no supply chain knowledge and no time miss it? If not, it went.

## The screen

Navigator 3.0.0 is Vici 2.0's exhibit screen (`vc-screen`), top to bottom:

| Part | What it holds |
|---|---|
| Band (`vc-header`) | Navigator with Vici's globe icon, the icon of its card on Victor's website; SIMULATION or LIVE; the five steps Spot, Check, Calculate, Propose and Prepare; How it works; the theme |
| Head (`vc-screen__head`) | The claim (`h1.vc-claim`): one sentence on what this step shows, its figure under Vici's highlighter; one line on what the prototype is; the four key figures top right (`vc-figures`, each `data-vc-kpi`): Value at risk, First line stop in, Detection to decision, Session cost |
| Exhibits (`vc-screen__body`) | Exhibit n.1, where it happens: the map with our two plants and the sites and routes the agent has marked, each with its state. Exhibit n.2, what the agent does: the step's evidence, the one thing to look at, the agent's own words. Each has its number, its title and its source line |
| Decision bar (`vc-turn`) | Whose move it is, in words, and the one action |
| Foot (`vc-screen__foot`) | The scenario menu, Start over, Run it live with the AI notice beside it; the byline at the end |

The claim and the exhibits number with the step: at Propose they read Exhibit 4.1 and 4.2. Each step marks one point: the report (Spot), the alert and its sources (Check), the revised estimate against the first with the plant's output (Calculate), the recommended option (Propose), the drafts (Prepare). Prepare also holds the management summary and the decision log of who approved what and when. One dark button per screen, and it sits in the bar.

**Nothing moves on by itself.** Start on the guide runs step 1, the one step the page opens without a further press. Every later step runs when the presenter presses Run step n in the bar; it plays out event by event, as the agent works, and stops at its end. While it works, the bar says what it is doing and offers Show the whole step. When the page waits, the bar says so (Your move, Your decision, Your approval) and holds the one action, which draws the eye with Vici's `vc-attention`: Run step 2, Approve option B, Run step 5, Approve all. An approval stops the clock and moves the key figures; it opens nothing. Space or the right arrow shows a running step whole or runs the next; a click on a step, a number key or `?step=` shows a step at once. The guide holds a running step while it is open. `tests/exhibit.mjs idle` waits 30 seconds at eleven points and fails if anything changes.

The key figures have values before anything happens: the replay's figures, answer first, and the estimated cost of a live run, with "this replay: €0" under it. A live run starts them at "Step 3" until the engine has run. Detection to decision is measured on the page, from the report on screen (the guide closed) to the approval, and once it stops its note says so: stopped at your decision.

The map draws every site as a square, Vici 2.0's form. A label sits beside its mark; in a crowded corner it moves above, below or to the left, away from other marks, and a resolved or at-risk site may drop its state word there, which its mark (✓, !) and tooltip still carry.

Colour carries meaning, and every state has its own mark as well:

| Colour | Meaning |
|---|---|
| Merlot (Vici's accent) | You: Approve, your decision and its outcome |
| Info blue (Vici's AI colour) | The AI: the agent's words, its recommendation and the live-run notice |
| Coral, honey, sage | Affected (×), at risk (!), resolved (✓) |
| Ink | Everything else |

## The shell and the case

The shell is the presenter's frame and knows nothing about supply chains.

| Shell | Case |
|---|---|
| `js/shell.js`: steps by click, key and `?step=`, the bar that asks (`setMove`), the claim's key figures, the mode, the case menu, the live-run dialog and the decision clock | `js/story.js`: the steps, the scenarios and a scenario's run, with every figure filled in |
| `js/claude.js`: the key in memory, streaming from the Messages API, retries | `js/view.js`: the claim, how a step looks, and the key figures' values |
| `js/cost.js`: the session cost, measured or estimated | `js/map.js`, `js/agent.js`, `js/tools.js`, `js/prompt.js`, `js/erp.js`, `js/impact.js`, `js/world.js` |
| `js/format.js` | `js/main.js` wires the two |

To port it: copy the shell modules and the page's band, head, bar, live-run dialog and guide; mark your figures `data-vc-kpi`; write your own `STEPS`, each with what it will do (`next`) and what the agent is doing (`doing`), a run record with events by step, a `claim(run, step)`, a `renderStory(run, step)` and a `renderKpis(run, setKpi)`; and wire them in a `main.js` like this one. `tests/files.mjs shell` checks that the shell imports nothing of the case.

## The run record

A replay and a live run fill the same record, so every step looks the same in both:

```
{ mode, scenario, events: { spot: [], check: [], calculate: [], propose: [], prepare: [] },
  options, decision, rejected, drafts, report }
```

The scripted runs (`data/sim_runs.js`) hold words and placeholders such as `{{var}}` or `{{part.P-DSP.air}}`. `js/story.js` plays them through the same record queries and engine the live agent calls, and fills every placeholder from the results. Nothing in a script is a typed figure; `tests/figures.mjs` checks it, and checks every figure written in the page against the engine.

## The live run

Run it live, in the foot after the steps, opens Vici's live-run dialog (`vc-live`): the key, a setting (Balanced or Thorough, sent as the model's effort), a cap for the run from €0.50 to €3, the acknowledgement that the agent reads Nordwerk's fictional records and the public web only, and the estimate. Start the live run stays off until a key and the acknowledgement are there. Claude Sonnet 5.5 then runs in the browser with real web search.

- **The key.** In the page's memory only, never in browser storage, gone when the tab closes; Forget key drops it at once. It goes only to api.anthropic.com, the one host the page's content security policy allows. The field sits outside any form, with autocomplete off.
- **The conversation.** Streaming, adaptive thinking, prompt caching; every assistant turn goes back unchanged, and every tool call is answered.
- **The guardrails, in code.** An alert needs two independent sources, or it is labelled a what-if. Drafts follow an approved option only. The summary waits until every draft is decided. A run stops at 40 steps or at the cap.
- **Nothing is sent.** There is no email or booking system to send to. Approved drafts stay on the page.
- **Transparency.** The page says "You are interacting with an AI system" wherever a live run is possible, and the mode reads Live during one.

`tests/live.mjs` runs it against a stand-in for the API that checks every request, and runs Vici's storage checks over what a run leaves in the browser.

## Vici

The page follows Vici 2.0 at ViciDesign commit `bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235` on main, copied into `vici/` byte for byte (`vici/README.md`); CI checks out the same commit. Vici's `check-page.mjs` passes on `index.html`, and the suites run Vici's own `exhibitProblems`, `panelProblems`, `autoAdvanceProblems`, `recordIdProblems`, `storedKeyProblems` and shape rule on the rendered page. Navigator brought these rules back to Vici earlier: the How it works chapter explains every key figure in a row of its own, and a page that can run live says it is an AI.
