// AUDIT-READS: RENDER
// Measures every control on every page against WCAG 2.5.8 Target Size (Minimum): 24 by 24 CSS pixels, with the exceptions applied.
//
// What goes wrong, and who it fails: a person with a tremor, a large finger or a phone held one-handed who taps the control
// next to the one they meant, because the two are 16 pixels wide and touching. A blunt check that ignores the criterion's
// exceptions reports a link in a sentence and a checkbox with a large label as defects, and an audit that cries wolf gets
// ignored, so the exceptions are part of the measure and not an optional extra.
//
// The exceptions it applies:
//   Inline    a target inside a sentence or list item is sized by its line box (it is skipped).
//   Spacing   an undersized target passes if a 24px circle centered on it reaches no other target's box and no other
//             undersized target's circle.
//   Label     a control and its <label> are one target, so a 16px checkbox beside a 50px label is a 50px target.
// The exceptions it does not apply: an equivalent control elsewhere on the page, a control sized by the browser (a native
// checkbox left unstyled is judged at its drawn size, which can be flagged), and one where the size is essential.
//
// Reads from an adapter, all optional:
//   TARGET_WIDTHS  () => widths   default [1280, 375]
//   TARGET_PAGES   () => paths    default: every target
//   TARGET_SKIP    a selector for controls a widget replaces (the original control is a 1px box beside the drawn one)
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : adapter.TARGET_WIDTHS ? adapter.TARGET_WIDTHS() : [1280, 375];
const PAGES = adapter.TARGET_PAGES ? adapter.TARGET_PAGES() : targets().map((t) => t.path);
const SKIP = adapter.TARGET_SKIP || null;

const MEASURE = ({ skip }) => {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && cs.opacity !== "0";
  };
  const targetRect = (el) => {
    let r = el.getBoundingClientRect();
    // Exception: label
    for (const l of el.labels || []) {
      const lr = l.getBoundingClientRect();
      if (!lr.width || !lr.height) continue;
      r = { left: Math.min(r.left, lr.left), top: Math.min(r.top, lr.top), right: Math.max(r.right, lr.right), bottom: Math.max(r.bottom, lr.bottom) };
    }
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.right - r.left, height: r.bottom - r.top };
  };
  const all = [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=button], [tabindex]:not([tabindex='-1'])")]
    .filter(visible)
    .filter((el) => !(skip && el.matches(skip)))
    .map((el) => ({ el, r: targetRect(el) }));
  // Exception: inline
  const undersized = all.filter(({ el }) => !el.closest("p, li")).filter(({ r }) => r.width < 24 || r.height < 24);
  const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const circleHitsBox = (c, r) => {
    const nx = Math.max(r.left, Math.min(c.x, r.right));
    const ny = Math.max(r.top, Math.min(c.y, r.bottom));
    return Math.hypot(c.x - nx, c.y - ny) < 12;
  };
  // A target's own ancestor is not a neighboring target: its box necessarily meets the circle.
  const separate = (a, b) => a !== b && !a.contains(b) && !b.contains(a);
  // Exception: spacing
  const small = undersized.filter((t) => {
    const c = center(t.r);
    return all.some((o) => separate(o.el, t.el) && circleHitsBox(c, o.r)) || undersized.some((o) => separate(o.el, t.el) && Math.hypot(c.x - center(o.r).x, c.y - center(o.r).y) < 24);
  });
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""} "${(el.innerText || el.getAttribute("aria-label") || el.value || "").trim().slice(0, 18)}"`;
  return { measured: all.length, small: small.map(({ el, r }) => `${name(el)} ${Math.round(r.width)}x${Math.round(r.height)}`) };
};

(async () => {
  const browser = await chromium.launch();
  const findings = [];
  let views = 0, measured = 0;
  const [email] = RUNS[0];
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await signIn(page, email);
    for (const path of PAGES) {
      const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 25000 }).catch(() => null);
      if (!res || res.status() >= 400) continue;
      await page.waitForTimeout(200);
      views++;
      const r = await page.evaluate(MEASURE, { skip: SKIP });
      measured += r.measured;
      // CHECK target-size-minimum
      if (r.small.length) findings.push({ where: `${path} at ${width}px`, why: `${r.small.length} target(s) under 24x24 with no room around them: ${r.small.slice(0, 3).join(", ")}${r.small.length > 3 ? ", ..." : ""}` });
    }
    await context.close();
  }
  await browser.close();

  console.log(`\n${views} page view(s) read, ${measured} target(s) measured at ${WIDTHS.join(", ")}px`);
  console.log(`\n-- targets that are too small (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.where}\n      ${f.why}`);
  if (!findings.length) console.log(measured ? "  none -- every target is 24x24 or has the room the criterion allows" : "  none -- but no target was found on any page, so nothing was examined");
  process.exitCode = findings.length ? 1 : 0;
})();
