// Behavior checks for <rfg-popover>. Each `run` drives the story page from Node with real
// Playwright input and returns [{ name, ok, detail }]. See ../component-behavior-audit.js.
// The interaction contract components/README.md and the story promise: the trigger gets
// aria-expanded/aria-controls kept in step with the panel, focus moves into the panel, Escape
// closes and returns focus to the trigger, an outside click closes without moving focus, the
// closed panel is really hidden, and the open panel stays inside the viewport. axe and the
// keyboard audit only ever see the closed panel.

const snapshot = (page) =>
  page.evaluate(() => {
    const pop = document.querySelector("rfg-popover");
    const trigger = document.querySelector('rfg-button[slot="trigger"]');
    // <rfg-button> moves aria-* attributes onto its inner .control, the element assistive tech
    // actually sees, so read the state from whichever one carries it.
    const aria = trigger.hasAttribute("aria-controls") ? trigger : trigger.querySelector("[aria-controls]") || trigger;
    const panelId = aria.getAttribute("aria-controls");
    const panel = panelId && document.getElementById(panelId);
    const active = document.activeElement;
    const r = panel ? panel.getBoundingClientRect() : null;
    return {
      expanded: aria.getAttribute("aria-expanded"),
      panelFound: !!panel,
      panelShown: !!panel && !panel.hidden && getComputedStyle(panel).display !== "none",
      focusInPanel: !!panel && panel.contains(active),
      focusOnTrigger: trigger.contains(active),
      panelName: panel ? panel.getAttribute("aria-label") || "" : "",
      inertCount: document.querySelectorAll("[inert]").length,
      ariaModal: !!document.querySelector("[aria-modal=true]"),
      active: `${active.tagName.toLowerCase()}${active.className ? "." + active.className : ""}`,
      rect: r && { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) },
      vw: innerWidth,
      vh: innerHeight,
      events: window.__events || [],
    };
  });

async function prepare(page) {
  await page.waitForSelector('rfg-button[slot="trigger"] .control');
  await page.evaluate(() => {
    window.__events = [];
    const pop = document.querySelector("rfg-popover");
    pop.addEventListener("rfg-open", () => window.__events.push("open"));
    pop.addEventListener("rfg-close", () => window.__events.push("close"));
  });
}

const clickTrigger = async (page) => {
  await page.locator('rfg-button[slot="trigger"] .control').click();
  await page.waitForTimeout(100);
};

const run = async (page) => {
  const out = [];
  await prepare(page);
  let s = await snapshot(page);
  // CHECK popover-trigger-state
  out.push({ name: "panel is hidden and aria-expanded is false before opening", ok: !s.panelShown && s.expanded === "false", detail: `shown=${s.panelShown} aria-expanded=${s.expanded}` });

  await clickTrigger(page);
  s = await snapshot(page);
  // CHECK popover-controls
  out.push({ name: "clicking the trigger shows the panel its aria-controls names, with aria-expanded true", ok: s.panelFound && s.panelShown && s.expanded === "true", detail: `found=${s.panelFound} shown=${s.panelShown} aria-expanded=${s.expanded}` });
  // CHECK popover-named
  out.push({ name: "the panel has a name that says what it is, not the generic default", ok: s.panelName !== "" && s.panelName !== "Popover", detail: `aria-label="${s.panelName}"` });
  // CHECK popover-not-modal
  let escaped = false;
  for (let i = 0; i < 12 && !escaped; i++) {
    await page.keyboard.press("Tab");
    escaped = await page.evaluate(() => { const p = document.querySelector(".rfg-popover-panel:not([hidden])"); return !!p && !p.contains(document.activeElement); });
  }
  const live = await snapshot(page);
  out.push({ name: "the page behind an open popover stays live: nothing inert, no aria-modal, Tab can leave the panel", ok: live.inertCount === 0 && !live.ariaModal && escaped, detail: `inert=${live.inertCount} aria-modal=${live.ariaModal} tabLeftPanel=${escaped}` });
  // CHECK popover-focus-in
  out.push({ name: "focus moves into the panel on open", ok: s.focusInPanel, detail: s.active });

  await page.keyboard.press("Escape");
  await page.waitForTimeout(50);
  s = await snapshot(page);
  // CHECK popover-escape
  out.push({ name: "Escape closes the panel and sets aria-expanded false", ok: !s.panelShown && s.expanded === "false", detail: `shown=${s.panelShown} aria-expanded=${s.expanded}` });
  // CHECK popover-escape-focus
  out.push({ name: "Escape returns focus to the trigger", ok: s.focusOnTrigger, detail: s.active });

  await clickTrigger(page);
  await page.mouse.click(s.vw - 5, s.vh - 5);
  await page.waitForTimeout(50);
  s = await snapshot(page);
  // CHECK popover-outside-click
  out.push({ name: "an outside click closes the panel", ok: !s.panelShown && s.expanded === "false", detail: `shown=${s.panelShown} aria-expanded=${s.expanded}` });
  out.push({ name: "rfg-open and rfg-close fire once per open and close", ok: s.events.join(",") === "open,close,open,close", detail: s.events.join(",") || "none" });
  // "An outside click closes without moving focus." A real click can't tell the two apart: the
  // browser moves focus to whatever was clicked after pointerdown, whatever close() did. So send
  // only the pointerdown, which is the event the close listens for, and look at where focus is.
  await clickTrigger(page);
  await page.evaluate(() => document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true })));
  await page.waitForTimeout(50);
  s = await snapshot(page);
  // CHECK popover-outside-focus
  out.push({ name: "an outside pointerdown closes the panel without moving focus to the trigger", ok: !s.panelShown && !s.focusOnTrigger, detail: `shown=${s.panelShown} focusOnTrigger=${s.focusOnTrigger} active=${s.active}` });
  return out;
};

// "Repositions to stay within the viewport": the story puts the trigger at the right edge.
const inViewport = async (page) => {
  await prepare(page);
  await clickTrigger(page);
  const s = await snapshot(page);
  const ok = !!s.rect && s.panelShown && s.rect.left >= 0 && s.rect.right <= s.vw && s.rect.top >= 0 && s.rect.bottom <= s.vh;
  // CHECK popover-in-viewport
  return [{ name: "the open panel stays inside the viewport", ok, detail: s.rect ? `panel ${s.rect.left}-${s.rect.right} x ${s.rect.top}-${s.rect.bottom}, viewport ${s.vw}x${s.vh}` : "no panel" }];
};

// A panel with no label is not given a placeholder name: it has none, and the component says so once.
const unnamed = async (page) => {
  await page.waitForSelector("rfg-popover");
  const warnings = [];
  page.on("console", (m) => m.type() === "warning" && warnings.push(m.text()));
  const r = await page.evaluate(async () => {
    const el = document.createElement("rfg-popover");
    el.innerHTML = '<button slot="trigger">Open</button><p>Content</p>';
    document.body.appendChild(el);
    await el.updateComplete;
    const panel = el.querySelector(".rfg-popover-panel");
    return { name: panel.getAttribute("aria-label") };
  });
  await page.waitForTimeout(100);
  // CHECK popover-no-placeholder
  return [{ name: "an unlabeled popover has no placeholder name and warns in the console", ok: r.name === null && warnings.some((w) => /no label/i.test(w)), detail: `aria-label=${JSON.stringify(r.name)}; warnings=${warnings.length}` }];
};

module.exports = [
  { id: "components-popover--default", tag: "rfg-popover", run },
  { id: "components-popover--default", tag: "rfg-popover", run: unnamed },
  { id: "components-popover--near-viewport-edge", tag: "rfg-popover", run: inViewport },
];
