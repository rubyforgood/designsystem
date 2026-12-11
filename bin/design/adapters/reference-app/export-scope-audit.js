// AUDIT-READS: RENDER
// Downloads each list's export and counts its rows against the total the list itself reports.
//
// Two ways an export quietly holds the wrong rows, and neither shows on the page or in a manual test that does
// not count:
//   the page     the export is built from the same collection as the list, so it holds only the rows on the page
//                the person happened to be on (the first 25 of 272)
//   the filters  the export is built from a URL that was rebuilt without the filters in force, so a filtered list
//                exports every row, or an export button that sits outside the filter form forgets them
//
// What it does: opens each page, finds the export control, downloads what its link points at, parses the CSV
// and compares the number of records with the total the list states ("Showing 31-45 of 272 projects"). It does
// not click; an export that is a form post or a script is not found, and is reported as not examined. It also looks
// each shown row up in the export by the row's first cell of text (its name), because an export of the right number of
// the wrong rows passes a count.
//
// Reads from an adapter, all optional (the defaults are a plain link to a .csv file and the pager label this
// design system writes, CMP-032):
//   EXPORT_PAGES   () => paths to read, each with the filters and page the check is to run under
//                  (for example "/projects?status=active&page=2"); default: every target
//   EXPORT_LINKS   selector for the export control       default 'a[href*=".csv"], a[download], [data-export]'
//   LIST_ROWS      selector for the rows the list shows   default "tbody tr"
//   LIST_ROW_KEY  async (rowLocator) => the text that identifies a row in the export, or null    default: the first
//                  non-empty cell's text
//   LIST_TOTAL     async (page) => the total the list states, or null    default: the text after "of" in a
//                  "Showing a-b of N" label, or "N results"
// A page with no export control, or with no stated total to compare against, is counted and named, so a run in
// which nothing was compared cannot read as a pass.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const LINKS = adapter.EXPORT_LINKS || 'a[href*=".csv"], a[download], [data-export]';
const ROWS = adapter.LIST_ROWS || "tbody tr";
const PAGES = adapter.EXPORT_PAGES ? adapter.EXPORT_PAGES() : targets().map((t) => t.path);

// RFC 4180 enough for a count: quoted fields may hold commas, doubled quotes and line breaks.
function records(text) {
  const out = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f !== "")) out.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== "")) out.push(row);
  return out;
}

async function stated(page) {
  if (adapter.LIST_TOTAL) return adapter.LIST_TOTAL(page);
  return page.evaluate(() => {
    const t = (document.body.innerText || "").replace(/\s+/g, " ");
    const m = t.match(/Showing\s+[\d,]+\s*[–—-]\s*[\d,]+\s+of\s+([\d,]+)/i) || t.match(/\b([\d,]+)\s+(?:results?|rows?|records?|entries)\b/i);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  });
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const findings = [];
  let pages = 0, compared = 0, keyed = 0;
  const notExamined = [];
  const [email] = RUNS[0];
  await signIn(page, email);

  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(100);
    pages++;
    const link = page.locator(LINKS).first();
    if (!(await link.count())) { notExamined.push(`${path}  (no export control)`); continue; }
    const href = await link.evaluate((e) => e.href || e.getAttribute("data-href") || e.getAttribute("formaction") || "");
    if (!href) { notExamined.push(`${path}  (the export is not a link)`); continue; }
    const total = await stated(page);
    if (total == null) { notExamined.push(`${path}  (the list states no total)`); continue; }
    const shown = await page.locator(ROWS).count();
    const got = await context.request.get(href).catch(() => null);
    if (!got || !got.ok()) { notExamined.push(`${path}  (the export did not download)`); continue; }
    const recs = records(await got.text());
    const exported = Math.max(0, recs.length - 1);
    compared++;
    const label = `${path}  export ${new URL(href).pathname}${new URL(href).search}`;
    // CHECK export-holds-shown-rows
    const norm = (x) => String(x).replace(/\s+/g, " ").trim().toLowerCase();
    const fields = new Set(recs.slice(1).flat().map(norm));
    const keys = [];
    for (let i = 0; i < shown && i < 200; i++) {
      const row = page.locator(ROWS).nth(i);
      const key = adapter.LIST_ROW_KEY ? await adapter.LIST_ROW_KEY(row) : await row.evaluate((r) => { const c = [...r.children].find((x) => x.innerText.trim()); return c ? c.innerText : null; });
      if (key) keys.push(norm(key));
    }
    keyed += keys.length;
    const missing = keys.filter((k) => !fields.has(k));
    if (missing.length) findings.push({ label, why: `${missing.length} of the ${keys.length} row(s) shown are not in the export, for example "${missing[0]}"` });
    // CHECK export-whole-list
    if (exported < total && exported === shown) findings.push({ label, why: `the export holds ${exported} row(s), the ${shown} on this page, and the list says there are ${total}` });
    // CHECK export-keeps-filters
    else if (exported !== total) findings.push({ label, why: `the export holds ${exported} row(s) and the list says ${total}, so the filters in force are not the export's` });
  }
  await browser.close();

  console.log(`\n${pages} page(s) read, ${compared} export(s) compared with the list's total, ${keyed} shown row(s) looked up in the export, ${notExamined.length} not examined`);
  for (const n of notExamined) console.log(`  not examined: ${n}`);
  console.log(`\n-- exports that do not match their list (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.label}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every export held as many rows as its list states");
  process.exitCode = findings.length ? 1 : 0;
})();
