# Navigator

A five-minute prototype of agentic AI in an automotive supply chain. A report of a fire at a supplier reaches the agent of Nordwerk Automotive, a fictional maker of electric cars. The agent checks the report against a second source, lets an engine calculate what it costs, proposes three costed responses and drafts the emails for the one you approve. In the demo, the fire in Tangier puts €19.1M at risk and Leipzig stops in 9 days; option B costs €984k and leaves €1.9M at risk.

**Live:** https://victorpflueger.github.io/supply-chain-navigator/

A static page on GitHub Pages: no backend, no build step. The simulation connects nowhere.

## The four figures

Top right, beside the claim. The guide's chapter *How it works* explains each.

| Figure | What it measures | In the demo |
|---|---|---|
| Value at risk | What stopped lines cost over 30 days if nothing is done, then what is left once you approve an option | €19.1M, €1.9M after option B |
| First line stop in | Days until a plant can no longer build at full rate | 9 days, Leipzig |
| Detection to decision | Time from the report on screen to your approval, measured on the page | about 4 minutes on the talk track |
| Session cost | Model fees of a live run: estimated before one, measured during it; the replay costs nothing | ≈ €0.20 |

## The screen

One exhibit screen, as Vici 2.0 lays it out: the band with the mode and the five steps; a claim with its figure marked and the key figures beside it; two numbered exhibits, the map and what the agent does; the decision bar with the one action; the byline at the end.

## The talk track

The page opens with Vici's guide, *How the prototype works*, once per browser tab. Its last chapter is the talk track: five steps of a minute each. Nothing moves on by itself. Start on the guide runs step 1; every later step runs when you press its button in the bar, plays out as the agent works and stops at its end.

| Step | What the room sees | What you say |
|---|---|---|
| Spot | Press **Start**: the report, not yet confirmed, and the four figures | "€19.1M at risk, and Leipzig stops in 9 days unless we act." |
| Check | **Run step 2**: three sources, then the alert | "One report is not enough: the agent finds a second source." |
| Calculate | **Run step 3**: the first estimate against the one after the check, and Leipzig's output falling to zero | "An engine, not the AI, prices five weeks at €19.1M, not €935k." |
| Propose | **Run step 4**: three costed options next to doing nothing. **Approve option B**; the clock stops | "€984k cuts the risk to €1.9M; a person decides in about 4 minutes." |
| Prepare | **Run step 5**: four emails and one booking. **Approve all** | "Four emails and one booking wait for approval. Live, this costs about €0.20." |

`DEMO_SCRIPT.md` has the timings, the checks before the call and the questions you will get.

**Moving through it.** Space or the right arrow shows a running step whole, or runs the next. A click on a step, or 1 to 5, shows it at once; Home goes back to Spot.

**Links.** The address holds the step and the scenario: `?step=propose`, `?scenario=rhine&step=calculate`. Add `&guide=0` to keep the guide closed, or open `?guide=present` to start at the talk track.

**Other scenarios.** The scenario menu holds five more; every figure follows the scenario.

## Run it live

The simulation is the default: a scripted replay, free, with no key, offline. **Run it live** runs the same five steps on Claude Sonnet 5.5 with real web search, on your own Anthropic API key, after you choose a setting and a cap and see the estimate. The key stays in the page's memory only and goes only to api.anthropic.com. The page says "You are interacting with an AI system" wherever a live run is possible, as the EU AI Act asks. The agent waits for your approval of an option and of every draft; drafts stay on the page, and nothing is sent. Session cost then shows the fees as the API reports them.

## What is real

| | |
|---|---|
| Fictional | Nordwerk Automotive, its 57 suppliers, their volumes, prices, stock and orders |
| Real | The places and transport routes; the precedent: a wire-harness shortage stopped a carmaker's Leipzig plant in March 2022 |
| Computed | Every euro and day, by a deterministic engine from Nordwerk's data |
| Scripted | In the simulation, the agent's words and web sources, marked as representative |

`DATA_SOURCES.md` lists every source and assumption.

## How it works

```
index.html        the page: band, claim, key figures, the two exhibits, the bar, live-run dialog, guide
js/main.js        runs a step when you press for it and says in the bar what to do; follows a live run
js/shell.js       the presenter's shell: steps, keys, links, the bar, key figures, the live-run dialog, the clock
js/claude.js      the browser's client for Claude: the key in memory, streaming, retries
js/cost.js        session cost: measured from the API's usage, or estimated from a replay
js/format.js      euros, days, dates, minutes
js/story.js       the five steps, the six scenarios, a scenario's run with every figure filled in
js/view.js        draws a step: the claim, evidence, the agent's words, options, drafts, key figures
js/map.js         the map, drawn from Natural Earth, with the places the agent marks
js/agent.js       the live agent: the conversation with Claude and its guardrails
js/tools.js       the agent's tools: Nordwerk's records, the engine, the screen
js/erp.js         the records the tools query
js/impact.js      the deterministic impact engine
js/world.js       Nordwerk's world as a model the engine and the map read
js/prompt.js      the live agent's instructions
data/             the synthetic world, the six scenarios, their scripts, the map
```

The shell (shell.js, claude.js, cost.js, format.js) knows nothing about supply chains. `DESIGN.md` explains how another prototype takes it. The look is Vici 2.0, Victor's design system, copied into `vici/` unchanged (`vici/README.md`).

## Run it

Browsers don't run the page's modules from a file. Serve the folder instead:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. On Windows: `py -m http.server 8000`.

## Tests

```
NODE_PATH="$(npm root -g)" node tests/run-all.mjs
```

Ten suites; GitHub Actions runs them on every push. `tests/README.md` has the setup; `history/GATES.md` lists what had to hold before 3.0.0 shipped.

## Versions

3.0.0 (7 December 2026): Vici 2.0 at its release commit; the exhibit screen; nothing moves on by itself; a live-run dialog with a setting and a cap, the key in memory only. 2.1.1 (23 November 2026): Run it live after the steps. 2.0.0 turned the lab into a one-screen showcase; release 1.2.0, the lab, is in the git history at `61f1483`.

## Author

Built by Victor Pflüger · [LinkedIn](https://www.linkedin.com/in/victorpflueger) · [Website](https://victorpflueger.github.io/VIP/index.html)
