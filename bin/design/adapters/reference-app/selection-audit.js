// AUDIT-READS: RENDER
// Ticks the row checkboxes of each table that has them and checks that the table keeps its word about what is chosen.
//
// What goes wrong when selection is built from plain checkboxes, and who it fails:
//   unnamed rows   every row box is just "Select", so a screen-reader user choosing rows hears the same thing 25 times
//   a header box   that says "all" when only some are chosen (or "none" when all are), a claim that is untrue
//   a silent count  choosing a row changes nothing a screen-reader user can hear, so there is no way to know how many
//                   are chosen before pressing the batch action
//   a mouse-only range  Shift-click picks the two ends and not the rows between them
//
// Reads from an adapter, all optional (defaults are a table of plain checkboxes):
//   TABLES         selector for the tables                  default "table.data-table"
//   SELECT_PAGES   () => paths to read                       default: TABLE_PAGES, then every target
//   SELECT_ROW     selector, inside a table, for row boxes   default 'tbody input[type="checkbox"]'
//   SELECT_ALL     selector, inside a table, for the header box   default 'thead input[type="checkbox"]'
//   SELECT_STATUS  selector for the live regions that say how many are chosen
//                  default '[role="status"], [aria-live="polite"], [aria-live="assertive"]'
// A table with fewer than three row boxes cannot show "some" or a range, and is counted and named as skipped, so a run
// that ticked nothing reads as looked-at-nothing and not as a pass.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const TABLES = adapter.TABLES || "table.data-table";
const ROW = adapter.SELECT_ROW || 'tbody input[type="checkbox"]';
const ALL = adapter.SELECT_ALL || 'thead input[type="checkbox"]';
const STATUS = adapter.SELECT_STATUS || '[role="status"], [aria-live="polite"], [aria-live="assertive"]';
const PAGES = (adapter.SELECT_PAGES || adapter.TABLE_PAGES) ? (adapter.SELECT_PAGES || adapter.TABLE_PAGES)() : targets().map((t) => t.path);

