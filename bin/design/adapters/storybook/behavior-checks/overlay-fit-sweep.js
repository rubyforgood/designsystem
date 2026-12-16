// A sweep, not a component: every story that opens a dialog, popover, menu or listbox, opened at 320 by 640. Rule RSP-009
// (an overlay fits and works at 320 by 640). The portable audit (`bin/design/overlay-fit-audit.js`) does the same to a
// page of an app; this does it to the component layer's own stories, which need no app and no one listing them.
//
// On each story it finds what opens something (`aria-haspopup`, `aria-controls` with a closed `aria-expanded`, and the
// button in a modal story, which opens by script), reloads the story for each one, clicks it, and reads every panel that
// became visible: a box past the left, right, top or bottom of the screen is a finding, and so is a control that sits past
// the panel's own edge with nothing inside the panel that scrolls to it. It looks inside shadow roots, because the modal's
// dialog lives in one.
//
// A disabled story opens nothing by design and is left out. A story of these components that has nothing to open is a failure, so a sweep that looked at nothing does not pass.
//
// Entries are made from the built Storybook's index, so a new story of these components is swept without anyone listing it.
const fs = require("fs");
const path = require("path");
// STORYBOOK_DIR is where the build under test is; the mutant runner builds into its own.
const INDEX = path.join(process.env.STORYBOOK_DIR || path.resolve(__dirname, "../../../../../storybook-static"), "index.json");
const WITH_OVERLAYS = /^components-(modal|popover|menu|date-range-picker|combobox)--/;
const stories = fs.existsSync(INDEX)
  ? Object.values(JSON.parse(fs.readFileSync(INDEX, "utf8")).entries).filter((e) => e.type === "story" && WITH_OVERLAYS.test(e.id) && !/--disabled$/.test(e.id))
  : [];

const SIZE = { width: 320, height: 640 };
const MAX = 6;

const MARK = ([max, modalStory]) => {
  const deepAll = (sel, root = document) => {
    const out = [...root.querySelectorAll(sel)];
    for (const el of root.querySelectorAll("*")) if (el.shadowRoot) out.push(...deepAll(sel, el.shadowRoot));
    return out;
  };
  // A modal opens from a button the story wires by script; the popover family marks its own trigger.
  const sel = ['[aria-haspopup]:not([aria-haspopup="false"])', '[aria-controls][aria-expanded="false"]', modalStory ? "rfg-button" : ""].filter(Boolean).join(", ");
  const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
  const els = deepAll(sel).filter(visible).filter((el) => !el.closest("[hidden]")).slice(0, max);
  els.forEach((e, i) => e.setAttribute("data-overlay-audit", String(i)));
  return els.length;
};

const OPEN_SRC = `() => {
  const deepAll = (sel, root = document) => {
    const out = [...root.querySelectorAll(sel)];
    for (const el of root.querySelectorAll("*")) if (el.shadowRoot) out.push(...deepAll(sel, el.shadowRoot));
    return out;
  };
  return deepAll('dialog, [popover], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]').filter((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width <= 0 || r.height <= 0 || cs.visibility === "hidden" || cs.display === "none") return false;
    if (el.matches("dialog") && !el.open) return false;
    if (el.hasAttribute("popover") && !el.matches(":popover-open")) return false;
    return !el.closest("[hidden]");
  });
}`;

const BEFORE = (src) => { window.__overlayBefore = new Set(new Function("return (" + src + ")")()()); };

