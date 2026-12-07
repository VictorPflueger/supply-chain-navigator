// The exhibit screen of Vici 2.0, and the rule that nothing moves on by itself:
//   idle    at every point where the page waits (step 1 run, each step after Run, the decision open, the
//           decision taken, the drafts waiting, the end) and on every step opened by a click, 30 seconds
//           without input change nothing: the step, the claim, the bar's words and buttons and the number
//           of entries stay; no countdown appears; an approval never opens step 5. The control: a page
//           that presses Run by itself after 5 s is caught. Vici's autoAdvanceProblems runs over the page
//           and every script (needs ViciDesign).
//   layout  on every step, in both decision states: the band holds the mode (SIMULATION) and the stepper;
//           the claim is one h1.vc-claim with its figure marked; two to four key figures stand top right,
//           marked data-vc-kpi; every figure.vc-exhibit has its number and source line and marks one point
//           at most (Vici's exhibitProblems), and its panels pass Vici's panelProblems; the decision bar is
//           there; the byline is the page's last element, after the bar. Vici's checks prove themselves on
//           planted pages first (needs ViciDesign).
//   icon    the page's icon is the card's icon under its 2.0 name, globe: in the band, on the boot screen
//           and in the byline's website link, and favicon.svg draws the same path as Vici's #vc-globe;
//           no 1.x icon name (globe-hex) is left anywhere in the app.
// Usage: NODE_PATH="$(npm root -g)" node tests/exhibit.mjs [idle|layout|icon] [--require-vici]
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { launchBrowser, serveStatic, offlineContext, wanted, viciDir, APP_ROOT, REQUIRE_VICI, NETWORK_NOISE, STEP_IDS } from "./lib/harness.mjs";

