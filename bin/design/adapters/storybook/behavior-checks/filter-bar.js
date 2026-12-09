// Behavior checks for <rfg-filter-bar>. Each check function runs inside the story page (page.evaluate),
// so it can only use browser APIs, and returns [{ name, ok, detail }]. See ../component-behavior-audit.js.
// v0.1.0 shipped with no control belonging to the bar's form, so it submitted nothing.

const check = async () => {
  const bar = document.querySelector("rfg-filter-bar");
  if (!bar) return [{ name: "story renders a filter bar", ok: false, detail: "missing" }];
  await bar.updateComplete;
  const controls = [...bar.querySelectorAll("input, select, textarea")];
  const named = controls.filter((c) => c.name);
  if (named.length === 0) return [{ name: "story has named controls to submit", ok: false, detail: "none" }];
  const form = bar.form;
  const out = [];
  // CHECK filter-form-owned
  out.push({ name: "bar exposes its form", ok: form instanceof HTMLFormElement, detail: String(form) });
  const orphans = controls.filter((c) => !c.form || c.form !== form).map((c) => c.name || c.id || c.tagName);
  // CHECK filter-form-owned
  out.push({ name: "every control belongs to the bar's form", ok: !!form && orphans.length === 0, detail: orphans.join(", ") || "all" });
  let submitted = null;
  if (form) {
    form.addEventListener("submit", (e) => { e.preventDefault(); submitted = [...new FormData(form).keys()]; }, { once: true });
    form.requestSubmit();
  }
  const missing = named.map((c) => c.name).filter((n) => !(submitted || []).includes(n));
  // CHECK filter-form-owned
  out.push({ name: "submitting sends every named control", ok: submitted !== null && missing.length === 0, detail: submitted === null ? "no submit" : `missing: ${missing.join(", ") || "none"}` });
  // CHECK filter-get
  out.push({ name: "form submits with GET", ok: !!form && form.method === "get", detail: form ? form.method : "no form" });
  return out;
};

// The folded bar's layout and starting state (fixed in v0.1.5). Measured on a 1280px page: the
// "Filters" trigger's vertical center against the search field's, and the folded fields' positions
// once open. Before the fix the trigger sat 10px low and the six fields stacked in one 160px column.
// Helpers are defined inside each check: checks are serialized into the page, so no closures.

const layout = async () => {
  const open = (bar) => bar.shadowRoot.querySelector("rfg-disclosure");
  const trigger = (bar) => open(bar)?.shadowRoot.querySelector(".trigger");
  const bar = document.querySelector("rfg-filter-bar");
  await bar.updateComplete;
  const d = open(bar);
  const out = [];
  // CHECK filter-fold
  out.push({ name: "more than two filters fold behind a disclosure", ok: !!d, detail: d ? "disclosure" : "no disclosure" });
  if (!d) return out;
  await d.updateComplete;
  out.push({ name: "folded filters start closed when none is set", ok: d.open === false, detail: `open=${d.open}` });
  const search = bar.querySelector('[slot="search"] input').getBoundingClientRect();
  const t = trigger(bar).getBoundingClientRect();
  const gap = Math.abs((search.top + search.height / 2) - (t.top + t.height / 2));
  out.push({ name: "the Filters trigger lines up with the search field", ok: gap <= 1, detail: `${gap.toFixed(1)}px apart` });
  trigger(bar).click();
  await d.updateComplete;
  const boxes = [...bar.querySelectorAll('[slot="fields"]')].map((f) => f.getBoundingClientRect());
  const columns = new Set(boxes.map((b) => Math.round(b.left))).size;
  out.push({ name: "open filters lay out in columns, not one stack", ok: columns >= 3, detail: `${columns} column(s) across ${boxes.length} fields` });
  const below = boxes.every((b) => b.top > search.bottom);
  out.push({ name: "open filters sit on their own line below the row", ok: below, detail: below ? "below" : "overlapping the row" });
  return out;
};

const startsOpen = async () => {
  const open = (bar) => bar.shadowRoot.querySelector("rfg-disclosure");
  const trigger = (bar) => open(bar)?.shadowRoot.querySelector(".trigger");
  const bar = document.querySelector("rfg-filter-bar");
  await bar.updateComplete;
  const d = open(bar);
  if (!d) return [{ name: "four filters fold behind a disclosure", ok: false, detail: "no disclosure" }];
  await d.updateComplete;
  const panel = d.shadowRoot.querySelector(".panel");
  return [
    // CHECK filter-open-when-set
    { name: "folded filters start open when one is set", ok: d.open === true && !panel.hidden, detail: `open=${d.open}` },
    { name: "the trigger says it's expanded", ok: trigger(bar).getAttribute("aria-expanded") === "true", detail: trigger(bar).getAttribute("aria-expanded") },
  ];
};

