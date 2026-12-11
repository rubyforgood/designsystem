// AUDIT-READS: RENDER
// Reads each table's sort controls and presses each sortable column, to see whether the table says what it is sorted by
// and whether the rows are in that order. The first column is pressed twice, to see the order reverse.
//
// What is wrong when it fails, and who sees it: a column that sorts but is not a control cannot be reached or
// operated without a pointer; a table that is sorted by a column but does not say so leaves a screen-reader user
// with a reordered list and no way to know the order; two columns that both claim to be the sort order cannot
// both be right; a header that says "ascending" over rows that are not ascending is wrong in a way no one can see
// from the markup.
//
// Reads from an adapter, all optional (the defaults are a plain table whose sortable headers hold links or
// buttons):
//   TABLES         selector for the tables to read         default "table.data-table"
//   TABLE_PAGES    () => paths to read                      default: every target
//   SORT_CONTROLS  selector for the controls that sort      default 'th a[href*="sort"], th a[href*="order"], th button[data-sort], th[aria-sort] a, th[aria-sort] button'
// A page whose tables have no sort control is counted but not pressed, so a run that pressed nothing reads as
// looked-at-nothing and not as a pass.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const TABLES = adapter.TABLES || "table.data-table";
const CONTROLS = adapter.SORT_CONTROLS || 'th a[href*="sort"], th a[href*="order"], th button[data-sort], th[aria-sort] a, th[aria-sort] button';
const PAGES = adapter.TABLE_PAGES ? adapter.TABLE_PAGES() : targets().map((t) => t.path);

// For table n: every column header's index, its aria-sort, its text, and which headers hold a sort control.
const READ = ({ tables, controls }) => {
  const SORTED = ["ascending", "descending"];
  return [...document.querySelectorAll(tables)].map((table, n) => {
    const heads = [...table.querySelectorAll("th, [role=columnheader]")].filter((h) => h.closest("table") === table && h.closest("thead, tr"));
    const sortable = new Set([...table.querySelectorAll(controls)].map((c) => heads.indexOf(c.closest("th, [role=columnheader]"))).filter((i) => i >= 0));
    return {
      n,
      sorted: heads.map((h, i) => [i, h.getAttribute("aria-sort")]).filter(([, v]) => SORTED.includes(v)).map(([i, v]) => ({ i, v, text: heads[i].innerText.replace(/\s+/g, " ").trim() })),
      misplaced: [...table.querySelectorAll("[aria-sort]")].filter((e) => !e.matches("th, [role=columnheader], [role=rowheader]")).map((e) => e.tagName.toLowerCase()),
      sortable: [...sortable],
      cells: Object.fromEntries([...sortable].map((i) => [i, [...heads[i].parentElement.children].indexOf(heads[i])])),
      texts: heads.map((h) => h.innerText.replace(/\s+/g, " ").trim()),
      names: [...table.querySelectorAll(controls)].map((c) => ((c.getAttribute("aria-label") || c.innerText || c.getAttribute("title") || "").replace(/\s+/g, " ").trim()))
    };
  });
};

// The text of one column's cells, row by row, in the order the page shows them.
const VALUES = ({ tables, n, cell }) => {
  const table = document.querySelectorAll(tables)[n];
  return [...table.querySelectorAll("tbody tr")].filter((r) => r.closest("table") === table && r.getClientRects().length)
    .map((r) => ((r.children[cell] && r.children[cell].innerText) || "").replace(/\s+/g, " ").trim());
};

