// AUDIT-READS: RENDER
// Reads each table that pins a column (a cell with `position: sticky` and a `left` or `right`), and checks two things.
//
//   pinned for nothing   the table fits at every width tried, so the frozen column never has anything to stay in view
//                        of; on a narrow screen it only takes room (a frozen Name column held more than half of a phone
//                        in landscape in the app this rule came from)
//   crowds the table  the frozen column takes more than half of the scrolling area, so what scrolls has little room
//   hides its own focus  the table scrolls, and moving focus to a control in it leaves the control wholly under the
//                        pinned column. WCAG 2.4.11 (Focus Not Obscured): "the component is not entirely hidden due to
//                        author-created content". It happens when a keyboard user moves backward along a row and the
//                        browser scrolls the control only as far as the container's edge, which is under the frozen
//                        column. `scroll-padding` on the scroll container is the fix.
//
//
// A column is found two ways: a cell that computes to `position: sticky` with a `left` or `right`, and, where the table
// scrolls, a cell of the first body row that holds still while the container is scrolled to its far end. The second
// finds a column held by script (a transform that follows the scroll) or by anything else CSS does not show.
//
// Reads from an adapter, all optional:
//   TABLES        selector for the tables          default "table.data-table"
//   PINNED_PAGES  () => paths to read               default: TABLE_PAGES, then every target
// A table with no pinned cell is counted and not read, so a run that found nothing pinned reads as looked-at-nothing.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const TABLES = adapter.TABLES || "table.data-table";
const PAGES = (adapter.PINNED_PAGES || adapter.TABLE_PAGES) ? (adapter.PINNED_PAGES || adapter.TABLE_PAGES)() : targets().map((t) => t.path);
const WIDTHS = [[1440, 900], [1024, 768], [390, 844]];
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';

// For table n: its pinned cells and whether its scroll container overflows at this width.
const READ = async ({ tables, n }) => {
  const table = document.querySelectorAll(tables)[n];
  const sticky = [...table.querySelectorAll("th, td")].filter((c) => {
    const s = getComputedStyle(c);
    return s.position === "sticky" && (s.left !== "auto" || s.right !== "auto");
  });
  let box = table.parentElement;
  while (box && box !== document.body && !/(auto|scroll)/.test(getComputedStyle(box).overflowX)) box = box.parentElement;
  const contained = !!(box && box !== document.body);
  const scroller = contained ? box : document.scrollingElement;
  const scrolls = contained ? box.scrollWidth > box.clientWidth + 1 : document.documentElement.scrollWidth > window.innerWidth + 1;
  // A column can also be held by script (a transform that follows the scroll, say), which CSS cannot show. So, where the
  // table scrolls, scroll it to its far end and see which cells of the first body row did not move with it.
  let held = [];
  if (scrolls) {
    const cells = [...((table.querySelector("tbody tr") || { children: [] }).children)];
    const before = cells.map((c) => c.getBoundingClientRect().left);
    const start = scroller.scrollLeft;
    scroller.scrollLeft = scroller.scrollWidth;
    await new Promise((r) => setTimeout(r, 80));
    const moved = scroller.scrollLeft - start;
    if (moved > 20) held = cells.filter((c, i) => Math.abs(c.getBoundingClientRect().left - before[i]) < moved * 0.1);
    scroller.scrollLeft = start;
  }
  const pinned = [...new Set([...sticky, ...held])];
  // How much of the scrolling area the frozen cells of one row take.
  const row = pinned.length ? pinned[0].closest("tr") : null;
  const frozen = row ? pinned.filter((c) => c.closest("tr") === row).reduce((sum, c) => sum + c.offsetWidth, 0) : 0;
  const room = contained ? box.clientWidth : window.innerWidth;
  return { pinned: pinned.length, byScript: held.filter((c) => !sticky.includes(c)).length, scrolls, contained, frozen, room };
};