const AFTER = (src) => {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const roots = new Function("return (" + src + ")")()().filter((el) => !window.__overlayBefore.has(el));
  const name = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : "");
  const scrollsY = (el) => { const o = getComputedStyle(el).overflowY; return (o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight + 1; };
  const scrollsX = (el) => { const o = getComputedStyle(el).overflowX; return (o === "auto" || o === "scroll") && el.scrollWidth > el.clientWidth + 1; };
  // Up through shadow roots as well as elements, because a control in a shadow root has no parentElement past its root.
  const up = (n) => (n.parentElement || (n.getRootNode() instanceof ShadowRoot ? n.getRootNode().host : null));
  const out = [];
  for (const root of roots.slice(0, 3)) {
    const rb = root.getBoundingClientRect();
    const problems = [];
    if (rb.left < -1 || rb.right > vw + 1) problems.push(`extends past the ${rb.left < -1 ? "left" : "right"} edge (${Math.round(rb.left)} to ${Math.round(rb.right)} of ${vw}px)`);
    if (rb.top < -1) problems.push(`starts ${Math.round(-rb.top)}px above the top of the screen`);
    if (rb.bottom > vh + 1) problems.push(`extends ${Math.round(rb.bottom - vh)}px below the bottom of the screen`);
    // Its children, what is slotted into it, and what is in any shadow root below it.
    // A component's panel reflows rather than scrolling sideways, so a panel that scrolls sideways is wider than the screen's room.
    if (scrollsX(root)) problems.push("scrolls sideways: its content is wider than the screen");
    const walk = (node, acc) => {
      for (const c of node.children) {
        acc.push(c);
        walk(c, acc);
        if (c.shadowRoot) walk(c.shadowRoot, acc);
        if (c.tagName === "SLOT") for (const a of c.assignedElements({ flatten: true })) { acc.push(a); walk(a, acc); }
      }
      return acc;
    };
    const all = walk(root.shadowRoot || root, []);
    const cut = [];
    for (const c of all.filter((el) => el.matches('button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])'))) {
      const cb = c.getBoundingClientRect();
      if (cb.width <= 0 || cb.height <= 0 || getComputedStyle(c).visibility === "hidden") continue;
      const below = cb.bottom > rb.bottom + 1;
      const right = cb.right > rb.right + 1;
      if (!below && !right) continue;
      let reached = false;
      for (let a = up(c); a; a = up(a)) {
        if ((below && scrollsY(a)) || (right && scrollsX(a))) { reached = true; break; }
        if (a === root) break;
      }
      if (!reached) cut.push(c);
    }
    if (cut.length) problems.push(`${cut.length} control(s) sit past its edge with nothing that scrolls to them, first ${name(cut[0])}`);
    out.push({ what: name(root), problems });
  }
  return out;
};

const run = async (page) => {
  const original = page.viewportSize();
  const modalStory = /components-modal--/.test(page.url());
  const problems = [];
  let opened = 0;
  let triggers = 0;
  try {
    await page.setViewportSize(SIZE);
    await page.waitForTimeout(300);
    const wait = () => page.waitForSelector("#storybook-root > *", { timeout: 10000 });
    triggers = await page.evaluate(MARK, [MAX, modalStory]);
    for (let i = 0; i < triggers; i++) {
      if (i > 0) { await page.reload(); await wait(); await page.waitForTimeout(300); await page.evaluate(MARK, [MAX, modalStory]); }
      await page.evaluate(BEFORE, OPEN_SRC);
      try {
        await page.locator(`[data-overlay-audit="${i}"]`).first().click({ timeout: 2000 });
      } catch {
        continue;
      }
      await page.waitForTimeout(400);
      const r = await page.evaluate(AFTER, OPEN_SRC);
      for (const o of r) {
        opened++;
        for (const p of o.problems) problems.push(`${o.what} ${p}`);
      }
    }
  } finally {
    await page.setViewportSize(original);
  }
  // CHECK overlay-fits-screen
  return [{
    name: "every overlay opens inside a 320 by 640 screen with its controls reachable",
    ok: opened > 0 && problems.length === 0,
    detail: problems.length ? problems.join("; ") : opened ? `${opened} overlay(s) opened from ${triggers} trigger(s)` : `nothing opened from ${triggers} trigger(s)`,
  }];
};

module.exports = stories.map((s) => ({ id: s.id, tag: null, run }));
