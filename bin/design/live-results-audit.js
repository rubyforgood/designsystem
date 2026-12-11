// AUDIT-READS: RENDER
// Changes a filter on a list that updates in place, and checks what the page does about the people who cannot see the
// list change.
//
// What goes wrong when a list filters in place, and who it fails:
//   a silent update    the rows change and nothing says how many there are now, so a screen-reader user who changed a
//                      filter has no way to know it did anything
//   a lost focus       the update replaces the filter controls too, so focus drops to the page and the person starts again
//   a replaced region  the status is rewritten along with the results, so there is no region left for assistive
//                      technology to see change
//   a loud list        the whole result list is a live region and is read out on every change
//   a chatty text box  a status that changes on every keystroke, and a request for each
//   a stale address    the view cannot be bookmarked or shared, and the export button exports the previous filter
//
// How it works: it finds a select outside the results, focuses it, chooses another option, and reads the page. A page that
// reloads on the change is not an in-place filter and is named as not examined. Then it types five characters into a text
// filter, fast, and counts requests and status changes.
//
// Reads from an adapter, all optional (the defaults are a plain filter form above a table):
//   LIVE_PAGES    () => paths to read, each a list with a filter     default: every target
//   LIVE_RESULTS  selector for the part the update replaces           default "table"
//   LIVE_STATUS   selector for the status region                      default '[role="status"], [aria-live="polite"]'
//   LIVE_SELECT   selector for the select to change                   default "form select"
//   LIVE_TEXT     selector for the text filter                        default 'form input[type="search"], form input[type="text"]'
//   EXPORT_LINKS  selector for the export control (as export-scope-audit.js)
// A page with no select or no results is counted and named, so a run that changed nothing reads as looked-at-nothing.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const RESULTS = adapter.LIVE_RESULTS || "table";
const STATUS = adapter.LIVE_STATUS || '[role="status"], [aria-live="polite"]';
const SELECT = adapter.LIVE_SELECT || "form select";
const TEXT = adapter.LIVE_TEXT || 'form input[type="search"], form input[type="text"]';
const EXPORT = adapter.EXPORT_LINKS || 'a[href*=".csv"], a[download], [data-export]';
const PAGES = adapter.LIVE_PAGES ? adapter.LIVE_PAGES() : targets().map((t) => t.path);

// Mark what is on the page now, and watch the status region's text.
const SETUP = ({ results, status, select, text, exportSel }) => {
  const res = document.querySelector(results);
  const outside = (q) => [...document.querySelectorAll(q)].find((e) => !(res && res.contains(e)));
  const sel = outside(select), txt = outside(text), stat = document.querySelector(status);
  window.__marker = true; window.__ctl = sel; window.__stat = stat; window.__texts = [];
  if (stat) new MutationObserver(() => window.__texts.push(stat.textContent.trim())).observe(stat, { childList: true, characterData: true, subtree: true });
  const exp = document.querySelector(exportSel);
  return {
    hasResults: !!res, hasSelect: !!sel, hasText: !!txt, hasStatus: !!stat,
    selectName: sel ? sel.name : "", options: sel ? [...sel.options].map((o) => o.value) : [], current: sel ? sel.value : "",
    status: stat ? stat.textContent.trim() : "", results: res ? res.innerText : "", url: location.href,
    exportHref: exp ? exp.href || "" : null,
  };
};

