// Behavior checks for <rfg-tabs> / <rfg-tab-panel>. `run` drives the story with real key presses
// and clicks from Node (Playwright) and returns [{ name, ok, detail }]. See
// ../component-behavior-audit.js. components/README.md promises the WAI-ARIA APG tabs pattern with
// automatic activation: arrow keys move and select (wrapping), Home/End jump, a roving tabindex,
// and only the selected panel shown.

// Snapshot of the widget's state, taken in the page.
const state = () => {
  const host = document.querySelector("rfg-tabs");
  const tabs = [...host.querySelectorAll('[role="tab"]')];
  const panels = [...host.querySelectorAll("rfg-tab-panel")];
  return {
    selected: tabs.map((t) => t.getAttribute("aria-selected") === "true"),
    tabindex: tabs.map((t) => t.getAttribute("tabindex")),
    focused: tabs.indexOf(document.activeElement),
    // What a user actually sees: a panel counts as shown only if it renders a box.
    shown: panels.map((p) => getComputedStyle(p).display !== "none" && p.getClientRects().length > 0),
    pairs: tabs.map((t, i) => {
      const p = document.getElementById(t.getAttribute("aria-controls"));
      return !!p && p === panels[i] && p.getAttribute("aria-labelledby") === t.id;
    }),
    count: tabs.length,
  };
};

// Selection, focus, roving tabindex and the visible panel all agree on index `i`.
const agrees = (s, i, wantFocus = true) =>
  s.selected.every((v, j) => v === (j === i)) &&
  s.tabindex.every((v, j) => v === (j === i ? "0" : "-1")) &&
  s.shown.every((v, j) => v === (j === i)) &&
  (!wantFocus || s.focused === i);

const show = (s) => `selected=${s.selected.indexOf(true)} focus=${s.focused} shown=${s.shown.map(Number).join("")} tabindex=${s.tabindex.join(",")}`;

const run = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-tabs").updateComplete);
  const out = [];
  let s = await page.evaluate(state);
  if (s.count < 3) return [{ name: "story has at least three tabs", ok: false, detail: String(s.count) }];
  const last = s.count - 1;
  out.push({ name: "first tab starts selected, with only its panel shown", ok: agrees(s, 0, false), detail: show(s) });
  // CHECK tab-semantics
  out.push({ name: "each tab's aria-controls names its own panel, which is labeled by it", ok: s.pairs.every(Boolean), detail: s.pairs.map(Number).join("") });

  await page.locator('rfg-tabs [role="tab"]').first().focus();
  await page.keyboard.press("ArrowRight");
  s = await page.evaluate(state);
  // CHECK tab-keys
  out.push({ name: "ArrowRight selects, focuses and shows the next tab", ok: agrees(s, 1), detail: show(s) });

  await page.keyboard.press("Home");
  s = await page.evaluate(state);
  out.push({ name: "Home selects the first tab", ok: agrees(s, 0), detail: show(s) });

  await page.keyboard.press("ArrowLeft");
  s = await page.evaluate(state);
  out.push({ name: "ArrowLeft on the first tab wraps to the last", ok: agrees(s, last), detail: show(s) });

  await page.keyboard.press("Home");
  await page.keyboard.press("End");
  s = await page.evaluate(state);
  out.push({ name: "End selects the last tab", ok: agrees(s, last), detail: show(s) });

  await page.locator('rfg-tabs [role="tab"]').nth(1).click();
  s = await page.evaluate(state);
  out.push({ name: "clicking a tab selects it and shows its panel", ok: agrees(s, 1), detail: show(s) });

  // The strip does not move: selecting each tab leaves the tablist's position and size unchanged.
  const strip = () => page.evaluate(() => {
    const r = document.querySelector("rfg-tabs .tablist").getBoundingClientRect();
    return [Math.round(r.top + window.scrollY), Math.round(r.height)].join(",");
  });
  const seen = new Set();
  for (let i = 0; i < s.count; i++) {
    await page.locator('rfg-tabs [role="tab"]').nth(i).click();
    seen.add(await strip());
  }
  // CHECK strip-stays-put
  out.push({ name: "the tab strip keeps its position and height on every tab", ok: seen.size === 1, detail: [...seen].join(" | ") });
  return out;
};