// Several always-visible fields and an end slot (v0.1.7). Before, the search slot held one field, so
// SkillRx put Provider outside the bar: opening "Filters" pushed it down a line and the panel started
// under the search box. Measured: the row doesn't move when the panel opens, the panel starts at the
// bar's left edge, and Sort sits at the far right of the row, outside the panel.
const leadAndEnd = async () => {
  const bar = document.querySelector("rfg-filter-bar");
  await bar.updateComplete;
  const d = bar.shadowRoot.querySelector("rfg-disclosure");
  if (!d) return [{ name: "filters fold behind a disclosure", ok: false, detail: "no disclosure" }];
  await d.updateComplete;
  const box = (el) => el.getBoundingClientRect();
  const leads = [...bar.querySelectorAll('[slot="search"]')];
  const sort = bar.querySelector('[slot="end"]');
  const barBox = box(bar);
  const before = leads.map((l) => Math.round(box(l).top));
  const out = [];
  out.push({ name: "the always-visible fields share one row", ok: new Set(before).size === 1, detail: `tops ${before.join(", ")}` });
  const gapAcross = box(leads[1]).left - box(leads[0]).right;
  const sortBox = box(sort.querySelector("select"));
  const searchBox = box(bar.querySelector('[slot="search"] input'));
  const mid = (b) => b.top + b.height / 2;
  out.push({ name: "Sort is on the same row", ok: Math.abs(mid(sortBox) - mid(searchBox)) <= 1, detail: `${(mid(sortBox) - mid(searchBox)).toFixed(1)}px` });
  out.push({ name: "Sort sits at the row's far end", ok: Math.abs(box(sort).right - barBox.right) <= 1, detail: `${(barBox.right - box(sort).right).toFixed(1)}px from the end` });
  d.shadowRoot.querySelector(".trigger").click();
  await d.updateComplete;
  const after = leads.map((l) => Math.round(box(l).top));
  // CHECK filter-no-shift
  out.push({ name: "opening Filters doesn't move the always-visible fields", ok: after.join() === before.join(), detail: `${before.join(", ")} → ${after.join(", ")}` });
  const first = box(bar.querySelector('[slot="fields"]'));
  const second = box(bar.querySelectorAll('[slot="fields"]')[1]);
  const panelGap = second.left - first.right;
  out.push({ name: "always-visible fields are as far apart as the panel's columns", ok: Math.abs(gapAcross - panelGap) <= 1, detail: `${gapAcross}px vs ${panelGap}px` });
  out.push({ name: "the open panel starts at the bar's left edge", ok: Math.abs(first.left - barBox.left) <= 1, detail: `${(first.left - barBox.left).toFixed(1)}px in` });
  const inPanel = !!sort.closest('[slot="fields"]') || box(sort).top > searchBox.bottom;
  out.push({ name: "Sort stays out of the panel", ok: !inPanel, detail: inPanel ? "in the panel" : "in the row" });
  return out;
};

// Changing a filter does not submit the form by itself (WCAG 3.2.2): only the submit button, or Enter,
// does. Real input events are dispatched; any submit that follows is counted and blocked.
const noAutoSubmit = async () => {
  const bar = document.querySelector("rfg-filter-bar");
  await bar.updateComplete;
  let submits = 0;
  bar.form.addEventListener("submit", (e) => { e.preventDefault(); submits++; });
  for (const c of bar.querySelectorAll("input, select")) {
    if (c.tagName === "SELECT") c.selectedIndex = c.options.length - 1;
    else c.value = "x";
    c.dispatchEvent(new Event("input", { bubbles: true }));
    c.dispatchEvent(new Event("change", { bubbles: true }));
  }
  await new Promise((r) => setTimeout(r, 300));
  // CHECK filter-no-autosubmit
  return [{ name: "changing a filter does not submit the form", ok: submits === 0, detail: `${submits} submit(s)` }];
};

// Two controls fit on a line, so they are shown: no disclosure stands in front of them.
const twoInline = async () => {
  const bar = document.querySelector("rfg-filter-bar");
  await bar.updateComplete;
  await new Promise((r) => setTimeout(r, 100));
  const d = bar.shadowRoot.querySelector("rfg-disclosure");
  const fields = [...bar.querySelectorAll('[slot="fields"]')];
  const shown = fields.length > 0 && fields.every((f) => f.checkVisibility() && f.getBoundingClientRect().height > 0);
  // CHECK filter-fold
  return [{ name: "two controls are shown in the row, with no disclosure", ok: !d && shown, detail: `disclosure=${!!d} fields shown=${shown} (${fields.length})` }];
};

module.exports = [
  { id: "components-filter-bar--lead-filter-and-sort", tag: "rfg-filter-bar", check: leadAndEnd },
  { id: "components-filter-bar--lead-filter-and-sort", tag: "rfg-filter-bar", check },
  { id: "components-filter-bar--search-with-folded-filters", tag: "rfg-filter-bar", check: layout },
  { id: "components-filter-bar--a-filter-is-set", tag: "rfg-filter-bar", check: startsOpen },
  { id: "components-filter-bar--two-controls-shown-inline", tag: "rfg-filter-bar", check },
  { id: "components-filter-bar--two-controls-shown-inline", tag: "rfg-filter-bar", check: twoInline },
  { id: "components-filter-bar--four-controls-fold", tag: "rfg-filter-bar", check: noAutoSubmit },
  { id: "components-filter-bar--four-controls-fold", tag: "rfg-filter-bar", check },
];
