// AUDIT-READS: RENDER
// Opens every dialog and popover a page offers at 320 by 640 CSS pixels and checks that each one fits on the screen and
// that every control inside it can be reached.
//
// What goes wrong, and who it fails: a panel set in rem or at a fixed width fits a desktop window and runs out of room on a
// phone. A modal that is wider than the screen cuts off its buttons on the right, and one taller than the screen is centered, so
// its top is above the screen where nothing can scroll to it and its bottom is below it. A person on a phone, or at 400% zoom
// (WCAG 1.4.10: "without loss of information or functionality"), cannot press the control that closes it or saves it.
//
// How it works: for each page it finds the controls that open something (`aria-haspopup`, `aria-controls` with `aria-expanded`,
// `popovertarget`, `commandfor`, and any selector the adapter adds), and for each one loads the page again, clicks it, and reads
// what became visible that was not before: a `dialog` that is open, a `[popover]` that is showing, or an element with the role
// dialog, alertdialog, menu or listbox, and the target of the trigger's `aria-controls`. For each it reports:
//   - a side edge: the panel's box extends past the left or right edge of the viewport;
//   - the top edge: it starts above the top, where a fixed panel cannot be scrolled to;
//   - the bottom edge: it extends below the bottom;
//   - a cut-off control: a button, link or field inside it sits past the panel's own edge with nothing inside the panel that scrolls
//     to it (a panel with a fixed height and `overflow: hidden`).
// Reached means by scrolling: a keyboard moves a box with `overflow: hidden` to a control it focuses, a finger or a pointer cannot, and
// a phone is the case this reads.
// A panel taller than the screen that scrolls inside a box that fits is not reported: its box is inside the screen and the
// controls are reached by scrolling.
//
// What it does not check: a panel that is opened by something other than a click on a control it can name (a keyboard shortcut,
// a timer, a hover), one that needs a value typed first, and what is drawn inside a cross-origin frame. It does not check
// focus, the name or Escape; those are other rules. The size is this system's choice: 640 is not the standard's number.
//
// Reads from an adapter, all optional:
//   OVERLAY_VIEWPORT  () => ({ width, height })  default 320 by 640    also the VIEWPORT env var, "320x640"
//   OVERLAY_TRIGGERS  () => selector             added to the ones above, for an app whose openers carry no ARIA
//   OVERLAY_PAGES     () => paths                default: every target
//   OVERLAY_MAX       () => number               default 20 triggers a page
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const fromEnv = process.env.VIEWPORT && /^\d+x\d+$/.test(process.env.VIEWPORT) ? process.env.VIEWPORT.split("x").map(Number) : null;
const VIEWPORT = fromEnv ? { width: fromEnv[0], height: fromEnv[1] } : adapter.OVERLAY_VIEWPORT ? adapter.OVERLAY_VIEWPORT() : { width: 320, height: 640 };
const EXTRA = adapter.OVERLAY_TRIGGERS ? adapter.OVERLAY_TRIGGERS() : "";
const PAGES = adapter.OVERLAY_PAGES ? adapter.OVERLAY_PAGES() : targets().map((t) => t.path);
const MAX = adapter.OVERLAY_MAX ? adapter.OVERLAY_MAX() : 20;

// Runs in the page. Marks the controls that open something and returns how many there are.
const MARK = ([extra, max]) => {
  const sel = ['[aria-haspopup]:not([aria-haspopup="false"])', '[aria-controls][aria-expanded="false"]', "[popovertarget]", "[commandfor]", extra].filter(Boolean).join(", ");
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !el.closest("[hidden], [inert]");
  };
  const els = [...document.querySelectorAll(sel)].filter(visible).slice(0, max);
  els.forEach((e, i) => e.setAttribute("data-overlay-audit", String(i)));
  return els.length;
};

// Runs in the page. The elements that are open panels right now.
const OPEN = () => {
  const sel = 'dialog, [popover], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';
  return [...document.querySelectorAll(sel)].filter((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width <= 0 || r.height <= 0 || cs.visibility === "hidden" || cs.display === "none") return false;
    if (el.matches("dialog") && !el.open) return false;
    if (el.hasAttribute("popover") && !el.matches(":popover-open")) return false;
    return !el.closest("[hidden], [inert]");
  });
};

// Runs in the page, before the click: remembers what was already open.
const BEFORE = (openSrc) => { window.__overlayBefore = new Set(new Function("return (" + openSrc + ")")()()); };

