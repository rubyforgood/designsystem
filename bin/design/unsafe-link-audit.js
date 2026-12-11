// AUDIT-READS: RENDER
/*
 * Unsafe URL schemes in rendered links.
 *
 *   BASE_URL=http://127.0.0.1:3000 node bin/design/unsafe-link-audit.js
 *   ONLY=/organizations node bin/design/unsafe-link-audit.js
 *
 * A URL a user can supply, rendered into a link, is a stored cross-site-scripting vector if its
 * scheme is `javascript:`. Validation at write time is half the defense and cannot be checked from
 * outside; the render is the half that protects a reader (see rule A11Y-019 in spec/accessibility.md),
 * and it is what this checks: the HTML a screen actually produces.
 *
 * What it looks at, on every screen: `a[href]`, `area[href]`, `form[action]`, `[formaction]`, and
 * `iframe[src]`. Each value is resolved the way a browser resolves it (`new URL(value, page)`), so
 * `JaVaScRiPt:`, a leading space, and a tab or newline inside the scheme are all caught, because the
 * URL parser normalizes them before the scheme is read. A URL that merely *contains* the text
 * `javascript:` further along (`https://example.com/javascript:x`) is not a `javascript:` URL and is
 * not reported, and neither is the same text shown to the reader as plain text.
 *
 * What it cannot see: a value that never reaches the page it visits (an admin-only field on a screen
 * this run does not load), and the write-time validation. Both are the manual half of A11Y-019.
 *
 * Exit 0 when nothing is found, 1 when something is.
 */
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const { signIn, targets, visit, RUNS } = require("./targets");

const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const UNSAFE = ["javascript:", "vbscript:", "data:"];

const inspect = (unsafe) => {
  const SELECTOR = "a[href], area[href], form[action], [formaction], iframe[src]";
  const attrFor = (el) => (el.matches("form") ? "action" : el.hasAttribute("formaction") ? "formaction" : el.matches("iframe") ? "src" : "href");
  const found = [];
  for (const el of document.querySelectorAll(SELECTOR)) {
    const attr = attrFor(el);
    const raw = el.getAttribute(attr);
    if (raw === null) continue;
    let proto;
    try { proto = new URL(raw, location.href).protocol.toLowerCase(); } catch { continue; }
    // CHECK unsafe-scheme
    if (unsafe.includes(proto)) found.push(`${el.tagName.toLowerCase()}[${attr}="${raw.replace(/\s+/g, " ").slice(0, 40)}"]`);
  }
  return found;
};

(async () => {
  const browser = await chromium.launch();
  const all = targets().filter((t) => !ONLY || ONLY.includes(t.path));
  const findings = [];
  let checked = 0;

  for (const [email, wants] of RUNS) {
    const mine = all.filter((t) => wants(t.path));
    if (!mine.length) continue;
    const page = await browser.newPage();
    page.on("dialog", (d) => d.accept().catch(() => {}));
    await signIn(page, email).catch(() => {});
    for (const t of mine) {
      const res = await visit(page, t.path).catch(() => null);
      if (!res) continue;
      checked++;
      const found = await page.evaluate(inspect, UNSAFE);
      if (found.length) findings.push({ path: t.path, found });
    }
    await page.close();
  }
  await browser.close();

  console.log(`${checked} screens checked\n`);
  if (!findings.length) { console.log("no unsafe links"); return; }
  const byLink = {};
  for (const { path, found } of findings) for (const f of found) (byLink[f] ||= []).push(path);
  for (const [link, paths] of Object.entries(byLink)) {
    console.log(`== unsafe link: ${link} — ${paths.length} screen(s)`);
    paths.slice(0, 8).forEach((p) => console.log("   " + p));
    if (paths.length > 8) console.log(`   …and ${paths.length - 8} more`);
    console.log("");
  }
  console.log(`${findings.length} screen(s) with findings`);
  process.exit(1);
})();
