// The map: Natural Earth land and borders drawn as SVG, with only the places in the story on top:
// our two plants, and the sites and routes the agent has marked by the step on screen, each in its
// state. Drawn from data/basemap_offline.js, so it needs no tile server and looks the same offline
// and behind a proxy. The frame holds every place the story reaches, so it stays put between steps.

import { locate, legPath, routePath } from "./world.js";
import { shortName } from "./tools.js";

const NS = "http://www.w3.org/2000/svg";
const RAD = Math.PI / 180;
const STATE_WORD = { affected: "affected", at_risk: "at risk", resolved: "resolved" };
// Sizes on screen, in CSS pixels, whatever the size of the map.
const PX = { plant: 11, site: 7.5, plantText: 15, siteText: 12.5, route: 3, flow: 2, edge: 1.5, mark: 2, halo: 3.5, pad: 18 };
const CHAR = 0.56; // average glyph width of a label, in ems
const RANK = { affected: 1, at_risk: 2, resolved: 3 };

/** Mercator in degrees: x is longitude, y grows southwards. */
const project = ([lat, lon]) => [lon, -Math.log(Math.tan(Math.PI / 4 + (Math.max(-80, Math.min(80, lat)) * RAD) / 2)) / RAD];
const pathOf = (pts, close) => pts.map((p, i) => { const [x, y] = project(p); return `${i ? "L" : "M"}${x.toFixed(3)} ${y.toFixed(3)}`; }).join("") + (close ? "Z" : "");
const el = (name, attrs = {}, parent = null) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};
/** A site's mark: a square, as Vici 2.0 draws every shape, r from its centre to each side. */
const squarePoints = (cx, cy, r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `${(cx + a * r * 0.86).toFixed(3)},${(cy + b * r * 0.86).toFixed(3)}`).join(" ");

/** The places a story touches, from every map and alert event it can emit: { ids, routes }. */
export function placesOf(model, events) {
  const ids = new Set(model.world.plants.map((p) => p.id));
  const routes = new Set();
  for (const e of events) {
    for (const k of ["supplier_ids", "node_ids", "plant_ids"]) for (const id of e[k] || []) if (locate(model, id)) ids.add(id);
    for (const id of e.route_ids || []) if (model.routes.has(id)) routes.add(id);
  }
  return { ids: [...ids], routes: [...routes] };
}

