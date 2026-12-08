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

module.exports = [
  { id: "components-segmented-control--default", tag: "rfg-segmented-control", run },
  { id: "components-segmented-control--three-segments", tag: "rfg-segmented-control", run },
  { id: "components-segmented-control--no-initial-value", tag: "rfg-segmented-control", run },
];