const results = [];
const tokens = [];
const check = (ok, what) => { results.push([!!ok, what]); return !!ok; };
const read = (rel) => readFileSync(path.join(APP_ROOT, rel), "utf8");
const dir = viciDir();
const vici = async (lib) => (dir ? import(pathToFileURL(path.join(dir, "scripts", "lib", `${lib}.mjs`)).href) : null);
const needVici = (what) => { check(!REQUIRE_VICI, `${what}: ${REQUIRE_VICI ? "no" : "(skipped) no"} ViciDesign checkout`); };
/** Every part of the app a visitor's browser loads: index.html and the modules in js/. */
const appSources = () => {
  const out = { "index.html": read("index.html") };
  for (const f of readdirSync(path.join(APP_ROOT, "js"))) if (/\.m?js$/.test(f)) out[`js/${f}`] = read(`js/${f}`);
  return out;
};
const noComments = (text, html) => (html ? text.replace(/<!--[\s\S]*?-->/g, "") : text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1"));

const server = await serveStatic();
const browser = await launchBrowser();
async function open(query = "?guide=0", { width = 1920, height = 1080 } = {}) {
  const { context } = await offlineContext(browser, { viewport: { width, height } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error" && !NETWORK_NOISE.test(m.text())) errors.push(m.text()); });
  await page.goto(server.base + query);
  await page.waitForFunction(() => document.documentElement.dataset.boot === "ready" && !document.getElementById("boot"), null, { timeout: 15000 });
  return { context, page, errors };
}
/** What a visitor sees that would change if the page moved on: the step, the claim, the bar, the entries. */
const snap = (page) => page.evaluate(() => ({
  step: document.querySelector('#steps [aria-current="step"]')?.closest("li")?.dataset.step || null,
  claim: document.getElementById("claim").textContent.replace(/\s+/g, " ").trim(),
  bar: document.getElementById("move-text").textContent.replace(/\s+/g, " ").trim(),
  buttons: [...document.querySelectorAll("#move-actions button")].map((b) => b.id).join(","),
  n: document.querySelectorAll("#agent-words > p, #story-card .draft, #story-card .option").length,
  tone: document.getElementById("move").dataset.tone,
  countdown: /\b(?:in|next in|weiter in)\s+\d+\s*(?:s|sec|seconds?|sekunden)\b|\b\d+\s*s\s*(?:left|remaining)\b/i.test(document.body.innerText)
}));
const until = async (page, pred, ms = 20000) => {
  const t0 = Date.now();
  for (;;) { const s = await snap(page); if (pred(s) || Date.now() - t0 > ms) return s; await page.waitForTimeout(150); }
};

try {
  // ---- idle -------------------------------------------------------------------------------------------------
  if (wanted("idle")) {
    const IDLE_MS = 30000;
    const ok = [];
    // Each waiting point, reached by the presenter's own presses; then all of them wait together.
    const points = [
      ["step 1 run, waiting for Run step 2", "", async (p) => { await p.keyboard.press("Escape"); await until(p, (s) => s.buttons === "run" && s.step === "spot"); }],
      ["step 2 run", "?guide=0", async (p) => { await p.keyboard.press("ArrowRight"); await until(p, (s) => s.buttons === "run"); await p.click("#run"); await until(p, (s) => s.step === "check" && s.buttons === "run"); }],
      ["the decision open", "?step=propose&guide=0", async () => {}],
      ["the decision taken", "?step=propose&guide=0", async (p) => { await p.click("#approve-rec"); await p.waitForTimeout(150); }],
      ["the drafts waiting", "?step=propose&guide=0", async (p) => { await p.click("#approve-rec"); await p.click("#run"); await until(p, (s) => s.step === "prepare" && s.buttons === "approve-all"); }],
      ["the end", "?step=propose&guide=0", async (p) => { await p.click("#approve-rec"); await p.click("#run"); await until(p, (s) => s.buttons === "approve-all"); await p.click("#approve-all"); await p.waitForTimeout(150); }],
      ...STEP_IDS.map((id) => [`${id}, opened by a click`, "?guide=0", async (p) => { await p.keyboard.press("ArrowRight"); await p.click(`#steps [data-step="${id}"] button`); await p.waitForTimeout(150); }]),
      ["control: a page that presses Run by itself after 5 s", "?guide=0", async (p) => { await p.keyboard.press("ArrowRight"); await until(p, (s) => s.buttons === "run"); await p.evaluate(() => setTimeout(() => document.getElementById("run")?.click(), 5000)); }]
    ];
    const opened = await Promise.all(points.map(async ([name, query, reach]) => {
      const t = await open(query);
      await reach(t.page);
      return { name, ...t, before: await snap(t.page) };
    }));
    await new Promise((r) => setTimeout(r, IDLE_MS));
    for (const o of opened) {
      const after = await snap(o.page);
      const changed = ["step", "claim", "bar", "buttons", "n", "tone"].filter((k) => o.before[k] !== after[k]);
      const control = o.name.startsWith("control");
      if (control) check(changed.length > 0, `${o.name} is caught (${changed.join(", ") || "nothing changed"})`);
      else {
        const good = !changed.length && !after.countdown && !o.errors.length && o.before.tone !== "working";
        ok.push(good);
        check(good, `${o.name}: 30 s without input change nothing (${o.before.step}, "${o.before.bar.slice(0, 60)}")${changed.length ? `; changed: ${changed.map((k) => `${k} ${JSON.stringify(o.before[k])} → ${JSON.stringify(after[k])}`).join("; ")}` : ""}${after.countdown ? "; a countdown shows" : ""}${o.errors.length ? `; errors: ${o.errors.join(" | ")}` : ""}`);
      }
      await o.context.close();
    }
    const taken = opened.find((o) => o.name === "the decision taken");
    check(taken && taken.before.step === "propose" && taken.before.buttons === "run", `an approval opens nothing: the page stays on ${taken?.before.step} and offers ${taken?.before.buttons}`);
    const adv = await vici("advance");
    if (!adv) needVici("idle: autoAdvanceProblems");
    else {
      const planted = adv.autoAdvanceProblems('<button type="button" class="vc-button"><span class="vc-icon vc-icon--pause" aria-hidden="true"></span>Pause</button><p class="move">Next in 10 s</p>');
      const found = Object.entries(appSources()).flatMap(([f, text]) => adv.autoAdvanceProblems(noComments(text, f.endsWith(".html"))).map((p) => `${f}: ${p}`));
      check(planted.length >= 2 && !found.length, `Vici's autoAdvanceProblems over the page and its ${Object.keys(appSources()).length - 1} scripts: ${found.length ? found.join("; ") : "nothing moves on by itself"} (it catches the planted Pause button and countdown: ${planted.length} findings)`);
    }
    if (results.every(([r]) => r)) tokens.push("IDLE OK");
  }

  // ---- layout -----------------------------------------------------------------------------------------------
  if (wanted("layout")) {
    const start = results.length;
    const ex = await vici("exhibit");
    const pn = await vici("panels");
    if (!ex || !pn) needVici("layout: exhibitProblems and panelProblems");
    else {
      const plantedEx = ex.exhibitProblems('<figure class="vc-exhibit"><figcaption>No number</figcaption><p>Body</p></figure>');
      check(plantedEx.length > 0, `control: exhibitProblems catches an exhibit without number or source (${plantedEx.length})`);
    }
    const layout = () => {
      const out = [];
      const band = document.querySelector("body > .vc-header, .vc-header");
      if (!band || !band.querySelector("#mode-text") || !/^(SIMULATION|LIVE)$/.test(band.querySelector("#mode-text").textContent.trim())) out.push("the band does not say SIMULATION or LIVE");
      if (!band?.querySelector("ol.vc-stepper #steps, ol.vc-stepper") || band.querySelectorAll(".vc-step").length !== 5) out.push("the band does not hold the five-step stepper");
      const claims = document.querySelectorAll("h1");
      const claim = document.getElementById("claim");
      if (claims.length !== 1 || !claim?.classList.contains("vc-claim") || !claim.closest(".vc-screen__head")) out.push(`${claims.length} h1, not one claim in the head`);
      if (!claim?.querySelector("mark")?.textContent.trim()) out.push("the claim marks no figure");
      const kpis = [...document.querySelectorAll("[data-vc-kpi]")];
      const head = document.querySelector(".vc-screen__head")?.getBoundingClientRect();
      if (kpis.length < 2 || kpis.length > 4) out.push(`${kpis.length} key figures`);
      for (const k of kpis) {
        const r = k.getBoundingClientRect();
        // Top right: in the head, right of the claim, the row ending at the head's right edge.
        const c = claim?.getBoundingClientRect();
        const row = k.closest(".vc-figures")?.getBoundingClientRect();
        if (!k.closest(".vc-screen__head .vc-figures") || !c || !head || !row || r.left < c.right - 1 || row.right < head.right - 64 || r.top < head.top - 1 || r.bottom > head.bottom + 1) out.push(`the key figure ${k.dataset.vcKpi} is not top right`);
      }
      const ex = [...document.querySelectorAll("figure.vc-exhibit")];
      if (ex.length < 2) out.push(`${ex.length} exhibits`);
      const nos = ex.map((f) => f.querySelector("figcaption .vc-exhibit__no")?.textContent.trim() || "");
      if (nos.some((n) => !/^Exhibit \d+\.\d+$/.test(n)) || new Set(nos).size !== nos.length) out.push(`exhibit numbers ${nos.join(", ")}`);
      const bar = document.querySelector(".vc-turn#move");
      if (!bar || !bar.closest(".vc-screen__main")) out.push("no decision bar in the main area");
      const foot = document.querySelector(".vc-screen__foot");
      const byline = document.querySelector(".vc-byline");
      const visible = [...document.body.querySelectorAll("*")].filter((e) => e instanceof HTMLElement).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest("dialog") && getComputedStyle(e).visibility !== "hidden"; });
      // Where an element shows its bottom edge: a scrolling or clipping box around it cuts it off.
      const shownBottom = (e) => {
        let b = e.getBoundingClientRect().bottom;
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowY !== "visible") b = Math.min(b, a.getBoundingClientRect().bottom);
        return b;
      };
      // Nothing outside the foot stands below it, and the byline closes the foot.
      const lastBlock = !!byline && !!foot && visible.filter((e) => !foot.contains(e) && !e.contains(foot)).every((e) => shownBottom(e) <= foot.getBoundingClientRect().top + 1);
      if (!byline || !foot || foot !== document.body.lastElementChild || foot.lastElementChild !== byline || !lastBlock) {
        const under = foot ? visible.filter((e) => !foot.contains(e) && !e.contains(foot) && shownBottom(e) > foot.getBoundingClientRect().top + 1).slice(0, 2).map((e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ""}.${String(e.className).split(" ")[0]}`) : [];
        out.push(`the byline is not the page's last element${under.length ? ` (below the foot: ${under.join(", ")})` : ""}`);
      }
      if (bar && byline && !(bar.compareDocumentPosition(byline) & Node.DOCUMENT_POSITION_FOLLOWING)) out.push("the byline stands before the bar");
      return out;
    };
    // The control: the same measure on a page whose claim lost its figure and whose byline moved up.
    {
      const t = await open("?guide=0");
      await t.page.evaluate(() => { const c = document.getElementById("claim"); c.textContent = c.textContent; document.body.prepend(document.querySelector(".vc-byline")); });
      const planted = await t.page.evaluate(layout);
      check(planted.some((p) => /marks no figure/.test(p)) && planted.some((p) => /byline/.test(p)), `control: the layout check catches a claim without its figure and a byline moved up (${planted.join("; ")})`);
      await t.context.close();
    }
    for (const [width, height] of [[1920, 1080], [1280, 720]]) {
      const t = await open("?guide=0", { width, height });
      const found = [];
      const look = async (where) => {
        for (const p of await t.page.evaluate(layout)) found.push(`${where}: ${p}`);
        if (ex && pn) {
          const html = await t.page.evaluate(() => document.documentElement.outerHTML);
          for (const p of ex.exhibitProblems(html)) found.push(`${where}: ${p}`);
          for (const p of pn.panelProblems(html)) found.push(`${where}: ${p}`);
        }
      };
      for (const id of STEP_IDS) {
        await t.page.click(`#steps [data-step="${id}"] button`);
        await t.page.waitForTimeout(120);
        await look(id);
        if (id === "propose") { await t.page.click("#approve-rec"); await t.page.waitForTimeout(120); await look("propose, approved"); }
      }
      await t.page.click("#approve-all");
      await t.page.waitForTimeout(120);
      await look("prepare, approved");
      check(!found.length && !t.errors.length, `${width} × ${height}: band, claim, key figures, numbered exhibits with sources, decision bar and byline on all ${STEP_IDS.length + 2} screens${found.length ? `; ${[...new Set(found)].slice(0, 6).join("; ")}` : ""}${t.errors.length ? `; errors: ${t.errors.join(" | ")}` : ""}`);
      await t.context.close();
    }
    if (results.slice(start).every(([r]) => r)) tokens.push("EXHIBIT OK");
  }

  // ---- icon -------------------------------------------------------------------------------------------------
  if (wanted("icon")) {
    const start = results.length;
    const sprite = read("vici/dist/vici-icons.svg");
    const globe = (sprite.match(/<symbol id="vc-globe"[^>]*>\s*<path d="([^"]+)"/) || [])[1];
    const fav = read("favicon.svg");
    check(!!globe && fav.includes(`d="${globe}"`), `favicon.svg draws Vici's #vc-globe path${globe ? "" : " (no vc-globe in the sprite)"}`);
    const html = read("index.html");
    const link = (html.match(/<link rel="icon"[^>]*>/) || [""])[0];
    check(/href="favicon\.svg"/.test(link) && /type="image\/svg\+xml"/.test(link), `the page links favicon.svg as its icon (${link})`);
    const t = await open("?guide=0");
    const icons = await t.page.evaluate(() => ({
      brand: [...document.querySelectorAll(".vc-header .brand .vc-icon, .vc-header [class*='brand'] .vc-icon")].map((e) => e.className),
      // The boot screen is gone once the page is ready; its markup is read from index.html below.
      boot: [],
      site: [...document.querySelectorAll(".vc-byline__icon .vc-icon")].map((e) => e.className),
      drawn: (() => { const e = document.querySelector(".vc-header .vc-icon--globe"); return e ? getComputedStyle(e).getPropertyValue("--_icon").trim().length > 0 || getComputedStyle(e).maskImage !== "none" || getComputedStyle(e).webkitMaskImage !== "none" : false; })()
    }));
    icons.boot = [...(html.match(/<div id="boot"[\s\S]*?<\/div>\s*<\/div>/) || [""])[0].matchAll(/class="(vc-icon [^"]*)"/g)].map((m) => m[1]);
    check(icons.brand.some((c) => /\bvc-icon--globe\b/.test(c)) && icons.boot.some((c) => /\bvc-icon--globe\b/.test(c)) && icons.site.some((c) => /\bvc-icon--globe\b/.test(c)) && icons.drawn, `the band, the boot screen and the byline show Vici's globe (${icons.brand.join(", ")})`);
    await t.context.close();
    const old = [];
    const walk = (d) => { for (const e of readdirSync(path.join(APP_ROOT, d), { withFileTypes: true })) { const rel = path.join(d, e.name); if (e.isDirectory()) { if (!["vici", "tests", "node_modules", ".git", "history"].includes(e.name)) walk(rel); } else if (/\.(html|js|mjs|css|svg|md|json)$/.test(e.name) && !/^CHANGELOG/i.test(e.name)) { const text = read(rel); if (/globe-hex|vc-icon--hex|hexagon/i.test(text)) old.push(rel); } } };
    walk(".");
    check(!old.length, `no 1.x icon name (globe-hex, hexagon) left in the app${old.length ? `; in ${old.join(", ")}` : ""}`);
    if (results.slice(start).every(([r]) => r)) tokens.push("ICON OK");
  }
} finally {
  await browser.close();
  await server.close();
}

let failed = 0;
for (const [ok, what] of results) { console.log(`${ok ? "PASS" : "FAIL"}  ${what}`); if (!ok) failed += 1; }
if (failed) { console.log(`\n${failed} of ${results.length} checks failed.`); process.exit(1); }
console.log(`\nAll ${results.length} checks passed.\n${tokens.join("\n")}`);
