// Deal Scout — rendering, search, filters, sorting and the compare view.
// All state lives in the URL query string, so any view can be linked to and
// reloaded exactly: ?view=all|compare|method&q=&cat=&store=&min=&sort=.

import { deals, comparisons, CATEGORIES, STORES, CHECKED_DATE } from "./data.js";

const VERDICT_LABEL = {
  "new-low": "New low",
  "price-cut": "Strong price",
  "list-discount": "List discount",
};

const VERDICT_RANK = { "new-low": 0, "price-cut": 1, "list-discount": 2 };

const SORTS = [
  ["saved", "Most $ saved"],
  ["best", "Best deals"],
  ["pct", "Biggest % off"],
  ["price", "Lowest price"],
  ["recent", "Recently checked"],
];

const MIN_OPTIONS = [
  ["0", "Any discount"],
  ["20", "20%+ off"],
  ["30", "30%+ off"],
  ["40", "40%+ off"],
  ["50", "50%+ off"],
];

const $ = (sel) => document.querySelector(sel);

function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}

function pctOff(d) {
  return Math.round((100 * (d.was - d.price)) / d.was);
}

function saved(d) {
  return d.was - d.price;
}

function checkedLabel(iso) {
  const d = new Date(iso);
  return d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

function readState() {
  const p = new URLSearchParams(location.search);
  return {
    view: p.get("view") || "all",
    q: p.get("q") || "",
    cat: p.get("cat") || "",
    store: p.get("store") || "",
    min: Number(p.get("min") || 0),
    sort: p.get("sort") || "saved",
  };
}

function writeState(s) {
  const p = new URLSearchParams();
  if (s.view !== "all") p.set("view", s.view);
  if (s.q) p.set("q", s.q);
  if (s.cat) p.set("cat", s.cat);
  if (s.store) p.set("store", s.store);
  if (s.min) p.set("min", String(s.min));
  if (s.sort !== "saved") p.set("sort", s.sort);
  const qs = p.toString();
  history.replaceState(null, "", qs ? "?" + qs : location.pathname);
}

function applyFilters(list, s) {
  const q = s.q.trim().toLowerCase();
  return list.filter((d) => {
    if (q && !(d.title + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    if (s.cat && d.category !== s.cat) return false;
    if (s.store && d.store !== s.store) return false;
    if (s.min && pctOff(d) < s.min) return false;
    return true;
  });
}

function applySort(list, sort) {
  const out = [...list];
  if (sort === "pct") out.sort((a, b) => pctOff(b) - pctOff(a) || saved(b) - saved(a));
  else if (sort === "saved") out.sort((a, b) => saved(b) - saved(a) || pctOff(b) - pctOff(a));
  else if (sort === "price") out.sort((a, b) => a.price - b.price || pctOff(b) - pctOff(a));
  else if (sort === "recent") out.sort((a, b) => (a.checked < b.checked ? 1 : -1) || pctOff(b) - pctOff(a));
  else out.sort((a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || pctOff(b) - pctOff(a) || saved(b) - saved(a));
  return out;
}

function option(value, label, selected) {
  return `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`;
}

function card(d) {
  const pct = pctOff(d);
  const save = saved(d);
  return `<article class="card">
    <div class="card-top">
      <span class="store">${d.store}</span>
      <span class="cat">${d.category}</span>
    </div>
    <h3>${d.title}</h3>
    <div class="prices">
      <span class="sale">${money(d.price)}</span>
      <span class="was"><s>${money(d.was)}</s> <em>${d.wasLabel}</em></span>
    </div>
    <div class="badges">
      <span class="pct">-${pct}%</span>
      <span class="save">Save ${money(save)}</span>
      <span class="verdict v-${d.verdict}">${VERDICT_LABEL[d.verdict]}</span>
    </div>
    <p class="evidence">${d.evidence}</p>
    ${d.note ? `<p class="note">${d.note}</p>` : ""}
    <a class="buy" href="${d.url}" target="_blank" rel="noopener">View at ${d.store} &rarr;</a>
    <p class="checked">Checked <strong>${checkedLabel(d.checked)}</strong> &middot; ${d.source}</p>
  </article>`;
}

function renderAll(s) {
  const filtered = applySort(applyFilters(deals, s), s.sort);
  const total = deals.length;
  const active = [];
  if (s.q) active.push(`"${s.q}"`);
  if (s.cat) active.push(s.cat);
  if (s.store) active.push(s.store);
  if (s.min) active.push(`${s.min}%+ off`);
  const activeHtml = active.length
    ? `<div class="active">Showing <strong>${filtered.length}</strong> of <strong>${total}</strong> deals for ${active.map((a) => `<span class="chip">${a}</span>`).join(" ")} <button id="clear" type="button">Clear all</button></div>`
    : `<div class="active">Showing all <strong>${total}</strong> verified deals</div>`;

  // Default view (no filters): a structured first screen — the 3 biggest
  // savings as cards, a cross-store strip, the next biggest savings as
  // compact rows, then the rest of the deals. Filtered views keep the
  // plain grid.
  if (!active.length) {
    const top = filtered.slice(0, 3);
    const topIds = new Set(top.map((d) => d.id));
    const big = [...deals]
      .filter((d) => !topIds.has(d.id))
      .sort((a, b) => saved(b) - saved(a))
      .slice(0, 10);
    const bigIds = new Set(big.map((d) => d.id));
    const rest = filtered.filter((d) => !topIds.has(d.id) && !bigIds.has(d.id));
    $("#results").innerHTML =
      activeHtml +
      `<div class="grid">${top.map(card).join("")}</div>` +
      xstripHtml() +
      bigSavingsHtml(big) +
      `<h2 class="allhead">All deals</h2><div class="grid">${rest.map(card).join("")}</div>`;
    return;
  }

  $("#results").innerHTML =
    activeHtml +
    (filtered.length
      ? `<div class="grid">${filtered.map(card).join("")}</div>`
      : `<p class="empty">No deals match those filters. <button id="clear2" type="button">Clear all filters</button></p>`);

  const clear = $("#clear") || $("#clear2");
  if (clear) clear.addEventListener("click", () => setState({ q: "", cat: "", store: "", min: 0, sort: "saved" }));
}

// Same product at three stores, lowest price in green — from the comparisons
// data, so every price here is one of the checked deals.
function xstripHtml() {
  const byId = Object.fromEntries(deals.map((d) => [d.id, d]));
  const rows = comparisons
    .filter((c) => c.offers.length >= 3)
    .slice(0, 2)
    .map((c) => {
      const offers = c.offers.map((id) => byId[id]);
      const best = Math.min(...offers.map((o) => o.price));
      const chips = offers
        .map((o) => `<span class="xchip${o.price === best ? " lowest" : ""}">${o.store} <strong>${money(o.price)}</strong></span>`)
        .join("");
      return `<div class="xrow"><span class="xprod">${c.product}</span><span class="xchips">${chips}</span></div>`;
    })
    .join("");
  if (!rows) return "";
  return `<section class="xstrip"><h2>Same product, three stores — lowest in green</h2>${rows}</section>`;
}

// The biggest dollar savings as compact one-line rows.
function bigSavingsHtml(list) {
  const rows = list
    .map(
      (d) =>
        `<div class="mrow"><span class="mtitle">${d.title}</span><span class="mstore">${d.store}</span><span class="mprice">${money(d.price)}</span><span class="msave">Save ${money(saved(d))}</span><span class="mpct">-${pctOff(d)}%</span></div>`,
    )
    .join("");
  return `<section class="morelist"><h2>Biggest dollar savings</h2>${rows}</section>`;
}

function renderCompare() {
  const byId = Object.fromEntries(deals.map((d) => [d.id, d]));
  const blocks = comparisons.map((c) => {
    const offers = c.offers.map((id) => byId[id]);
    const best = Math.min(...offers.map((o) => o.price));
    const cells = offers
      .map(
        (o) => `<div class="cmp-cell${o.price === best ? " lowest" : ""}">
        <div class="cmp-store">${o.store}${o.price === best ? ' <span class="lowest-tag">Lowest</span>' : ""}</div>
        <div class="cmp-price">${money(o.price)}</div>
        <div class="cmp-was"><s>${money(o.was)}</s> ${o.wasLabel} &middot; -${pctOff(o)}% &middot; Save ${money(saved(o))}</div>
        <span class="verdict v-${o.verdict}">${VERDICT_LABEL[o.verdict]}</span>
        <p class="evidence">${o.evidence}</p>
        <a class="buy" href="${o.url}" target="_blank" rel="noopener">View at ${o.store} &rarr;</a>
        <p class="checked">Checked <strong>${checkedLabel(o.checked)}</strong> &middot; ${o.source}</p>
      </div>`,
      )
      .join("");
    // The row fits the number of stores: a two-store product takes two
    // columns, so no empty slot is left over.
    return `<section class="cmp-block"><h3>${c.product}</h3><div class="cmp-row" style="grid-template-columns: repeat(${offers.length}, 1fr)">${cells}</div></section>`;
  });
  $("#results").innerHTML = `<p class="cmp-intro">The same product at more than one store, each price checked on ${CHECKED_DATE}. The lowest price is marked.</p>` + blocks.join("");
}

function renderMethod() {
  $("#results").innerHTML = `<section class="method">
    <h3>How every price was checked</h3>
    <p>Each deal on this page was found and checked on ${CHECKED_DATE} (UTC) by the agent that built this site, either on the store's own product page or in a deals source that names the store and both prices. Nothing here is copied from another deal site's list, and no price is guessed.</p>
    <ul>
      <li><strong>Sale price</strong> — the price the store or source showed when it was read.</li>
      <li><strong>Usual price</strong> — the reference the card names: the list price, the store's own was-price, its regular price, or Best Buy's published comparable value.</li>
      <li><strong>Discount</strong> — computed from those two prices, rounded to the nearest whole percent.</li>
      <li><strong>Verdict</strong> — New low means the source reports the lowest price it has tracked; Strong price means below the store's prior price; List discount means below list price with no price history available.</li>
    </ul>
    <p>Prices move during Black Friday week. The store page is the final word — check it before you buy, and note any condition on the card, such as a coupon to clip or a doorbuster end time.</p>
    <h3>Sources used</h3>
    <p>CNN Underscored (Amazon and Apple Black Friday roundups, Nov 27–28; Black Friday headphone deals, Nov 28; Black Friday TV deals, Nov 28), PC Guide (Black Friday TV deals, prices checked on Amazon, Nov 28), the Best Buy product page for the Sony WH-1000XM5 (Nov 28), Best Buy's Black Friday laptop and TV sale (Nov 28), Walmart's Black Friday laptop and TV sale (Nov 28), Target's Black Friday headphones, games and vacuum sale pages (Nov 28), Popular Science (Black Friday power tool deals, Nov 27), Brickfact and Bricksvalue (LEGO Black Friday prices, Nov 27–28).</p>
  </section>`;
}

function renderControls(s) {
  $("#controls").innerHTML = `
    <div class="row">
      <label>Search <input id="q" type="search" value="${s.q.replace(/"/g, "&quot;")}" placeholder="Product or brand"></label>
      <label>Category <select id="cat">${option("", "All categories")}${CATEGORIES.map((c) => option(c, c, s.cat)).join("")}</select></label>
      <label>Store <select id="store">${option("", "All stores")}${STORES.map((t) => option(t, t, s.store)).join("")}</select></label>
      <label>Discount <select id="min">${MIN_OPTIONS.map(([v, l]) => option(v, l, String(s.min))).join("")}</select></label>
      <label>Sort <select id="sort">${SORTS.map(([v, l]) => option(v, l, s.sort)).join("")}</select></label>
    </div>`;
  // Typing in search must not rebuild the controls: rebuilding the input
  // element on every keystroke drops focus after the first character.
  // Update the query in place and re-render only the results.
  $("#q").addEventListener("input", (e) => {
    state = { ...state, q: e.target.value };
    writeState(state);
    renderAll(state);
  });
  $("#cat").addEventListener("change", (e) => setState({ cat: e.target.value }));
  $("#store").addEventListener("change", (e) => setState({ store: e.target.value }));
  $("#min").addEventListener("change", (e) => setState({ min: Number(e.target.value) }));
  $("#sort").addEventListener("change", (e) => setState({ sort: e.target.value }));
}

function renderTabs(s) {
  const tabs = [
    ["all", "All deals"],
    ["compare", "Compare"],
    ["method", "How we check"],
  ];
  $("#tabs").innerHTML = tabs
    .map(([v, l]) => `<button type="button" data-view="${v}" class="${s.view === v ? "on" : ""}">${l}</button>`)
    .join("");
  document.querySelectorAll("#tabs button").forEach((b) =>
    b.addEventListener("click", () => setState({ view: b.dataset.view })),
  );
}

let state = readState();

function setState(patch) {
  state = { ...state, ...patch };
  writeState(state);
  render();
}

function renderStats() {
  const el = document.querySelector(".stats");
  if (el)
    el.innerHTML = `<strong>${deals.length} deals</strong> &middot; <strong>${STORES.length} stores</strong> &middot; <strong>${CATEGORIES.length} categories</strong> &middot; <span class="nowrap">all prices checked <strong>Nov 28, 2026</strong></span>`;
}

// The KPI strip in the masthead: all four numbers are computed from the
// deals data, so they can never drift from the list below.
function renderKPI() {
  const el = document.querySelector("#kpi");
  if (!el) return;
  const totalSaved = deals.reduce((a, d) => a + (d.was - d.price), 0);
  const maxPct = Math.max(...deals.map((d) => pctOff(d)));
  const lows = deals.filter((d) => d.verdict === "new-low").length;
  el.innerHTML = `
    <div class="kpi-box"><span class="kpi-num">${deals.length}</span><span class="kpi-label">verified deals</span></div>
    <div class="kpi-box"><span class="kpi-num">${lows}</span><span class="kpi-label">new lowest prices</span></div>
    <div class="kpi-box"><span class="kpi-num">$${Math.round(totalSaved).toLocaleString("en-US")}</span><span class="kpi-label">total saved</span></div>
    <div class="kpi-box"><span class="kpi-num">${maxPct}%</span><span class="kpi-label">biggest cut</span></div>`;
}

function render() {
  renderStats();
  renderKPI();
  renderTabs(state);
  if (state.view === "compare") {
    $("#controls").innerHTML = "";
    renderCompare();
  } else if (state.view === "method") {
    $("#controls").innerHTML = "";
    renderMethod();
  } else {
    renderControls(state);
    renderAll(state);
  }
}

render();
