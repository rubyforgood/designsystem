// Behavior checks for <rfg-stats>. Each check function runs inside the story page (page.evaluate),
// so it can only use browser APIs, and returns [{ name, ok, detail }]. See
// ../component-behavior-audit.js. Covers what axe can't see: every figure is a <dd> value with its
// <dt> label, no figure is a heading, the column count follows the figure count (README: "the
// column count maps to figure count"), and the heading/subtitle render only when set.
// The runner's viewport is 1280px wide, so the >=1024px column schedule applies.

const check = async () => {
  const el = document.querySelector("rfg-stats");
  if (!el) return [{ name: "story renders stats", ok: false, detail: "missing" }];
  await el.updateComplete;
  const root = el.shadowRoot;
  const figures = el.figures || [];
  if (figures.length === 0) return [{ name: "story has figures", ok: false, detail: "none" }];
  const out = [];
  const cells = [...root.querySelectorAll("dl > div")];
  const pairs = cells.map((c) => ({ dd: c.querySelector("dd"), dt: c.querySelector("dt") }));
  const mismatched = figures.filter((f, i) => !pairs[i] || !pairs[i].dd || !pairs[i].dt
    || pairs[i].dd.textContent.trim() !== String(f.value) || pairs[i].dt.textContent.trim() !== f.label);
  // The HTML spec's content model for a description-list group is dt first, then dd. A group written
  // dd-then-dt is invalid, and a screen reader would read the value before its label.
  const outOfOrder = cells.filter((c) => {
    const dt = c.querySelector("dt"), dd = c.querySelector("dd");
    return !dt || !dd || !(dt.compareDocumentPosition(dd) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  // CHECK dt-before-dd
  out.push({ name: "each group puts its <dt> label before its <dd> value", ok: outOfOrder.length === 0, detail: `${outOfOrder.length} group(s) out of order` });
  // CHECK dt-dd-pair
  out.push({
    name: "each figure is a <dd> value paired with its <dt> label",
    ok: cells.length === figures.length && mismatched.length === 0,
    detail: `${cells.length} cells for ${figures.length} figures; mismatched: ${mismatched.map((f) => f.label).join(", ") || "none"}`,
  });
  const headings = root.querySelectorAll("h1, h2, h3, h4, h5, h6, [role=heading]");
  // CHECK not-a-heading
  out.push({ name: "no figure or title is marked up as a heading", ok: headings.length === 0, detail: `${headings.length} headings` });

  // README/design.md column schedule at >= 1024px: 1->1, 2->2, 3->3, 4->4, 5->5, 6->3.
  const want = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 3 }[Math.min(figures.length, 6)];
  const cols = getComputedStyle(root.querySelector("dl")).gridTemplateColumns.split(" ").length;
  out.push({ name: `${figures.length} figures lay out in ${want} columns`, ok: cols === want, detail: `${cols} columns` });
  const dl = getComputedStyle(root.querySelector("dl"));
  out.push({ name: "figures are separated by 1px gaps, not boxed one by one", ok: dl.columnGap === "1px" && dl.rowGap === "1px" && getComputedStyle(cells[0]).borderTopWidth === "0px", detail: `gap ${dl.rowGap}/${dl.columnGap}` });

  const heading = root.querySelector(".heading");
  const subtitle = root.querySelector(".subtitle");
  out.push({
    name: el.heading ? "heading shows when set" : "no heading block without a heading",
    ok: el.heading ? !!heading && heading.textContent.trim() === el.heading : !heading && !root.querySelector(".titles"),
    detail: heading ? heading.textContent.trim() : "none",
  });
  out.push({
    name: el.subtitle ? "subtitle shows when set" : "no subtitle without one",
    ok: el.subtitle ? !!subtitle && subtitle.textContent.trim() === el.subtitle : !subtitle,
    detail: subtitle ? subtitle.textContent.trim() : "none",
  });
  return out;
};

// A figure never sits alone in the last row of a band: for 2 to 6 figures at each width a visitor might
// have, find the rows the cells fall on and fail if more than one row ends in a single cell.
// Every 32px from a small phone to a wide desktop, plus a pixel either side of the two breakpoints
// (640 and 1024), where a layout changes and an orphan would first appear.
const WIDTHS = [...new Set([...Array.from({ length: 51 }, (_, i) => 320 + i * 32), 639, 641, 1023, 1025])].sort((a, b) => a - b);

const runNoOrphan = async (page) => {
  const original = page.viewportSize();
  const bad = [];
  let layouts = 0;
  try {
    for (const n of [2, 3, 4, 5, 6]) {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: original.height });
        const rows = await page.evaluate(async (count) => {
          const el = document.querySelector("rfg-stats");
          el.figures = Array.from({ length: count }, (_, i) => ({ label: `Figure ${i + 1}`, value: i + 1 }));
          await el.updateComplete;
          const tops = new Map();
          for (const c of el.shadowRoot.querySelectorAll("dl > div")) {
            const t = Math.round(c.getBoundingClientRect().top);
            tops.set(t, (tops.get(t) || 0) + 1);
          }
          return [...tops.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
        }, n);
        layouts += 1;
        if (rows.length > 1 && rows[rows.length - 1] === 1 && rows.some((r) => r > 1)) bad.push(`${n} figures at ${width}px: ${rows.join("+")}`);
      }
    }
  } finally {
    await page.setViewportSize(original);
  }
  // CHECK no-orphan
  return [{ name: "no count of 2 to 6 figures leaves one alone in the last row at any width", ok: bad.length === 0 && layouts === 5 * WIDTHS.length, detail: bad.join("; ") || `${layouts} layouts checked` }];
};

module.exports = [
  { id: "components-stats--two-figures", tag: "rfg-stats", check },
  { id: "components-stats--four-figures", tag: "rfg-stats", check },
  { id: "components-stats--no-title", tag: "rfg-stats", check },
  { id: "components-stats--four-figures", tag: "rfg-stats", run: runNoOrphan },
];