// Runs in the page, after the click: the panels that opened, and what is wrong with each.
const AFTER = ([i, openSrc]) => {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const open = new Function("return (" + openSrc + ")")();
  const trigger = document.querySelector(`[data-overlay-audit="${i}"]`);
  const roots = open().filter((el) => !window.__overlayBefore.has(el));
  const target = trigger && trigger.getAttribute("aria-controls") && document.getElementById(trigger.getAttribute("aria-controls"));
  if (target && !roots.includes(target) && target.getBoundingClientRect().width > 0 && getComputedStyle(target).visibility !== "hidden" && !window.__overlayBefore.has(target)) roots.push(target);
  const name = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : "");
  const scrollsY = (el) => { const o = getComputedStyle(el).overflowY; return (o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight + 1; };
  const scrollsX = (el) => { const o = getComputedStyle(el).overflowX; return (o === "auto" || o === "scroll") && el.scrollWidth > el.clientWidth + 1; };
  const out = [];
  let controls = 0;
  for (const root of roots.slice(0, 3)) {
    const rb = root.getBoundingClientRect();
    const problems = [];
    // CHECK overlay-fits-side
    if (rb.left < -1 || rb.right > vw + 1) problems.push(`extends past the ${rb.left < -1 ? "left" : "right"} edge (${Math.round(rb.left)} to ${Math.round(rb.right)} of ${vw}px)`);
    // CHECK overlay-fits-top
    if (rb.top < -1) problems.push(`starts ${Math.round(-rb.top)}px above the top of the screen, where nothing can scroll to it`);
    // CHECK overlay-fits-bottom
    if (rb.bottom > vh + 1) problems.push(`extends ${Math.round(rb.bottom - vh)}px below the bottom of the screen (${Math.round(rb.bottom)} of ${vh}px)`);
    // A control past the panel's own edge is reached only if something between it and the panel scrolls.
    const cut = [];
    for (const c of root.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])')) {
      const cb = c.getBoundingClientRect();
      if (cb.width <= 0 || cb.height <= 0 || getComputedStyle(c).visibility === "hidden" || c.closest("[hidden], [inert]")) continue;
      controls++;
      const below = cb.bottom > rb.bottom + 1;
      const right = cb.right > rb.right + 1;
      if (!below && !right) continue;
      let reached = false;
      for (let a = c.parentElement; a; a = a.parentElement) {
        if ((below && scrollsY(a)) || (right && scrollsX(a))) { reached = true; break; }
        if (a === root) break;
      }
      if (!reached) cut.push(c);
    }
    // CHECK overlay-controls-reachable
    if (cut.length) problems.push(`${cut.length} control(s) sit past its edge with nothing inside it that scrolls to them, first ${name(cut[0])} "${(cut[0].textContent || cut[0].getAttribute("aria-label") || "").trim().slice(0, 24)}"`);
    out.push({ what: name(root), problems });
  }
  return { opened: out, controls };
};

(async () => {
  const browser = await chromium.launch();
  const findings = [];
  let pages = 0, overlays = 0, controls = 0;
  const [email] = RUNS[0];
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  await signIn(page, email);
  for (const path of PAGES) {
    const load = async () => {
      const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 25000 }).catch(() => null);
      if (!res || res.status() >= 400) return false;
      await page.waitForTimeout(150);
      return true;
    };
    if (!(await load())) continue;
    pages++;
    const count = await page.evaluate(MARK, [EXTRA, MAX]);
    for (let i = 0; i < count; i++) {
      if (i > 0 && !(await load())) break;
      await page.evaluate(MARK, [EXTRA, MAX]);
      await page.evaluate(BEFORE, OPEN.toString());
      try {
        await page.locator(`[data-overlay-audit="${i}"]`).click({ timeout: 2000 });
      } catch {
        continue;
      }
      await page.waitForTimeout(350);
      const r = await page.evaluate(AFTER, [i, OPEN.toString()]);
      controls += r.controls;
      for (const o of r.opened) {
        overlays++;
        for (const p of o.problems) findings.push({ where: `${path} at ${VIEWPORT.width}x${VIEWPORT.height}`, why: `${o.what} ${p}` });
      }
    }
  }
  await context.close();
  await browser.close();

  console.log(`\n${pages} page view(s) read, ${overlays} overlay(s) opened and ${controls} control(s) in them read at ${VIEWPORT.width}x${VIEWPORT.height}`);
  console.log(`\n-- overlays that do not fit or cannot be used (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.where}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every overlay opened fits on the screen and every control in it can be reached");
  process.exitCode = findings.length ? 1 : 0;
})();
