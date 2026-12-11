// AUDIT-READS: RESPONSE
// Checks that a page that has been retired sends whoever still asks for it to the page that replaced it.
//
// What goes wrong, and who it fails: a retired page that answers 404 strands the person who has its address in a bookmark, an old
// email or another site's link, none of which anyone here can update; a redirect that is temporary tells browsers and search
// engines to keep asking the old address; a redirect to somewhere other than the replacement sends them to the wrong place.
//
// How it works: it signs in and requests each retired address without following the redirect, reads the status and the
// Location, then follows it and checks the page it lands on answers.
//
// Reads from an adapter (RETIRED is required; with none, the run says it examined nothing):
//   RETIRED   () => [{ from: "/reports/summary", to: "/dashboard" }, ...]       also the RETIRED_PAGES env var, "from=to,from=to"
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { signIn, BASE, RUNS } = adapter;

const FROM_ENV = (process.env.RETIRED_PAGES || "").split(",").filter(Boolean).map((p) => { const [from, to] = p.split("="); return { from, to }; });
const RETIRED = adapter.RETIRED ? adapter.RETIRED() : FROM_ENV;
const pathOf = (u) => { try { const x = new URL(u, BASE); return x.pathname + x.search; } catch { return u; } };

(async () => {
  if (!RETIRED.length) {
    console.log("\n0 retired page(s) read, 0 requested, the adapter names no retired page");
    console.log("\n-- retired pages that do not lead to their replacement (0) --\n  none -- but nothing was examined: set RETIRED");
    return;
  }
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  const [email] = RUNS[0];
  await signIn(page, email);
  const findings = [];
  let requested = 0;
  for (const { from, to } of RETIRED) {
    const res = await context.request.get(BASE + from, { maxRedirects: 0, failOnStatusCode: false }).catch(() => null);
    if (!res) { findings.push({ path: from, why: "the address did not answer" }); continue; }
    requested++;
    const status = res.status();
    const location = res.headers()["location"];
    const redirected = status >= 300 && status < 400 && location;
    // CHECK retired-redirects-permanently
    if (!redirected) findings.push({ path: from, why: status >= 400 ? `answers ${status}, so a link to it leads nowhere` : `answers ${status} and does not redirect` });
    else if (status !== 301 && status !== 308) findings.push({ path: from, why: `redirects with ${status}, which is temporary: browsers and search engines keep asking the old address` });
    if (!redirected) continue;
    // CHECK retired-lands-on-replacement
    const target = pathOf(new URL(location, BASE + from).href);
    if (target !== to) { findings.push({ path: from, why: `redirects to ${target} and the replacement is ${to}` }); continue; }
    const landed = await context.request.get(BASE + target, { failOnStatusCode: false }).catch(() => null);
    if (!landed || landed.status() >= 400) findings.push({ path: from, why: `redirects to ${target}, which answers ${landed ? landed.status() : "nothing"}` });
  }
  await browser.close();

  console.log(`\n${RETIRED.length} retired page(s) read, ${requested} requested`);
  console.log(`\n-- retired pages that do not lead to their replacement (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every retired page redirects permanently to the page that replaced it");
  process.exitCode = findings.length ? 1 : 0;
})();