// Are these values in the order the header claims? A column is read as numbers, as dates or as text, whichever all of
// its values fit, so "$300" comes before "$1,200" and "Feb 10" before "Mar 3". Text is accepted in either of two orders
// (locale-aware, or plain code units) because an app may sort either way and neither is the defect. A day-first slash
// date is accepted as well as a month-first one. Returns null when ordered, "skip" when there is nothing to compare,
// else a sentence naming the first pair out of order.
const BLANK = /^(|-|–|—|n\/a|none|\?)$/i;
const NUM = /^[-+−]?[$€£¥]?\s*\d[\d,]*(\.\d+)?\s*%?$/;
const DATE = /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4}|[A-Za-z]{3,9}\.? \d{1,2},? \d{4}|\d{1,2} [A-Za-z]{3,9}\.? \d{4})/;
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const orderProblem = (all, dir) => {
  const xs = all.filter((x) => !BLANK.test(x));
  if (new Set(xs).size < 2) return "skip";
  const candidates = [];
  if (xs.every((x) => NUM.test(x))) {
    candidates.push({ keys: xs.map((x) => parseFloat(x.replace("−", "-").replace(/[^\d.\-]/g, ""))), cmp: (a, b) => a - b });
  } else if (xs.every((x) => DATE.test(x))) {
    candidates.push({ keys: xs.map((x) => Date.parse(x)), cmp: (a, b) => a - b });
    if (xs.every((x) => /^\d{1,2}\/\d{1,2}\//.test(x))) candidates.push({ keys: xs.map((x) => Date.parse(x.replace(/^(\d{1,2})\/(\d{1,2})\//, "$2/$1/"))), cmp: (a, b) => a - b });
  } else {
    candidates.push({ keys: xs, cmp: (a, b) => collator.compare(a, b) });
    candidates.push({ keys: xs, cmp: (a, b) => (a < b ? -1 : a > b ? 1 : 0) });
  }
  // A reading that cannot parse every value (a month 15, say) is not a reading, and its NaN comparisons must not pass.
  const usable = candidates.filter((c) => c.keys.every((k) => typeof k !== "number" || Number.isFinite(k)));
  if (!usable.length) return "skip";
  const bad = (c) => {
    for (let i = 1; i < xs.length; i++) {
      const d = c.cmp(c.keys[i - 1], c.keys[i]);
      if (dir === "ascending" ? d > 0 : d < 0) return i;
    }
    return -1;
  };
  if (usable.some((c) => bad(c) === -1)) return null;
  const i = bad(usable[0]);
  return `"${xs[i - 1]}" comes before "${xs[i]}"`;
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const findings = [];
  let pages = 0, tables = 0, pressed = 0, readRows = 0, unread = 0;
  const [email] = RUNS[0];
  await signIn(page, email);
  const add = (path, label, why) => findings.push({ path, label, why });
  const read = () => page.evaluate(READ, { tables: TABLES, controls: CONTROLS });

  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(100);
    const first = await read();
    if (!first.length) continue;
    pages++;
    for (const t of first) {
      tables++;
      const where = `table ${t.n + 1}`;
      // CHECK sort-one-column
      if (t.sorted.length > 1) add(path, where, `${t.sorted.length} columns say they are the sort order: ${t.sorted.map((s) => `${s.text} (${s.v})`).join(", ")}`);
      // CHECK sort-on-header
      if (t.misplaced.length) add(path, where, `aria-sort is on a <${t.misplaced[0]}>; it belongs on the column header`);
      // CHECK sort-control-named
      if (t.names.some((x) => !x)) add(path, where, "a sort control has no name");
      if (!t.sortable.length) continue;

      // Press each sortable column's control; the first is pressed again, to see the order reverse.
      for (const column of t.sortable) {
        const press = async () => {
          const target2 = page.locator(TABLES).nth(t.n).locator("th, [role=columnheader]").nth(column).locator("a, button").first();
          await Promise.all([page.waitForLoadState("domcontentloaded").catch(() => {}), target2.click({ timeout: 8000 }).catch(() => {})]);
          await page.waitForTimeout(350);
          pressed++;
          return (await read())[t.n];
        };
        const head = (s) => (s.sorted.find((x) => x.i === column) || {}).v;
        const name = t.texts[column] || `column ${column + 1}`;
        // Are the rows in the order the header now says? A page that shows fewer than two different values has no order to read.
        const rowsInOrder = async (state, label) => {
          const values = await page.evaluate(VALUES, { tables: TABLES, n: t.n, cell: t.cells[column] });
          const problem = orderProblem(values, head(state));
          if (problem === "skip") { unread++; return; }
          readRows++;
          // CHECK sort-orders-rows
          if (problem) add(path, where, `${name} says ${head(state)}${label} but the rows are not in that order: ${problem}`);
        };
        const once = await press();
        // The state is often only drawn after a press, so aria-sort's placement is read there too.
        // CHECK sort-on-header
        if (once && once.misplaced.length && !t.misplaced.length) add(path, where, `aria-sort is on a <${once.misplaced[0]}> after a press; it belongs on the column header`);
        // CHECK sort-marks-sorted-column
        if (!once || !head(once)) { add(path, where, `pressing ${name}'s sort control did not mark that column with aria-sort`); continue; }
        await rowsInOrder(once, "");
        if (column !== t.sortable[0]) continue;
        const twice = await press();
        // CHECK sort-toggles-direction
        if (twice && head(twice) === head(once)) add(path, where, `pressing the same column again left it ${head(once)}; a second press should reverse it`);
        else if (twice && head(twice)) await rowsInOrder(twice, " after a second press");
      }
    }
  }
  await browser.close();

  console.log(`\n${tables} table(s) on ${pages} page(s), ${pressed} sort press(es), ${readRows} column(s) read for row order, ${unread} not read (fewer than two different values)`);
  console.log(`\n-- sorting that does not say so (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}  ${f.label}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every sorted table says which column it is sorted by");
  process.exitCode = findings.length ? 1 : 0;
})();
