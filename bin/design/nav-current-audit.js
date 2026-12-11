// AUDIT-READS: RENDER
// Visits every page the persistent navigation links to, and checks that the navigation says where you are.
//
// What goes wrong, and who it fails: a page behind the navigation that marks nothing leaves the navigation claiming the
// person is nowhere, and a collapsible group shuts underneath them ("when I click on Groups, it collapses the side nav").
// A screen-reader user is told nothing about where they are in the set; a sighted one loses their place. It is invisible in
// testing unless every page behind the navigation is looked at, and the ones missed are the second and third tabs of a
// section, which a first-tab implementation checks.
//
// How it works: on each seed page it finds the persistent navigation (a `nav` or `role=navigation` outside `main`), collects
// its same-origin links, and visits each. On every page it reads the navigation. It also follows the links of a tab strip
// (a `nav` inside `main` that holds a link marked current), because a tab is a page behind the navigation too.
//
// Reads from an adapter, all optional:
//   NAV_PAGES  () => seed paths      default: every target
//   NAV_SKIP   a RegExp for links never visited (a sign-out link signs the audit out)
//              default /sign[-_ ]?out|log[-_ ]?out|logoff/i
// A seed page with no persistent navigation is counted and named, so a run that found no navigation reads as
// looked-at-nothing. The "N page(s) read" figure counts seed pages only; the destinations visited from them are counted
// separately.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const SKIP = adapter.NAV_SKIP || /sign[-_ ]?out|log[-_ ]?out|logoff/i;
const SEEDS = adapter.NAV_PAGES ? adapter.NAV_PAGES() : targets().map((t) => t.path);
const CAP = 60;

// The persistent navigation: outside main. Returns its links, its marked items and whether each marked item is visible.
const READ = () => {
  const inMain = (e) => !!e.closest("main, [role=main]");
  const navs = [...document.querySelectorAll("nav, [role=navigation]")].filter((n) => !inMain(n));
  const current = (e) => e.hasAttribute("aria-current") && e.getAttribute("aria-current") !== "false";
  const marked = navs.flatMap((n) => [...n.querySelectorAll("[aria-current]")].filter(current));
  // checkVisibility sees inside a shut <details>, whose contents still report a box; the fallback is for older browsers.
  const visible = (e) => (e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true, contentVisibilityAuto: true }) : e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden");
  const links = navs.flatMap((n) => [...n.querySelectorAll("a[href]")]).map((a) => a.href);
  const strips = [...document.querySelectorAll("main nav, [role=main] nav")].filter((n) => [...n.querySelectorAll("[aria-current]")].some(current));
  const tabs = strips.flatMap((n) => [...n.querySelectorAll("a[href]")]).map((a) => a.href);
  return {
    hasNav: navs.length > 0,
    marked: marked.map((e) => (e.innerText || e.getAttribute("aria-label") || e.tagName).replace(/\s+/g, " ").trim().slice(0, 40)),
    hidden: marked.filter((e) => !visible(e)).map((e) => (e.innerText || e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40)),
    links, tabs,
  };
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const findings = [], notExamined = [];
  let seeds = 0, checked = 0;
  const [email] = RUNS[0];
  await signIn(page, email);
  const add = (path, why) => findings.push({ path, why });
  const seen = new Set();
  const queue = [];
  const reads = new Map();      // path -> what the navigation said there
  const linkedFrom = new Map(); // path -> the first page whose navigation or tab strip links to it
  const local = (href) => { try { const u = new URL(href, BASE); return u.origin === new URL(BASE).origin ? u.pathname + u.search : null; } catch { return null; } };

  const visit = async (path) => {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) return null;
    await page.waitForTimeout(150);
    return page.evaluate(READ);
  };
  const enqueue = (r, from) => {
    for (const h of [...r.links, ...r.tabs]) {
      const p = local(h);
      if (!p || SKIP.test(p)) continue;
      if (!linkedFrom.has(p)) linkedFrom.set(p, from);
      if (!seen.has(p) && seen.size < CAP) { seen.add(p); queue.push(p); }
    }
  };

  for (const path of SEEDS) {
    seen.add(path);
    const r = await visit(path);
    if (!r) continue;
    seeds++;
    reads.set(path, r);
    if (!r.hasNav) { notExamined.push(`${path}  (no persistent navigation outside main)`); continue; }
    enqueue(r, path);
  }
  while (queue.length) {
    const path = queue.shift();
    const r = await visit(path);
    if (!r) continue;
    reads.set(path, r);
    if (r.hasNav) enqueue(r, path);
  }

  // Only a page the navigation (or a tab strip) links to is a destination, and so owes the navigation a current item; a
  // page that merely wears the navigation, such as a form, does not.
  for (const [path, from] of linkedFrom) {
    const r = reads.get(path);
    if (!r || !r.hasNav) continue;
    checked++;
    const where = from === path ? path : `${path}  (linked from ${from})`;
    // CHECK nav-marks-current
    if (r.marked.length === 0) add(where, "the navigation marks nothing as current, so it says the person is nowhere");
    else if (r.marked.length > 1) add(where, `the navigation marks ${r.marked.length} items as current (${r.marked.join(", ")}); only one can be`);
    // CHECK nav-current-visible
    if (r.hidden.length) add(where, `the item marked current (${r.hidden[0]}) is not visible, because the group that holds it is shut`);
  }
  await browser.close();

  console.log(`\n${seeds} page(s) read, ${checked} page(s) checked for the current item, ${notExamined.length} not examined`);
  for (const n of notExamined) console.log(`  not examined: ${n}`);
  console.log(`\n-- navigation that does not say where you are (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every page behind the navigation marks exactly one visible item as current");
  process.exitCode = findings.length ? 1 : 0;
})();