export function createMap(svg, model) {
  const base = globalThis.OFFLINE_BASEMAP;
  svg.setAttribute("xmlns", NS);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  el("path", { class: "map-land", d: base.land.map((poly) => poly.map((ring) => pathOf(ring, true)).join("")).join("") }, svg);
  el("path", { class: "map-borders", d: base.borders.map((line) => pathOf(line, false)).join("") }, svg);
  const routesLayer = el("g", { class: "map-routes" }, svg);
  const sitesLayer = el("g", { class: "map-sites" }, svg);
  const nameOf = (id) => shortName(model.plants.get(id)?.short || model.suppliers.get(id)?.short || model.suppliers.get(id)?.name || model.nodes.get(id)?.name || model.alternatives.get(id)?.name || id);
  let last = null;

  /** Draws the story's places as they stand: places { ids, routes } frame it, states (id → state) mark it. */
  function draw(places, states) {
    last = [places, states];
    routesLayer.replaceChildren();
    sitesLayer.replaceChildren();
    const u = fit(places);
    // The routes the story has marked, and the supply flows of every marked supplier.
    for (const id of places.routes) {
      if (!states.get(id)) continue;
      el("path", { d: pathOf(routePath(model, id), false), class: `map-route map-route--${states.get(id)}`, "stroke-width": (PX.route * u).toFixed(4) }, routesLayer);
    }
    for (const id of places.ids) {
      if (!model.suppliers.has(id) || !states.get(id)) continue;
      for (const f of model.flowsFrom.get(id) || []) {
        if (!model.plants.has(f.to) && !states.get(f.to)) continue;
        const route = model.routes.get(f.route);
        const line = route ? route.legs.flatMap((_, i) => legPath(model, route, i, f.from, f.to)) : [locate(model, f.from), locate(model, f.to)];
        el("path", { d: pathOf(line.filter(Boolean), false), class: `map-flow map-flow--${states.get(id)}`, "stroke-width": (PX.flow * u).toFixed(4), "stroke-dasharray": `${(6 * u).toFixed(4)} ${(5 * u).toFixed(4)}` }, routesLayer);
      }
    }
    // Our plants always; any other site once the story has marked it. A state adds its mark and its word.
    const labels = [];
    for (const id of places.ids) {
      const plant = model.plants.has(id);
      if (!plant && !states.get(id)) continue;
      const ll = locate(model, id);
      if (!ll) continue;
      const [x, y] = project(ll);
      const state = states.get(id) || (plant ? "plant" : "neutral");
      const r = (plant ? PX.plant : PX.site) * u;
      const g = el("g", { class: `map-site map-site--${state}${plant ? " map-site--plant" : ""}` }, sitesLayer);
      const label = STATE_WORD[state] ? `${nameOf(id)}, ${STATE_WORD[state]}` : nameOf(id);
      el("title", {}, g).textContent = label;
      el("polygon", { points: squarePoints(x, y, r), "stroke-width": (PX.edge * u).toFixed(4) }, g);
      mark(g, state, x, y, r * 0.5, u);
      const fs = (plant ? PX.plantText : PX.siteText) * u;
      const text = el("text", { x: (x + r * 1.3).toFixed(3), y: (y + fs * 0.35).toFixed(3), "font-size": fs.toFixed(4), "stroke-width": (PX.halo * u).toFixed(4) }, g);
      text.textContent = label;
      labels.push({ text, x, y, r, fs, rank: plant ? 0 : RANK[state] ?? 4, short: nameOf(id) });
    }
    place(labels);
  }

  /**
   * Labels sit right of their mark unless that covers another mark or label; then above or below it,
   * or on the left. Plants and affected sites choose first. A label at risk or resolved that finds no
   * clear spot gives way: its mark and its tooltip stay.
   */
  function place(labels) {
    // The area the map shows, in map units: the frame and whatever the window adds around it.
    const box = svg.getBoundingClientRect();
    const inv = svg.getScreenCTM()?.inverse();
    const [a, b] = inv ? [new DOMPoint(box.left, box.top).matrixTransform(inv), new DOMPoint(box.right, box.bottom).matrixTransform(inv)] : [null, null];
    const marks = labels.map(({ x, y, r }) => [x - r * 0.86, y - r * 0.86, x + r * 0.86, y + r * 0.86]);
    const overlap = (p, q) => Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
    // Each label's candidate boxes: beside, above and below its mark first; then the same a line further
    // out, still touching the mark's row or column, so a crowded corner of the map keeps its names.
    const spotsOf = (l) => {
      const { text, x, y, r, fs } = l;
      const bb = text.getBBox();
      const [x0, y0] = [+text.getAttribute("x"), +text.getAttribute("y")];
      const w = bb.width;
      const all = [[x + r * 1.3, y + fs * 0.35], [x + r * 0.9, y - r - fs * 0.35], [x + r * 0.9, y + r + fs * 0.85], [x - r * 1.3 - w, y + fs * 0.35], [x - w / 2, y - r - fs * 0.35], [x - w / 2, y + r + fs * 0.85],
        [x + r * 1.3, y + fs * 1.2], [x + r * 1.3, y - fs * 0.5], [x - r * 1.3 - w, y + fs * 1.2], [x - r * 1.3 - w, y - fs * 0.5], [x - w + r * 0.9, y - r - fs * 0.35], [x - w + r * 0.9, y + r + fs * 0.85]]
        .map(([tx, ty]) => ({ tx, ty, bx: [bb.x + tx - x0, bb.y + ty - y0, bb.x + w + tx - x0, bb.y + bb.height + ty - y0] }));
      const inside = all.filter((sp) => !a || !(sp.bx[0] < a.x || sp.bx[1] < a.y || sp.bx[2] > b.x || sp.bx[3] > b.y));
      // Our plants always keep a name, even where the window cuts it.
      l.spots = inside.length || l.rank >= RANK.at_risk ? inside : all.slice(0, 1);
      l.at = null;
    };
    labels.forEach(spotsOf);
    // What a box would cover: every mark but its own, and every label placed so far but the ones left out.
    const cost = (bx, self, skip = null) => marks.reduce((sum, m, i) => sum + (labels[i] === self ? 0 : overlap(bx, m)), 0)
      + labels.reduce((sum, o) => sum + (o === self || o === skip || !o.at ? 0 : overlap(bx, o.at.bx)), 0);
    // Among clear spots, the one farthest from other sites' marks, so a name never reads as its neighbour's.
    const near = (bx, self) => marks.reduce((sum, m, i) => {
      if (labels[i] === self) return sum;
      const g = labels[i].r * 2.5;
      return sum + overlap(bx, [m[0] - g, m[1] - g, m[2] + g, m[3] + g]);
    }, 0);
    const best = (l, skip = null) => l.spots.map((sp) => ({ sp, c: cost(sp.bx, l, skip), n: near(sp.bx, l) }))
      .reduce((p, q) => (q.c < p.c || (q.c === p.c && q.n < p.n) ? q : p), { sp: null, c: Infinity, n: Infinity });
    const order = [...labels].sort((p, q) => p.rank - q.rank);
    for (const l of order) {
      const pick = best(l);
      if (pick.sp && (pick.c === 0 || l.rank < RANK.at_risk)) l.at = pick.sp;
    }
    // A label with no clear spot asks a neighbour it would cover to move to another clear spot; if none
    // will, it tries again with the name alone, its state still in its mark, the legend and the tooltip.
    const rescue = (l) => {
      for (const n of labels.filter((o) => o.at && l.spots.some((sp) => overlap(sp.bx, o.at.bx) > 0))) {
        const was = n.at;
        n.at = null;
        const done = [...n.spots].sort((p, q) => near(p.bx, n) - near(q.bx, n)).some((ns) => {
          if (cost(ns.bx, n) > 0) return false;
          n.at = ns;
          const mine = best(l);
          if (mine.c === 0) { l.at = mine.sp; return true; }
          n.at = null;
          return false;
        });
        if (done) return;
        n.at = was;
      }
    };
    for (const l of order.filter((x) => !x.at)) {
      const pick = best(l);
      if (pick.c === 0) { l.at = pick.sp; continue; }
      rescue(l);
      if (l.at || l.text.textContent === l.short) continue;
      l.text.textContent = l.short;
      spotsOf(l);
      const again = best(l);
      if (again.c === 0) l.at = again.sp;
      else rescue(l);
    }
    // A label at risk or resolved that still finds no clear spot gives way: its mark and its tooltip stay.
    for (const l of labels) {
      if (!l.at) { l.text.setAttribute("visibility", "hidden"); continue; }
      l.text.setAttribute("x", l.at.tx.toFixed(3));
      l.text.setAttribute("y", l.at.ty.toFixed(3));
    }
  }

  /** The state's own mark, so no state relies on colour: × affected, ! at risk, ✓ resolved, a plant's roof. */
  function mark(g, state, x, y, s, u) {
    const d = {
      affected: `M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`,
      at_risk: `M${x} ${y - s * 1.1}L${x} ${y + s * 0.3}M${x} ${y + s * 0.85}L${x} ${y + s * 0.9}`,
      resolved: `M${x - s} ${y}L${x - s * 0.25} ${y + s * 0.8}L${x + s} ${y - s * 0.75}`,
      plant: `M${x - s} ${y + s * 0.7}L${x - s} ${y - s * 0.1}L${x - s * 0.3} ${y - s * 0.55}L${x - s * 0.3} ${y - s * 0.1}L${x + s * 0.4} ${y - s * 0.55}L${x + s * 0.4} ${y + s * 0.7}Z`
    }[state];
    if (d) el("path", { d, class: "map-mark", "stroke-width": (PX.mark * u).toFixed(4) }, g);
  }

  /**
   * Frames every place of the story with room for its longest label, and returns the map units per
   * CSS pixel, so sizes on screen stay the same however large the map is drawn.
   */
  function fit(places) {
    const W = svg.clientWidth || 800, H = svg.clientHeight || 600;
    const sites = places.ids.map((id) => {
      const ll = locate(model, id);
      return ll && { xy: project(ll), plant: model.plants.has(id), chars: nameOf(id).length + 10 };
    }).filter(Boolean);
    const routePts = places.routes.flatMap((id) => routePath(model, id)).map(project);
    if (!sites.length && !routePts.length) return 0.05;
    let u = 0.05;
    let box = null;
    for (let k = 0; k < 4; k++) {
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [x, y] of routePts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      for (const s of sites) {
        const [x, y] = s.xy;
        const r = (s.plant ? PX.plant : PX.site) * u;
        const fs = (s.plant ? PX.plantText : PX.siteText) * u;
        x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r * 1.3 + s.chars * CHAR * fs);
        // Room for a label above or below the mark too, where a crowded corner sends it.
        y0 = Math.min(y0, y - r - fs); y1 = Math.max(y1, y + r + fs * 1.8);
      }
      // A story in one town still shows the country around it.
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const w = Math.max(x1 - x0, 8), h = Math.max(y1 - y0, 5);
      const pad = PX.pad * u;
      box = [cx - w / 2 - pad, cy - h / 2 - pad, w + 2 * pad, h + 2 * pad];
      u = Math.max(box[2] / W, box[3] / H);
    }
    // Where the window is wider than the frame, the spare width goes left of the westmost sites first, as
    // far as their names need, so a crowded corner can name a site on its left without drawing the map smaller.
    const spare = W * u - box[2];
    if (spare > 0) {
      const need = Math.max(0, ...sites.filter((s) => !s.plant).map((s) => box[0] - (s.xy[0] - PX.site * u * 1.3 - s.chars * CHAR * PX.siteText * u)));
      const left = Math.min(spare, need);
      box = [box[0] - left, box[1], box[2] + left, box[3]];
    }
    svg.setAttribute("viewBox", box.map((v) => v.toFixed(3)).join(" "));
    return u;
  }

  // Sizes are in screen pixels, so a new map size means drawing again.
  let queued = false;
  new ResizeObserver(() => {
    if (queued || !last) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(...last); });
  }).observe(svg);

  return { draw };
}
