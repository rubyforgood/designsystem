// AUDIT-READS: RENDER
// Reads every page at 740 by 360 CSS pixels, a phone held sideways, and adds up how much of the height the fixed and sticky
// chrome covers.
//
// What goes wrong, and who it fails: a header, a toolbar and a sticky bar that are fine on a 900 pixel screen leave a few
// lines of content on a 360 pixel one. The person has to scroll to read anything, with the chrome sitting over the lines they
// are reading, and anyone who magnifies the page has the same loss. WCAG 1.4.10 asks that content which scrolls sideways
// work at a height of 256 CSS pixels; this reads a taller short viewport and a plain share of it, which is this system's choice.
//
// How it works: it sets the viewport, loads the page, and takes every element whose `position` is fixed or sticky and that is
// drawn over the viewport. The heights are unioned as vertical bands, not summed, so a toolbar that overlaps the header
// is not counted twice. A sticky element with `top` and `bottom` both `auto` is pinned to a side and its band scrolls away
// with the content (a frozen actions column), so it covers no strip of the height and is not counted; an element drawn
// off the screen (a navigation drawer slid out of view) covers nothing and is not counted either.
//
// What it does not check: that the page's own content can be read past the chrome (a heading hidden under a bar), and chrome
// a script adds after the page is at rest. Third-party widgets that sit above the page (a chat badge, a consent banner) are
// the app's to name in CHROME_IGNORE, or they are counted.
//
// Reads from an adapter, all optional:
//   SHORT_VIEWPORT      () => ({ width, height })   default 740 by 360     also the SHORT env var, "740x360"
//   SHORT_CHROME_SHARE  () => number                default 0.5            also the SHARE env var, "0.4"
//   CHROME_IGNORE       () => selector              default none           elements the app does not own
//   SHORT_PAGES         () => paths                 default: every target
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const fromEnv = process.env.SHORT && /^\d+x\d+$/.test(process.env.SHORT) ? process.env.SHORT.split("x").map(Number) : null;
const VIEWPORT = fromEnv ? { width: fromEnv[0], height: fromEnv[1] } : adapter.SHORT_VIEWPORT ? adapter.SHORT_VIEWPORT() : { width: 740, height: 360 };
const SHARE = process.env.SHARE ? Number(process.env.SHARE) : adapter.SHORT_CHROME_SHARE ? adapter.SHORT_CHROME_SHARE() : 0.5;
const IGNORE = adapter.CHROME_IGNORE ? adapter.CHROME_IGNORE() : "";
const PAGES = adapter.SHORT_PAGES ? adapter.SHORT_PAGES() : targets().map((t) => t.path);

// Runs in the page. Returns the height the chrome covers, the viewport height, and how many elements it counted.
const PROBE = (ignore) => {
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const counted = [...document.querySelectorAll("body *")].filter((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" && cs.position !== "sticky") return false;
    if (ignore && el.closest(ignore)) return false;
    // Pinned to a side, not down the screen: its band scrolls away with the content.
    if (cs.position === "sticky" && cs.top === "auto" && cs.bottom === "auto") return false;
    const r = el.getBoundingClientRect();
    // Over the content, and not slid out of view.
    return r.height > 0 && r.width > 0 && r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh;
  });
  const bands = counted
    .map((el) => { const r = el.getBoundingClientRect(); return [Math.max(0, r.top), Math.min(vh, r.bottom)]; })
    .sort((a, b) => a[0] - b[0]);
  let covered = 0, cursor = 0;
  for (const [top, bottom] of bands) {
    if (bottom <= cursor) continue;
    covered += bottom - Math.max(top, cursor);
    cursor = Math.max(cursor, bottom);
  }
  return { covered: Math.round(covered), vh, counted: counted.length };
};

(async () => {
  const browser = await chromium.launch();
  const findings = [];
  let pages = 0, counted = 0;
  const [email] = RUNS[0];
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  await signIn(page, email);
  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    // A drawer slides out of view over a few hundred milliseconds; measured mid-slide it is a full-height element on screen.
    await page.waitForTimeout(450);
    pages++;
    const r = await page.evaluate(PROBE, IGNORE);
    counted += r.counted;
    // CHECK short-viewport-chrome
    if (r.covered > r.vh * SHARE) findings.push({ where: `${path} at ${VIEWPORT.width}x${VIEWPORT.height}`, why: `fixed and sticky chrome covers ${r.covered}px of a ${r.vh}px viewport (more than ${Math.round(SHARE * 100)}%)` });
  }
  await context.close();
  await browser.close();

  console.log(`\n${pages} page view(s) read, ${counted} fixed or sticky element(s) counted at ${VIEWPORT.width}x${VIEWPORT.height}`);
  console.log(`\n-- chrome that leaves too little of a short viewport (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.where}\n      ${f.why}`);
  if (!findings.length) console.log(`  none -- fixed and sticky chrome covers at most ${Math.round(SHARE * 100)}% of the height on every page`);
  process.exitCode = findings.length ? 1 : 0;
})();
