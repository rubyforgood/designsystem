// AUDIT-READS: RENDER
// Reads every page at 320 CSS pixels wide, the width WCAG 1.4.10 Reflow is defined at, and checks that the page itself does
// not need to scroll sideways and that no content is cut off at the edge.
//
// What goes wrong, and who it fails: a person on a phone, or a low-vision person at 400% zoom on a 1280 pixel window (which is
// 320 pixels wide to the layout), who has to scroll sideways to read each line, or who loses the end of a line because
// something clipped it. Content that needs two-dimensional layout, a data table for one, may scroll inside its own
// container; the page may not.
//
// How it works: it sets the viewport to the width, loads the page, then does what a person does, a sideways wheel gesture,
// and reads where the page ended up. Several tempting measures answer a different question: the root's `scrollWidth`
// counts clipped content nobody can reach (over-reports), the body's stays at the viewport width even when the page scrolls
// (under-reports), and `window.scrollTo(9999, 0)` goes past an `overflow-x: clip` that a gesture cannot. It also lists the
// elements that end beyond the viewport's right edge and sit in no scroll container, the content the gesture cannot reach.
//
// Reads from an adapter, all optional:
//   REFLOW_WIDTHS   () => widths      default [320]            also the WIDTHS env var, "320,375,768"
//   REFLOW_PAGES    () => paths       default: every target
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : adapter.REFLOW_WIDTHS ? adapter.REFLOW_WIDTHS() : [320];
const PAGES = adapter.REFLOW_PAGES ? adapter.REFLOW_PAGES() : targets().map((t) => t.path);

// Elements that end beyond the right edge of the viewport and sit in nothing a person can scroll or that clips them.
const SPILL = () => {
  const vw = document.documentElement.clientWidth;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && cs.opacity !== "0";
  };
  const contained = (el) => {
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const ox = getComputedStyle(a).overflowX;
      if (ox === "auto" || ox === "scroll" || ox === "hidden" || ox === "clip") return true;
    }
    return false;
  };
  // Fixed and sticky chrome and off-canvas panels are placed on purpose, and are not content that wrapped badly.
  const placed = (el) => { for (let a = el; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === "fixed" || p === "sticky") return true; } return false; };
  const name = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "");
  const out = [...document.querySelectorAll("body *")]
    .filter((el) => visible(el) && el.getBoundingClientRect().right > vw + 2 && !contained(el) && !placed(el) && !el.closest("[inert], [hidden]"))
    // report the outermost offender: an element whose parent also spills is a consequence of it
    .filter((el) => !(el.parentElement && el.parentElement !== document.body && el.parentElement.getBoundingClientRect().right > vw + 2));
  return out.slice(0, 4).map((el) => `${name(el)} (${Math.round(el.getBoundingClientRect().right)}px)`);
};

(async () => {
  const browser = await chromium.launch();
  const findings = [];
  let pages = 0, looked = 0;
  const [email] = RUNS[0];
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 640 } });
    const page = await context.newPage();
    await signIn(page, email);
    for (const path of PAGES) {
      const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 25000 }).catch(() => null);
      if (!res || res.status() >= 400) continue;
      await page.waitForTimeout(200);
      pages++;
      // What ends past the edge is read first, where the page rests, and then a person on a phone swipes sideways; the same
      // gesture is a horizontal wheel here.
      const spill = await page.evaluate(SPILL);
      await page.mouse.move(Math.floor(width / 2), 300);
      await page.mouse.wheel(900, 0);
      await page.waitForTimeout(250);
      const scrolled = await page.evaluate(() => Math.round(window.scrollX));
      looked++;
      const where = `${path} at ${width}px`;
      // CHECK reflow-page-scroll
      if (scrolled > 0) findings.push({ where, why: `the page scrolls sideways (${scrolled}px on a sideways swipe)` });
      // CHECK reflow-content-cut-off
      if (spill.length) findings.push({ where, why: `content ends past the right edge and sits in nothing that scrolls: ${spill.join(", ")}` });
    }
    await context.close();
  }
  await browser.close();

  console.log(`\n${pages} page view(s) read, ${looked} swiped at ${WIDTHS.join(", ")}px`);
  console.log(`\n-- pages that do not reflow (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.where}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- no page scrolls sideways and nothing is cut off at the right edge");
  process.exitCode = findings.length ? 1 : 0;
})();