// A disabled tab (CMP-103): it stays reachable with the arrow keys, is never selected by them or by a click, and is
// drawn disabled, like a disabled button. The Authoring Practices list tabs among the controls that stay focusable.
const runDisabled = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-tabs").updateComplete);
  const snap = () => page.evaluate(() => {
    const tabs = [...document.querySelectorAll("rfg-tabs [role=tab]")];
    return {
      selected: tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"),
      focused: tabs.findIndex((t) => t === document.activeElement),
      disabled: tabs.map((t) => t.getAttribute("aria-disabled") === "true"),
      nativeDisabled: tabs.map((t) => t.disabled),
      panels: [...document.querySelectorAll("rfg-tab-panel")].map((p) => !p.hidden),
    };
  });
  const out = [];
  const d = (await snap()).disabled.indexOf(true);
  if (d < 0) return [{ name: "story has a disabled tab", ok: false, detail: "none" }];
  await page.locator("rfg-tabs [role=tab]").first().focus();
  // Arrow to the disabled tab, from the tab before it.
  for (let i = 0; i < d; i++) await page.keyboard.press("ArrowRight");
  const onDisabled = await snap();
  const selectedBefore = onDisabled.selected;
  await page.locator("rfg-tabs [role=tab]").nth(d).click({ force: true });
  const afterClick = await snap();
  // CHECK tab-disabled-inert
  out.push({
    name: "a disabled tab can be reached with the arrow keys, but neither an arrow key nor a click selects it or shows its panel",
    ok: onDisabled.focused === d && !onDisabled.nativeDisabled[d] && onDisabled.selected !== d && afterClick.selected === selectedBefore && afterClick.selected !== d && !afterClick.panels[d],
    detail: `focus on tab ${onDisabled.focused} of disabled ${d}, selected ${onDisabled.selected} then ${afterClick.selected}, native disabled=${onDisabled.nativeDisabled[d]}`,
  });
  const look = await page.evaluate((d) => {
    const tabs = [...document.querySelectorAll("rfg-tabs [role=tab]")];
    const off = tabs[d], on = tabs.find((t, i) => i !== d && t.getAttribute("aria-selected") !== "true" && t.getAttribute("aria-disabled") !== "true");
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const s = getComputedStyle(off), e = getComputedStyle(on);
    const fill = rgba(s.backgroundColor), label = rgba(s.color);
    const a = lum(fill), b = lum(label);
    let opacity = 1; for (let n = off; n; n = n.parentElement) opacity *= parseFloat(getComputedStyle(n).opacity);
    return { fill: s.backgroundColor, fillAlpha: fill[3], enabledFill: e.backgroundColor, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), cursor: s.cursor, opacity };
  }, d);
  // Hover must not change it (a disabled control has no hover look).
  await page.locator("rfg-tabs [role=tab]").nth(d).hover();
  await page.waitForTimeout(100);
  const hovered = await page.evaluate((d) => { const s = getComputedStyle(document.querySelectorAll("rfg-tabs [role=tab]")[d]); return { fill: s.backgroundColor, color: s.color }; }, d);
  const restColor = await page.evaluate((d) => getComputedStyle(document.querySelectorAll("rfg-tabs [role=tab]")[d]).color, d);
  // CHECK tab-disabled-look
  out.push({
    name: "a disabled tab is drawn disabled: an opaque neutral fill an enabled tab lacks, a label 3:1 or better against it, a not-allowed cursor, no fade and no hover change",
    ok: look.fillAlpha === 255 && look.fill !== look.enabledFill && look.ratio >= 3 && look.cursor === "not-allowed" && look.opacity === 1 && hovered.fill === look.fill && hovered.color === restColor,
    detail: `fill ${look.fill} (enabled ${look.enabledFill}), label ${look.ratio.toFixed(2)}:1, cursor ${look.cursor}, opacity ${look.opacity}, hover ${hovered.fill === look.fill && hovered.color === restColor ? "unchanged" : "changed"}`,
  });
  return out;
};

// The tab strip comes before the panels, in the document and on the screen. It came after them, so the selected panel's
// content was drawn above its own tabs and read before them, until 2026-12 (found by looking at a 320px screenshot).
const runOrder = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-tabs").updateComplete);
  const r = await page.evaluate(() => {
    const host = document.querySelector("rfg-tabs");
    const strip = host.querySelector(".tablist");
    const panels = [...host.querySelectorAll("rfg-tab-panel")];
    const shown = panels.find((p) => !p.hidden);
    return {
      domFirst: panels.every((p) => !!(strip.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING)),
      stripBottom: strip.getBoundingClientRect().bottom,
      panelTop: shown ? shown.getBoundingClientRect().top : null,
    };
  });
  // CHECK tab-strip-first
  return [{
    name: "the tab strip comes before the panels in the document, and the shown panel is drawn below it",
    ok: r.domFirst && r.panelTop !== null && r.panelTop >= r.stripBottom - 1,
    detail: `strip first in DOM=${r.domFirst}, strip bottom ${Math.round(r.stripBottom)}px, panel top ${r.panelTop === null ? "none" : Math.round(r.panelTop) + "px"}`,
  }];
};

module.exports = [
  { id: "components-tabs-panel--default", tag: "rfg-tabs", run },
  { id: "components-tabs-panel--default", tag: "rfg-tabs", run: runOrder },
  { id: "components-tabs-panel--with-a-disabled-tab", tag: "rfg-tabs", run: runOrder },
  { id: "components-tabs-panel--with-a-disabled-tab", tag: "rfg-tabs", run: runDisabled },
];