// An approximation of the accessible name of a form control: aria-labelledby, aria-label, a label, a title.
const NAMES = ({ tables, row, n }) => {
  const table = document.querySelectorAll(tables)[n];
  const name = (e) => {
    const by = e.getAttribute("aria-labelledby");
    if (by) return by.split(/\s+/).map((id) => (document.getElementById(id) || {}).innerText || "").join(" ").replace(/\s+/g, " ").trim();
    if (e.getAttribute("aria-label")) return e.getAttribute("aria-label").trim();
    const labels = e.labels ? [...e.labels].map((l) => l.innerText).join(" ") : "";
    return (labels || e.getAttribute("title") || "").replace(/\s+/g, " ").trim();
  };
  return [...table.querySelectorAll(row)].map(name);
};
const HEADER = ({ tables, all, n }) => {
  const box = document.querySelectorAll(tables)[n].querySelector(all);
  return box ? { checked: box.checked, indeterminate: box.indeterminate } : null;
};
const SAYS = ({ status }) => [...document.querySelectorAll(status)].map((e) => e.innerText.replace(/\s+/g, " ").trim());

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const findings = [];
  let pages = 0, tables = 0, ticked = 0;
  const skipped = [];
  const [email] = RUNS[0];
  await signIn(page, email);
  const add = (path, label, why) => findings.push({ path, label, why });
  const load = async (path) => { await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }); await page.waitForTimeout(120); };
  const header = (n) => page.evaluate(HEADER, { tables: TABLES, all: ALL, n });
  const say = (h) => (h ? `${h.indeterminate ? "partly" : h.checked ? "all" : "none"} (${h.checked ? "checked" : "unchecked"}${h.indeterminate ? ", indeterminate" : ""})` : "no header box");

  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(120);
    const count = await page.locator(TABLES).count();
    let any = false;
    for (let n = 0; n < count; n++) {
      const boxes = page.locator(TABLES).nth(n).locator(ROW);
      const rows = await boxes.count();
      if (!rows) continue;
      any = true;
      const where = `table ${n + 1}`;
      if (rows < 3) { skipped.push(`${path}  ${where}  (${rows} row box(es); three are needed)`); continue; }
      tables++;

      // CHECK select-row-named
      const names = await page.evaluate(NAMES, { tables: TABLES, row: ROW, n });
      const dupes = [...new Set(names.filter((x, i) => names.indexOf(x) !== i))];
      if (names.some((x) => !x)) add(path, where, `${names.filter((x) => !x).length} row box(es) have no name`);
      else if (dupes.length) add(path, where, `row boxes share a name: "${dupes[0]}" (x${names.filter((x) => x === dupes[0]).length}); a name should say which row`);

      // The header box: some, then all, then none.
      const hasAll = !!(await header(n));
      if (hasAll) {
        await boxes.nth(0).click({ timeout: 8000 }); ticked++;
        await page.waitForTimeout(150);
        const some = await header(n);
        // CHECK select-all-reflects-some
        if (!(some.indeterminate && !some.checked)) add(path, where, `1 of ${rows} rows chosen and the header box reads ${say(some)}, not partly chosen`);
        for (let i = 1; i < rows; i++) { await boxes.nth(i).click({ timeout: 8000 }); ticked++; }
        await page.waitForTimeout(150);
        const every = await header(n);
        for (let i = 0; i < rows; i++) await boxes.nth(i).click({ timeout: 8000 });
        await page.waitForTimeout(150);
        const none = await header(n);
        // CHECK select-all-reflects-all
        if (!(every.checked && !every.indeterminate)) add(path, where, `all ${rows} rows chosen and the header box reads ${say(every)}`);
        else if (none.checked || none.indeterminate) add(path, where, `no rows chosen and the header box reads ${say(none)}`);
      } else skipped.push(`${path}  ${where}  (no header box: the some/all checks were not run)`);

      // The count: choosing two rows changes what a live region says, and it says 2.
      await load(path);
      const before = await page.evaluate(SAYS, { status: STATUS });
      await page.locator(TABLES).nth(n).locator(ROW).nth(0).click({ timeout: 8000 });
      await page.locator(TABLES).nth(n).locator(ROW).nth(1).click({ timeout: 8000 }); ticked += 2;
      await page.waitForTimeout(250);
      const after = await page.evaluate(SAYS, { status: STATUS });
      // CHECK select-count-announced
      if (!after.some((t, i) => /\b2\b/.test(t) && t !== before[i])) add(path, where, "2 rows chosen and no live region says so; the count is not announced");

      // A range: click the first, Shift-click the third, and the second is chosen too.
      await load(path);
      const b = page.locator(TABLES).nth(n).locator(ROW);
      await b.nth(0).click({ timeout: 8000 });
      await b.nth(2).click({ modifiers: ["Shift"], timeout: 8000 }); ticked += 2;
      await page.waitForTimeout(150);
      // CHECK select-shift-range
      if (!(await b.nth(1).isChecked())) add(path, where, "Shift-click on the third row did not choose the row between");
      // The same by keyboard: Space on the first, Shift+Space on the third.
      await load(path);
      const k = page.locator(TABLES).nth(n).locator(ROW);
      await k.nth(0).focus(); await page.keyboard.press("Space");
      await k.nth(2).focus(); await page.keyboard.press("Shift+Space"); ticked += 2;
      await page.waitForTimeout(150);
      // CHECK select-range-keyboard
      if (!(await k.nth(1).isChecked())) add(path, where, "Shift+Space on the third row did not choose the row between: a range is mouse-only");
      await load(path);
    }
    if (any) pages++;
  }
  await browser.close();

  console.log(`\n${tables} table(s) on ${pages} page(s), ${ticked} box(es) ticked, ${skipped.length} skipped`);
  for (const s of skipped) console.log(`  skipped: ${s}`);
  console.log(`\n-- selection that misreports itself (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}  ${f.label}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every table's selection says what is chosen");
  process.exitCode = findings.length ? 1 : 0;
})();
