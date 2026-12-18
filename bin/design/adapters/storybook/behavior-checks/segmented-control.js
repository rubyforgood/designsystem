// Behavior checks for <rfg-segmented-control>. `run` drives the story with real clicks and key
// presses from Node (Playwright) and returns [{ name, ok, detail }]. See
// ../component-behavior-audit.js. components/README.md promises a radio group (role=radiogroup,
// role=radio and aria-checked, a roving tabindex, arrow keys), `value` defaulting to the first segment, and an `rfg-change`
// event with `{ value }` when the selection changes.

const state = () => {
  const host = document.querySelector("rfg-segmented-control");
  const buttons = [...host.querySelectorAll("button")];
  const probe = document.createElement("span");
  probe.style.backgroundColor = "var(--color-neutral-100)";
  document.body.append(probe);
  const pressedBg = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return {
    value: host.value,
    attr: host.getAttribute("value"),
    checked: buttons.map((b) => b.getAttribute("aria-checked")),
    roles: buttons.map((b) => b.getAttribute("role")),
    tabindex: buttons.map((b) => b.getAttribute("tabindex")),
    group: (() => { const g = host.querySelector("[role=radiogroup]"); return g ? { label: g.getAttribute("aria-label") } : null; })(),
    focused: buttons.findIndex((b) => b === document.activeElement),
    values: buttons.map((b) => b.getAttribute("value")),
    // Only the pressed segment should carry the pressed fill.
    filled: buttons.map((b) => getComputedStyle(b).backgroundColor === pressedBg),
    types: buttons.map((b) => b.type),
    events: (window.__rfgChanges || []).slice(),
  };
};

// aria-checked, the visible fill and `value` all agree on exactly one segment.
const agrees = (s, value) =>
  s.value === value &&
  s.attr === value &&
  s.values.every((v, i) => s.checked[i] === String(v === value) && s.filled[i] === (v === value));

const show = (s) => `value=${s.value} attr=${s.attr} checked=${s.checked.join(",")} filled=${s.filled.map(Number).join("")}`;

const run = async (page) => {
  await page.evaluate(async () => {
    const host = document.querySelector("rfg-segmented-control");
    await host.updateComplete;
    window.__rfgChanges = [];
    document.addEventListener("rfg-change", (e) => window.__rfgChanges.push(e.detail && e.detail.value));
  });
  const out = [];
  let s = await page.evaluate(state);
  if (s.values.length < 2) return [{ name: "story has at least two segments", ok: false, detail: String(s.values.length) }];
  const initial = await page.evaluate(() => document.querySelector("rfg-segmented-control").getAttribute("value"));
  // With no value set, the first segment is the default (README: "defaults to the first segment's").
  out.push({ name: "the current value's segment, and only it, is checked and filled", ok: agrees(s, initial || s.values[0]), detail: show(s) });
  // CHECK radio-semantics
  out.push({
    name: "the row is a labeled radiogroup of role=radio segments, with the checked one the only tab stop",
    ok: !!s.group && !!s.group.label && s.roles.every((r) => r === "radio") && s.values.every((v, i) => s.tabindex[i] === (v === s.value ? "0" : "-1")),
    detail: `group=${JSON.stringify(s.group)} roles=${s.roles.join(",")} tabindex=${s.tabindex.join(",")}`,
  });
  out.push({ name: "segments are type=button, so they never submit a form", ok: s.types.every((t) => t === "button"), detail: s.types.join(",") });

  const target = s.values.find((v) => v !== s.value);
  await page.locator(`rfg-segmented-control button[value="${target}"]`).click();
  s = await page.evaluate(state);
  out.push({ name: "clicking a segment selects it", ok: agrees(s, target), detail: show(s) });
  out.push({ name: "rfg-change fires once with detail.value", ok: s.events.length === 1 && s.events[0] === target, detail: JSON.stringify(s.events) });

  await page.locator(`rfg-segmented-control button[value="${target}"]`).click();
  s = await page.evaluate(state);
  out.push({ name: "clicking the checked segment fires no rfg-change", ok: s.events.length === 1, detail: JSON.stringify(s.events) });

  // Keyboard: a native button, so Space activates the focused segment.
  const back = s.values.find((v) => v !== target);
  await page.locator(`rfg-segmented-control button[value="${back}"]`).focus();
  await page.keyboard.press("Space");
  s = await page.evaluate(state);
  out.push({ name: "Space on a focused segment selects it", ok: agrees(s, back) && s.events[s.events.length - 1] === back, detail: show(s) });

  // Arrow keys move and check, wrapping at the ends, and focus follows the checked segment.
  await page.locator(`rfg-segmented-control button[value="${back}"]`).focus();
  s = await page.evaluate(state);
  const at = s.values.indexOf(s.value);
  await page.keyboard.press("ArrowRight");
  s = await page.evaluate(state);
  const nextValue = s.values[(at + 1) % s.values.length];
  // CHECK arrow-keys
  out.push({ name: "ArrowRight checks and focuses the next segment", ok: agrees(s, nextValue) && s.focused === s.values.indexOf(nextValue), detail: `${show(s)} focused=${s.focused}` });
  await page.keyboard.press("ArrowLeft");
  s = await page.evaluate(state);
  out.push({ name: "ArrowLeft goes back", ok: agrees(s, s.values[at]) && s.focused === at, detail: `${show(s)} focused=${s.focused}` });
  await page.locator(`rfg-segmented-control button[value="${s.values[0]}"]`).focus();
  await page.keyboard.press("ArrowLeft");
  s = await page.evaluate(state);
  out.push({ name: "ArrowLeft on the first segment wraps to the last", ok: agrees(s, s.values[s.values.length - 1]) && s.focused === s.values.length - 1, detail: `${show(s)} focused=${s.focused}` });
  return out;
};

