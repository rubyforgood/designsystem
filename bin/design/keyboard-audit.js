// AUDIT-READS: RENDER
/*
 * Keyboard navigation, on every screen.
 *
 *   BASE_URL=http://127.0.0.1:3000 pw bin/design/keyboard-audit.js
 *   ONLY=/items pw bin/design/keyboard-audit.js
 *
 * axe finds a great deal but it is a static analysis of one rendered state: it cannot tell you
 * that tabbing walks into an off-canvas drawer, or that a control only responds to a mouse. Those
 * are what this checks, per screen:
 *
 *   2.4.3 Focus order         no positive tabindex, and nothing focusable that is off screen
 *   2.1.1 Keyboard            nothing responds to a click without being reachable (direct listeners
 *                             and onclick only; a delegated handler is invisible to it)
 *
 * It does not walk the tab order, so it does not check 2.1.2 No keyboard trap, 2.4.7 Focus visible
 * or 3.2.1 On focus. The header used to list those, and a `walk()` function that was meant to, but
 * nothing ever called it; both were removed rather than left to read as coverage.
 */
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const { execSync } = require("child_process");
const { signIn, targets, BASE, RUNS, PRIMARY, SECONDARY } = require("./targets");

const PASSWORD = process.env.SEED_PASSWORD || "password!";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
// CHECK viewport-width
const WIDTH = Number(process.env.WIDTH || 1280);
const VIEWPORT = { width: WIDTH, height: 900 };

// Targets come from the seam, which regenerates the list when it is older than the routes
// file *or* the generator. Reading /tmp/targets.json directly meant a stale list silently, or
// ENOENT on a machine that had never run another audit.
const TARGETS = targets().filter((t) => !ONLY || ONLY.includes(t.path));


// Records every element that is given a `click` listener, whatever framework added it. It has to be
// installed before any page script runs (`addInitScript`), because a listener added earlier cannot be
// seen afterwards. This is what makes the click-only check work on any stack: it does not depend on
// Stimulus's `data-action` attribute. What it cannot see is a handler *delegated* from an ancestor (a
// listener on `document` or a root that inspects `event.target`), which is invisible by construction.
const RECORD_CLICK_LISTENERS = () => {
  const seen = (window.__clickTargets = new Set());
  const original = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, ...rest) {
    if (type === "click" && this instanceof Element) seen.add(this);
    return original.call(this, type, ...rest);
  };
};

const inspect = () => {
  const FOCUSABLE = "a[href], button, input:not([type=hidden]), select, textarea, [tabindex], " +
                    "[contenteditable=true], summary, details";
  const inProfiler = (el) => !!el.closest(".profiler-results, #rack-mini-profiler");
  // `inert` removes a whole subtree from the tab order and the accessibility tree, so nothing
  // inside one is focusable however it looks. That is how the off-canvas drawer is taken out of
  // the tab order when it is closed.
  const focusable = [...document.querySelectorAll(FOCUSABLE)]
    .filter((el) => !inProfiler(el) && !el.disabled && el.getAttribute("tabindex") !== "-1")
    // CHECK inert-aware
    .filter((el) => !el.closest("[inert]"));

  // A positive tabindex takes an element out of document order and puts it in front of
  // everything that has none. It is almost always a mistake and it is never necessary.
  // CHECK positive-tabindex
  const positiveTabindex = focusable
    .filter((el) => Number(el.getAttribute("tabindex")) > 0)
    .map((el) => `${el.tagName.toLowerCase()}[tabindex=${el.getAttribute("tabindex")}]`);

  // Focusable but not visible. The classic is an off-canvas drawer: translated out of sight with
  // a transform, so it is still in the tab order and tabbing walks into controls nobody can see.
  // `hidden`, `display:none` and `visibility:hidden` all remove an element properly; a transform
  // does not, and neither does clipping it behind an ancestor's overflow.
  // CHECK offscreen-focusable
  const offscreen = focusable.filter((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return false;          // genuinely collapsed, and not reachable
    if (getComputedStyle(el).visibility === "hidden") return false;
    // Entirely outside the viewport on the horizontal axis, and not merely scrolled past.
    return r.right <= 0 || r.left >= window.innerWidth + document.documentElement.scrollWidth;
  }).map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || "").trim().slice(0, 22)}"`);

  // Something that responds to a click but cannot be focused or activated from a keyboard.
  // A scrim or backdrop is decoration that happens to be clickable: it is aria-hidden, it has no
  // name, and the thing it does -- close the overlay -- is also on Escape and on a real close
  // button. Requiring it to be focusable would put an unnamed stop in the tab order.
  const clickTargets = () => {
    const set = new Set(document.querySelectorAll("[data-action*='click->']"));
    for (const el of window.__clickTargets || []) if (el.isConnected) set.add(el);
    for (const el of document.querySelectorAll("*")) if (typeof el.onclick === "function") set.add(el);
    return [...set];
  };
  // CHECK mouse-only
  const mouseOnly = clickTargets()
    .filter((el) => !inProfiler(el))
    .filter((el) => el.getAttribute("aria-hidden") !== "true")
    .filter((el) => {
      const tag = el.tagName.toLowerCase();
      // Native controls and the document itself: a click listener on <body> is delegation, and a
      // <label> activates its control with the keyboard natively.
      if (["a", "button", "input", "select", "textarea", "summary", "label", "option", "html", "body"].includes(tag)) return false;
      // A <dialog>'s own click handler is backdrop dismissal -- a click landing on the element
      // itself rather than on anything inside it. The keyboard equivalent is Escape, which the
      // browser provides for a modal dialog and which overlay-audit checks on every one.
      if (tag === "dialog") return false;
      if (el.getAttribute("tabindex") !== null) return false;
      const role = el.getAttribute("role");
      if (role === "button" || role === "link") return false;
      // An item of a composite widget (a listbox option, a menu item, a tab) is operated through its
      // container: focus stays on the input or the list, and arrow keys and Enter act on the item
      // (aria-activedescendant, roving focus). Its click listener is the mouse path to the same action.
      // CHECK composite-item
      if (["option", "menuitem", "menuitemcheckbox", "menuitemradio", "tab", "treeitem"].includes(role)) return false;
      // An element that holds a control the keyboard can reach is delegation: Enter or Space on the
      // control produces a click that bubbles to this listener. Nothing mouse-only is left to find.
      // Looked up from the element itself rather than from `focusable`, because that list is built
      // from `document` and cannot see into a shadow root; an element rendered inside one would
      // otherwise be reported with the real button it wraps sitting right there.
      // CHECK wrapped-control
      if ([...el.querySelectorAll(FOCUSABLE)].some((f) => !f.disabled && f.getAttribute("tabindex") !== "-1" && !f.closest("[inert]"))) return false;
      return true;
    })
    .map((el) => `${el.tagName.toLowerCase()}.${(el.className || "").toString().trim().split(/\s+/)[0]}`);

  return {
    focusableCount: focusable.length,
    positiveTabindex: [...new Set(positiveTabindex)].slice(0, 3),
    offscreen: [...new Set(offscreen)].slice(0, 3),
    offscreenCount: offscreen.length,
    mouseOnly: [...new Set(mouseOnly)].slice(0, 3),
  };
};

