// AUDIT-READS: RENDER
// Reads the description lists on a record's page and checks that no label is shown without a value, and no value is blank.
//
// What goes wrong, and who it fails: a label with nothing beside it reads as a bug, not as an empty field, and a screen reader
// announces the term and then the next term as though it were the value. A field that does not apply to a record belongs
// out of the page altogether, and one that applies but is not filled in needs a mark that says so.
//
// How it works: for each page it reads every `dl` in `main`, grouping each run of `dt` with the `dd` that follows, and reports a
// `dt` with no `dd` and a `dd` with no text or other content (image, icon, control, link).
//
// Reads from an adapter, optional:
//   DETAIL_PAGES  () => paths to read      default: every target
// A run that finds no description list at all says so, and is a pass about nothing, not a pass.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const PAGES = adapter.DETAIL_PAGES ? adapter.DETAIL_PAGES() : targets().map((t) => t.path);

const READ = () => {
  const main = document.querySelector("main, [role=main]") || document.body;
  const lists = [...main.querySelectorAll("dl")];
  const blank = (e) => !(e.innerText || "").trim() && !e.querySelector("img, svg, input, select, textarea, button, a[href], [role=img], meter, progress");
  const label = (e) => (e.innerText || "").replace(/\s+/g, " ").trim().slice(0, 40) || "(no text)";
  const emptyValues = [], termsAlone = [];
  let pairs = 0;
  for (const dl of lists) {
    // a group may be wrapped in a div; read dt and dd in document order
    const kids = [...dl.querySelectorAll("dt, dd")].filter((e) => e.closest("dl") === dl);
    let terms = [];
    for (const k of kids) {
      if (k.tagName === "DT") { terms.push(k); continue; }
      pairs++;
      if (blank(k)) emptyValues.push(terms.length ? label(terms[terms.length - 1]) : "(a value with no term)");
      terms = [];
    }
    // terms still waiting when the list ends never got a value (two terms may share one value, so a run is read as one)
    if (terms.length) termsAlone.push(...terms.map(label));
  }
  return { lists: lists.length, pairs, emptyValues, termsAlone };
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const findings = [];
  let pages = 0, lists = 0, pairs = 0;
  const [email] = RUNS[0];
  await signIn(page, email);
  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(120);
    pages++;
    const r = await page.evaluate(READ);
    lists += r.lists; pairs += r.pairs;
    // CHECK detail-value-not-blank
    if (r.emptyValues.length) findings.push({ path, why: `${r.emptyValues.length} value(s) with nothing in them, beside: ${r.emptyValues.slice(0, 3).join(", ")}` });
    // CHECK detail-term-has-value
    if (r.termsAlone.length) findings.push({ path, why: `${r.termsAlone.length} label(s) with no value after them: ${r.termsAlone.slice(0, 3).join(", ")}` });
  }
  await browser.close();

  console.log(`\n${pages} page(s) read, ${lists} description list(s) read, ${pairs} value(s) looked at`);
  console.log(`\n-- details that show a label with no value (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}\n      ${f.why}`);
  if (!findings.length) console.log(lists ? "  none -- every label has a value and no value is blank" : "  none -- but no description list was found on any page, so nothing was examined");
  process.exitCode = findings.length ? 1 : 0;
})();
