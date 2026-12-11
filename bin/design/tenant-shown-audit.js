// AUDIT-READS: RENDER
// Checks that every signed-in page says which tenant (organization, account, workspace) the person is acting in.
//
// What goes wrong, and who it fails: a person who works across more than one tenant, signed in to one, acts on a page with
// no visible tenant believing they are in another. The mistake is made on a page that looks right, and nothing in the page
// would have told them.
//
// How it works: it signs in, visits each page, and looks for the tenant's name in the banner region (a `header` or
// `role=banner`). The name comes from the adapter, because only the app knows who the signed-in person's tenant is.
//
// Reads from an adapter (TENANT_NAME is required; with none, the run says it examined nothing):
//   TENANT_NAME   the tenant's name for the signed-in account: a string, or (email) => string     also the TENANT_NAME env var
//   TENANT_PAGES  () => paths to read              default: every target
//   TENANT_AREA   selector for where the name must appear      default 'header, [role="banner"]'
//   TENANT_SKIP   a RegExp for pages that are not signed in    default /sign[-_ ]?(in|up|out)|log[-_ ]?(in|out)|password/i
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const AREA = adapter.TENANT_AREA || 'header, [role="banner"]';
const SKIP = adapter.TENANT_SKIP || /sign[-_ ]?(in|up|out)|log[-_ ]?(in|out)|password/i;
const PAGES = adapter.TENANT_PAGES ? adapter.TENANT_PAGES() : targets().map((t) => t.path);

(async () => {
  const [email] = RUNS[0];
  const name = typeof adapter.TENANT_NAME === "function" ? adapter.TENANT_NAME(email) : adapter.TENANT_NAME || process.env.TENANT_NAME;
  if (!name) {
    console.log("\n0 page(s) read, 0 page(s) checked for the tenant, the adapter names no tenant");
    console.log("\n-- pages that do not say which tenant you are in (0) --\n  none -- but nothing was examined: set TENANT_NAME");
    process.exitCode = 0;
    return;
  }
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const findings = [];
  let pages = 0, checked = 0;
  await signIn(page, email);
  for (const path of PAGES) {
    if (SKIP.test(path)) continue;
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(120);
    pages++;
    const text = await page.evaluate((area) => [...document.querySelectorAll(area)].map((e) => e.innerText).join(" ").replace(/\s+/g, " "), AREA);
    checked++;
    // CHECK tenant-shown
    if (!text.toLowerCase().includes(String(name).toLowerCase())) findings.push({ path, why: text.trim() ? `the banner says ${JSON.stringify(text.trim().slice(0, 60))} and not the tenant, ${JSON.stringify(name)}` : `the page has no banner, so it does not say the tenant, ${JSON.stringify(name)}` });
  }
  await browser.close();

  console.log(`\n${pages} page(s) read, ${checked} page(s) checked for the tenant`);
  console.log(`\n-- pages that do not say which tenant you are in (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every signed-in page names the tenant in its banner");
  process.exitCode = findings.length ? 1 : 0;
})();