const roleFor = (c) => (c.startsWith("partners/") ? "partner" : c.startsWith("admin") ? "super" : "bank");

(async () => {
  const browser = await chromium.launch();
  // Derived from the seam's RUNS, not hardcoded -- see targets.js. Matches predicates rather
  // than trusting RUNS' order, so it stays correct if the seam's role list is ever reordered.
  const users = Object.fromEntries(
    RUNS.map(([email, p]) => [p === PRIMARY ? "bank" : p === SECONDARY ? "partner" : "super", email])
  );
  const findings = [];
  let checked = 0;

  for (const [role, email] of Object.entries(users)) {
    // Mobile as well as desktop. Below lg the sidebar is an off-canvas drawer, and a drawer
    // moved out of sight with a transform is still in the tab order unless something says
    // otherwise -- which is exactly the bug this check exists for, and it is invisible at 1280.
    let page = await browser.newPage({ viewport: VIEWPORT });
    await page.addInitScript(RECORD_CLICK_LISTENERS);
    page.on("dialog", (d) => d.accept().catch(() => {}));
    await signIn(page, email).catch(() => {});
    for (const t of TARGETS) {
      if (roleFor(t.controller) !== role) continue;
      try {
        const r = await page.goto(BASE + t.path, { waitUntil: "domcontentloaded", timeout: 40000 });
        const landed = new URL(page.url());
        // Compares against pathname + search, not pathname alone: a target whose own addressing
        // scheme is query-string-based (e.g. Storybook's `/iframe.html?id=...`, see
        // bin/design/adapters/storybook/targets.js) landed correctly but always failed this check
        // when it only compared pathname, silently auditing 0 screens rather than reporting an
        // error -- found by actually pointing this at a third adapter, not assumed.
        if (r.status() >= 400 || landed.pathname + landed.search !== t.path) continue;
      } catch {
        try { await page.close(); } catch {}
        page = await browser.newPage({ viewport: VIEWPORT });
        await page.addInitScript(RECORD_CLICK_LISTENERS);
        page.on("dialog", (d) => d.accept().catch(() => {}));
        await signIn(page, email).catch(() => {});
        continue;
      }
      await page.waitForTimeout(200);
      checked++;
      const m = await page.evaluate(inspect);
      const problems = [];
      if (m.positiveTabindex.length) problems.push("positive tabindex: " + m.positiveTabindex.join(", "));
      if (m.offscreenCount) problems.push(`${m.offscreenCount} focusable off screen: ${m.offscreen.join(", ")}`);
      if (m.mouseOnly.length) problems.push("click handler on a non-focusable element: " + m.mouseOnly.join(", "));
      if (problems.length) findings.push({ path: t.path, problems });
    }
    await page.close();
  }

  console.log(`${checked} screens checked at ${WIDTH}px\n`);
  if (!findings.length) { console.log("no keyboard findings"); await browser.close(); return; }
  const byProblem = {};
  for (const { path, problems } of findings) for (const p of problems) (byProblem[p] ||= []).push(path);
  for (const [p, paths] of Object.entries(byProblem).sort((a, b) => b[1].length - a[1].length)) {
    console.log(`== ${p} — ${paths.length} screen(s)`);
    paths.slice(0, 8).forEach((x) => console.log("   " + x));
    if (paths.length > 8) console.log(`   …and ${paths.length - 8} more`);
    console.log("");
  }
  console.log(`${findings.length} screen(s) with findings`);
  await browser.close();
})();
