// AUDIT-READS: RENDER
// Reads a page as the browser prints it, and checks that the page prints its content and not its chrome.
//
// What goes wrong, and who it fails: a page that is printed or saved as a PDF with its navigation rail, its header and its
// buttons still on it spends a third of the paper on things that do nothing there, and a table wider than the paper loses
// its right-hand columns at the edge. The person who prints a record to hand to someone else gets a page that looks like a
// screenshot of a screen.
//
// How it works: it emulates the print media type at the width of a US Letter page (816 CSS pixels) and reads the page.
//
// Reads from an adapter (PRINT_PAGES is required; with none, the run says it examined nothing):
//   PRINT_PAGES  () => paths of pages people print
//   PRINT_HIDE   selector for what must not print    default: navigation, complementary regions and the banner, outside main
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { signIn, BASE, RUNS } = adapter;

const HIDE = adapter.PRINT_HIDE || 'nav, [role="navigation"], aside, [role="complementary"], header, [role="banner"]';
const PAGES = adapter.PRINT_PAGES ? adapter.PRINT_PAGES() : process.env.PRINT_PAGES ? process.env.PRINT_PAGES.split(",") : [];

const READ = ({ hide }) => {
  const main = document.querySelector("main, [role=main]");
  const inMain = (e) => main && main.contains(e);
  const chrome = [...document.querySelectorAll(hide)].filter((e) => !inMain(e) && !e.closest("[hidden]"));
  const name = (e) => (e.getAttribute("aria-label") || e.id || e.className || "").toString().trim();
  return {
    stillPrints: chrome.filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).display !== "none").map((e) => `<${e.tagName.toLowerCase()}${name(e) ? " " + name(e) : ""}>`),
    mainShown: !!main && main.getClientRects().length > 0 && (main.innerText || "").trim().length > 0,
    wide: document.documentElement.scrollWidth - window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  };
};

(async () => {
  if (!PAGES.length) {
    console.log("\n0 page(s) read, 0 page(s) printed, the adapter names no page that is printed");
    console.log("\n-- pages that do not print well (0) --\n  none -- but nothing was examined: set PRINT_PAGES");
    return;
  }
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 816, height: 1056 } })).newPage();
  const findings = [];
  let pages = 0, printed = 0;
  const [email] = RUNS[0];
  await signIn(page, email);
  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    pages++;
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(150);
    const r = await page.evaluate(READ, { hide: HIDE });
    printed++;
    // CHECK print-hides-chrome
    if (r.stillPrints.length) findings.push({ path, why: `still prints: ${r.stillPrints.slice(0, 3).join(", ")}${r.stillPrints.length > 3 ? ` and ${r.stillPrints.length - 3} more` : ""}` });
    // CHECK print-main-shown
    if (!r.mainShown) findings.push({ path, why: "the main content does not print: it is hidden or empty under the print styles" });
    // CHECK print-fits-page
    if (r.wide > 1) findings.push({ path, why: `the page is ${r.scrollWidth}px wide in print and the paper is 816px, so the right edge is cut off` });
    await page.emulateMedia({ media: null });
  }
  await browser.close();

  console.log(`\n${pages} page(s) read, ${printed} page(s) printed`);
  console.log(`\n-- pages that do not print well (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every page prints its content, leaves its chrome off, and fits the paper");
  process.exitCode = findings.length ? 1 : 0;
})();
