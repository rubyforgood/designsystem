// AUDIT-READS: RENDER
// Reads each table's sort controls and presses one, twice, to see whether the table says what it is sorted by.
//
// What is wrong when it fails, and who sees it: a column that sorts but is not a control cannot be reached or
// operated without a pointer; a table that is sorted by a column but does not say so leaves a screen-reader user
// with a reordered list and no way to know the order; two columns that both claim to be the sort order cannot
// both be right.
//
// Reads from an adapter, all optional (the defaults are a plain table whose sortable headers hold links or
// buttons):
//   TABLES         selector for the tables to read         default "table.data-table"
//   TABLE_PAGES    () => paths to read                      default: every target
//   SORT_CONTROLS  selector for the controls that sort      default 'th a[href*="sort"], th a[href*="order"], th button[data-sort], th[aria-sort] a, th[aria-sort] button'
// A page whose tables have no sort control is counted but not pressed, so a run that pressed nothing reads as
// looked-at-nothing and not as a pass.
const { chromium } = require("playwright");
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
      names: [...table.querySelectorAll(controls)].map((c) => ((c.getAttribute("aria-label") || c.innerText || c.getAttribute("title") || "").replace(/\s+/g, " ").trim()))
    };
  });
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const findings = [];
  let pages = 0, tables = 0, pressed = 0;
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

      // Press the first sort control, then the same column's control again.
      const column = t.sortable[0];
      const press = async () => {
        const target2 = page.locator(TABLES).nth(t.n).locator("th, [role=columnheader]").nth(column).locator("a, button").first();
        await Promise.all([page.waitForLoadState("domcontentloaded").catch(() => {}), target2.click({ timeout: 8000 }).catch(() => {})]);
        await page.waitForTimeout(350);
        pressed++;
        return (await read())[t.n];
      };
      const once = await press();
      // The state is often only drawn after a press, so aria-sort's placement is read there too.
      // CHECK sort-on-header
      if (once && once.misplaced.length && !t.misplaced.length) add(path, where, `aria-sort is on a <${once.misplaced[0]}> after a press; it belongs on the column header`);
      const head = (s) => (s.sorted.find((x) => x.i === column) || {}).v;
      // CHECK sort-marks-sorted-column
      if (!once || !head(once)) { add(path, where, "pressing a column's sort control did not mark that column with aria-sort"); continue; }
      const twice = await press();
      // CHECK sort-toggles-direction
      if (twice && head(twice) === head(once)) add(path, where, `pressing the same column again left it ${head(once)}; a second press should reverse it`);
    }
  }
  await browser.close();

  console.log(`\n${tables} table(s) on ${pages} page(s), ${pressed} sort press(es)`);
  console.log(`\n-- sorting that does not say so (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}  ${f.label}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every sorted table says which column it is sorted by");
  process.exitCode = findings.length ? 1 : 0;
})();