const READ = ({ results, status, exportSel }) => {
  const res = document.querySelector(results);
  const stat = document.querySelector(status);
  const exp = document.querySelector(exportSel);
  const old = window.__stat;
  // A live region that holds the result rows: the results themselves, an ancestor of them, or one inside them.
  const liveHolding = () => {
    if (!res) return null;
    const isLive = (n) => ["status", "alert", "log"].includes(n.getAttribute("role")) || (n.getAttribute("aria-live") && n.getAttribute("aria-live") !== "off");
    for (let n = res; n && n !== document.documentElement; n = n.parentElement) if (isLive(n)) return n.tagName.toLowerCase();
    const inside = [...res.querySelectorAll("[role=status], [role=alert], [role=log], [aria-live]")].find((n) => isLive(n) && n.querySelectorAll("tr, li").length >= 2);
    return inside ? inside.tagName.toLowerCase() : null;
  };
  return {
    reloaded: !window.__marker,
    statusText: stat ? stat.textContent.trim() : "",
    statusKept: !!old && old.isConnected && !(res && res.contains(old)),
    results: res ? res.innerText : "",
    liveHolding: liveHolding(),
    focusKept: !!window.__ctl && window.__ctl.isConnected && document.activeElement === window.__ctl,
    url: location.href,
    exportHref: exp ? exp.href || "" : null,
    changes: (window.__texts || []).length,
  };
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const findings = [], notExamined = [];
  let pages = 0, changed = 0, typed = 0;
  const [email] = RUNS[0];
  await signIn(page, email);
  const add = (path, why) => findings.push({ path, why });
  let requests = 0;
  page.on("request", (r) => { if (["fetch", "xhr"].includes(r.resourceType())) requests++; });
  const args = { results: RESULTS, status: STATUS, select: SELECT, text: TEXT, exportSel: EXPORT };
  const load = async (path) => { await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }); await page.waitForTimeout(200); };

  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(200);
    const s0 = await page.evaluate(SETUP, args);
    if (!s0.hasResults || !s0.hasSelect) { notExamined.push(`${path}  (no results region or no select outside it)`); continue; }
    pages++;

    // A select: choose another option.
    const next = s0.options.find((o) => o !== s0.current && o !== "") || s0.options.find((o) => o !== s0.current);
    if (next !== undefined) {
      const ctl = page.locator(SELECT).first();
      await ctl.focus();
      await ctl.selectOption(next);
      await page.waitForTimeout(1000);
      const r = await page.evaluate(READ, args);
      if (r.reloaded) notExamined.push(`${path}  (the page reloaded on change: not an in-place filter)`);
      else if (r.results === s0.results) notExamined.push(`${path}  (changing the select changed nothing in the results)`);
      else {
        changed++;
        // CHECK live-count-announced
        if (!s0.hasStatus) add(path, "the list changed and the page has no status region to say how many results there are now");
        else if (!/\d|\bno\b/i.test(r.statusText) || r.statusText === s0.status) add(path, `the list changed and the status said ${JSON.stringify(r.statusText)}${r.statusText === s0.status ? " (what it said before)" : ""}, not how many results there are now`);
        // CHECK live-focus-stays
        if (!r.focusKept) add(path, "after the list updated, focus was no longer on the control that was changed");
        // CHECK live-region-persists
        if (s0.hasStatus && !r.statusKept) add(path, "the status region that was on the page is gone or is inside the part that was replaced, so nothing is left for assistive technology to see change");
        // CHECK live-results-not-live
        if (r.liveHolding) add(path, `the results are inside or are a live region (<${r.liveHolding}>), so a screen reader reads them out on every change`);
        // CHECK live-url-in-step
        if (s0.selectName && new URL(r.url).searchParams.get(s0.selectName) !== next) add(path, `the address did not take ${s0.selectName}=${next}, so the filtered view cannot be shared or bookmarked`);
        // CHECK live-export-follows
        if (s0.exportHref !== null && s0.selectName) {
          const has = (h) => new URL(h, BASE).searchParams.get(s0.selectName) === next;
          if (!has(r.exportHref || "")) add(path, `the export link still points at ${(r.exportHref || "").replace(BASE, "") || "nothing"}; it does not carry ${s0.selectName}=${next}`);
        }
      }
    }

    // A text filter: five characters, fast.
    await load(path);
    const t0 = await page.evaluate(SETUP, args);
    if (t0.hasText) {
      const box = page.locator(TEXT).first();
      await box.focus();
      requests = 0;
      await page.keyboard.type("abcde", { delay: 40 });
      await page.waitForTimeout(1500);
      const r = await page.evaluate(READ, args);
      if (!r.reloaded) {
        typed++;
        // CHECK live-text-debounced
        if (requests > 1 || r.changes > 1) add(path, `five characters typed in quick succession caused ${requests} request(s) and ${r.changes} change(s) to the status; a pause should cost one of each`);
      }
    }
  }
  await browser.close();

  console.log(`\n${pages} page(s) read, ${changed} filter change(s) read, ${typed} text burst(s) typed, ${notExamined.length} not examined`);
  for (const n of notExamined) console.log(`  not examined: ${n}`);
  console.log(`\n-- in-place filtering that leaves people out (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every in-place filter said how many results it left, and left focus, region and address alone");
  process.exitCode = findings.length ? 1 : 0;
})();