// Focus each control after scrolling the container to one end, then report the ones left wholly covered.
const FOCUS = async ({ tables, n, focusable, limit }) => {
  // WebKit scrolls a focused control into view on the next rendering update and not during focus(), so geometry read straight after
  // focus() is where the control was before it scrolled. Two frames is enough; Chromium has already scrolled by then too.
  const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const table = document.querySelectorAll(tables)[n];
  let box = table.parentElement;
  while (box && box !== document.body && !/(auto|scroll)/.test(getComputedStyle(box).overflowX)) box = box.parentElement;
  const scroller = box && box !== document.body ? box : document.scrollingElement;
  const port = box && box !== document.body ? box.getBoundingClientRect() : { left: 0, right: innerWidth, top: 0, bottom: innerHeight };
  const els = [...table.querySelectorAll(focusable)].filter((e) => e.getClientRects().length).slice(0, limit);
  const hidden = [];
  const name = (e) => (e.getAttribute("aria-label") || e.innerText || e.value || e.tagName).replace(/\s+/g, " ").trim().slice(0, 30);
  for (const e of els) {
    for (const from of ["start", "end"]) {
      scroller.scrollLeft = from === "start" ? 0 : scroller.scrollWidth;
      if (document.activeElement) document.activeElement.blur(); // focusing what already has focus scrolls nothing
      e.focus();
      await settle();
      const r = e.getBoundingClientRect();
      const l = Math.max(r.left, port.left), rt = Math.min(r.right, port.right), t = Math.max(r.top, port.top), b = Math.min(r.bottom, port.bottom);
      let seen = 0, tried = 0;
      if (rt > l && b > t) {
        for (const fx of [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95]) for (const fy of [0.2, 0.5, 0.8]) {
          tried++;
          const top = document.elementFromPoint(l + (rt - l) * fx, t + (b - t) * fy);
          if (top && (top === e || e.contains(top))) seen++;
        }
      }
      const side = from === "start" ? "left" : "right";
      if (!seen) { hidden.push(`${name(e)} (coming from the ${side})`); break; }
    }
  }
  return { checked: els.length, hidden };
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const findings = [];
  let pages = 0, tables = 0, pinnedTables = 0, focused = 0, scripted = 0;
  const [email] = RUNS[0];
  await signIn(page, email);

  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(120);
    const count = await page.locator(TABLES).count();
    if (!count) continue;
    pages++;
    for (let n = 0; n < count; n++) {
      tables++;
      const where = `${path}  table ${n + 1}`;
      const reads = [];
      for (const [w, h] of WIDTHS) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(150);
        reads.push({ w, h, ...(await page.evaluate(READ, { tables: TABLES, n })) });
      }
      if (!reads.some((r) => r.pinned)) continue;
      pinnedTables++;
      if (reads.some((r) => r.byScript)) scripted++;
      // CHECK pin-only-when-scrolls
      if (!reads.some((r) => r.scrolls)) findings.push({ where, why: `a column is pinned and the table fits at every width tried (${WIDTHS.map((x) => x[0]).join(", ")}px): there is nothing for it to stay in view of` });

      // CHECK pin-leaves-room
      const crowded = reads.find((r) => r.scrolls && r.frozen > r.room / 2);
      if (crowded) findings.push({ where, why: `at ${crowded.w}px the pinned column is ${crowded.frozen}px of a ${crowded.room}px scrolling area, more than half, so little else is left to scroll` });

      // Focus, at each width where the table scrolls and the pinned column leaves room.
      for (const r of reads.filter((x) => x.scrolls && x.frozen <= x.room / 2)) {
        await page.setViewportSize({ width: r.w, height: r.h });
        await page.waitForTimeout(150);
        const f = await page.evaluate(FOCUS, { tables: TABLES, n, focusable: FOCUSABLE, limit: 30 });
        focused += f.checked;
        // CHECK pin-does-not-hide-focus
        if (f.hidden.length) { findings.push({ where, why: `at ${r.w}px, focus on ${f.hidden[0]} leaves it wholly under the pinned column${f.hidden.length > 1 ? ` (and ${f.hidden.length - 1} more)` : ""}` }); break; }
      }
      await page.setViewportSize({ width: 1440, height: 900 });
    }
  }
  await browser.close();

  console.log(`\n${tables} table(s) on ${pages} page(s), ${pinnedTables} with a pinned column (${scripted} held by script), ${focused} control(s) focused`);
  console.log(`\n-- pinned columns that do harm (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.where}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every pinned column earns its place and leaves focus visible");
  process.exitCode = findings.length ? 1 : 0;
})();