// A disabled segment (CMP-104): the arrow keys skip it, as they skip a native disabled radio, and neither they nor a
// click check it; it is drawn muted with a not-allowed cursor and no hover change, and does not take the checked fill.
const runDisabled = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-segmented-control").updateComplete);
  const snap = () => page.evaluate(() => {
    const b = [...document.querySelectorAll("rfg-segmented-control button")];
    return { checked: b.findIndex((x) => x.getAttribute("aria-checked") === "true"), focused: b.findIndex((x) => x === document.activeElement), disabled: b.map((x) => x.disabled) };
  });
  const s0 = await snap();
  const d = s0.disabled.indexOf(true);
  if (d < 0) return [{ name: "story has a disabled segment", ok: false, detail: "none" }];
  const buttons = page.locator("rfg-segmented-control button");
  await buttons.nth(d - 1).focus();
  await page.keyboard.press("ArrowRight");
  const right = await snap();
  await page.keyboard.press("ArrowLeft");
  const left = await snap();
  const events = await page.evaluate(() => { window.__seg = []; document.addEventListener("rfg-change", (e) => window.__seg.push(e.detail.value)); });
  await buttons.nth(d).click({ force: true });
  const clicked = await snap();
  const fired = await page.evaluate(() => window.__seg.slice());
  // CHECK segment-disabled-skipped
  const out = [{
    name: "the arrow keys skip a disabled segment and never check it, and a click on it checks nothing and fires no rfg-change",
    ok: right.focused !== d && right.checked !== d && right.focused === right.checked && left.checked !== d && left.focused === left.checked && clicked.checked !== d && fired.every((v) => v !== undefined) && !fired.includes(await buttons.nth(d).getAttribute("value")),
    detail: `disabled ${d}; Right -> focus ${right.focused} checked ${right.checked}; Left -> focus ${left.focused} checked ${left.checked}; click -> checked ${clicked.checked}; events ${JSON.stringify(fired)}`,
  }];
  const look = await page.evaluate((d) => {
    const b = [...document.querySelectorAll("rfg-segmented-control button")];
    const off = b[d], on = b.find((x, i) => i !== d && !x.disabled && x.getAttribute("aria-checked") !== "true");
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const s = getComputedStyle(off), e = getComputedStyle(on);
    const a = lum(rgba("white")), l = lum(rgba(s.color));
    let opacity = 1; for (let n = off; n; n = n.parentElement) opacity *= parseFloat(getComputedStyle(n).opacity);
    return { color: s.color, enabledColor: e.color, ratio: (Math.max(a, l) + 0.05) / (Math.min(a, l) + 0.05), cursor: s.cursor, opacity, fill: s.backgroundColor };
  }, d);
  await buttons.nth(d).hover({ force: true });
  await page.waitForTimeout(100);
  const hoverFill = await page.evaluate((d) => getComputedStyle(document.querySelectorAll("rfg-segmented-control button")[d]).backgroundColor, d);
  // CHECK segment-disabled-look
  out.push({
    name: "a disabled segment is drawn muted (a lighter label than an enabled one, 3:1 or better on white), with a not-allowed cursor, no fade and no hover fill",
    ok: look.color !== look.enabledColor && look.ratio >= 3 && look.cursor === "not-allowed" && look.opacity === 1 && hoverFill === look.fill,
    detail: `label ${look.color} (enabled ${look.enabledColor}), ${look.ratio.toFixed(2)}:1, cursor ${look.cursor}, opacity ${look.opacity}, fill ${look.fill} -> hover ${hoverFill}`,
  });
  return out;
};

module.exports = [
  { id: "components-segmented-control--with-a-disabled-segment", tag: "rfg-segmented-control", run: runDisabled },
  { id: "components-segmented-control--default", tag: "rfg-segmented-control", run },
  { id: "components-segmented-control--three-segments", tag: "rfg-segmented-control", run },
  { id: "components-segmented-control--no-initial-value", tag: "rfg-segmented-control", run },
];
