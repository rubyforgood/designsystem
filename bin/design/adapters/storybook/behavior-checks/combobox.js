const { fieldEdge } = require("../field-edge");
// Behavior checks for <rfg-combobox>. Each `run` drives the story page from Node with real
// Playwright input and returns [{ name, ok, detail }]. See ../component-behavior-audit.js.
// What components/README.md and the story promise: the wrapped native <select> stays the value
// that submits; focus stays in the textbox while Down/Up Arrow move a highlighted option
// (aria-activedescendant); typing filters; Enter picks (updating the <select>, firing a real
// `change` and rfg-change, and closing in single-select); Escape closes; in multi-select each
// selected option is a chip and Backspace in an empty box removes the last one; a `change` from
// outside (jQuery's .val().trigger('change')) updates what the textbox shows.

const INPUT = "rfg-combobox .rfg-combobox-input";

const state = (page) =>
  page.evaluate(() => {
    const cb = document.querySelector("rfg-combobox");
    const input = cb.querySelector(".rfg-combobox-input");
    const select = cb.querySelector("select");
    const panel = document.getElementById(input.getAttribute("aria-controls"));
    const activeId = input.getAttribute("aria-activedescendant");
    const activeEl = activeId && document.getElementById(activeId);
    const options = panel ? [...panel.querySelectorAll('[role="option"]')] : [];
    return {
      open: !!panel && !panel.hidden,
      expanded: input.getAttribute("aria-expanded"),
      focusOnInput: document.activeElement === input,
      activeText: activeEl ? activeEl.textContent.trim() : null,
      activeMarked: !!activeEl && activeEl.dataset.active === "true" && panel.contains(activeEl),
      optionTexts: options.map((o) => o.textContent.trim()),
      ariaSelected: options.filter((o) => o.getAttribute("aria-selected") === "true").map((o) => o.textContent.trim()),
      selectValues: [...select.selectedOptions].map((o) => o.value),
      selectTexts: [...select.selectedOptions].map((o) => o.textContent.trim()),
      chips: [...cb.querySelectorAll(".rfg-combobox-chip")].map((c) => c.textContent.trim()),
      inputValue: input.value,
      events: window.__events || [],
    };
  });

async function prepare(page) {
  await page.waitForSelector(INPUT);
  await page.evaluate(() => {
    window.__events = [];
    const cb = document.querySelector("rfg-combobox");
    cb.querySelector("select").addEventListener("change", () => window.__events.push("change"));
    cb.addEventListener("rfg-change", () => window.__events.push("rfg-change"));
  });
}

const press = async (page, key) => {
  await page.keyboard.press(key);
  await page.waitForTimeout(50);
  return state(page);
};

const single = async (page) => {
  const out = [];
  await prepare(page);
  // Focus alone leaves the list closed (CMP-075); a click on the box opens it.
  await page.locator(INPUT).evaluate((el) => el.focus());
  await page.waitForTimeout(100);
  let s = await state(page);
  // CHECK combobox-focus-closed
  out.push({ name: "focusing the textbox leaves the listbox closed", ok: !s.open && s.expanded === "false", detail: `open=${s.open} aria-expanded=${s.expanded}` });
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(100);
  s = await state(page);
  // CHECK combobox-down-opens
  out.push({ name: "Down Arrow opens a closed list", ok: s.open && s.expanded === "true", detail: `open=${s.open} aria-expanded=${s.expanded}` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  await page.locator(INPUT).click();
  await page.waitForTimeout(100);
  s = await state(page);
  // CHECK combobox-expanded
  out.push({ name: "clicking the textbox opens the listbox (aria-expanded true)", ok: s.open && s.expanded === "true", detail: `open=${s.open} aria-expanded=${s.expanded}` });
  const rs = await page.evaluate(() => {
    const cb = document.querySelector("rfg-combobox");
    const input = cb.querySelector(".rfg-combobox-input");
    const panel = document.getElementById(input.getAttribute("aria-controls"));
    return {
      role: input.getAttribute("role"),
      auto: input.getAttribute("aria-autocomplete"),
      controlsRole: panel ? panel.getAttribute("role") : null,
      panelName: panel ? panel.getAttribute("aria-label") || panel.getAttribute("aria-labelledby") || "" : "",
      stateOn: [...cb.querySelectorAll("[aria-expanded], [aria-haspopup], [aria-controls]")].map((e) => e.className || e.tagName.toLowerCase()),
    };
  });
  // CHECK combobox-roles
  out.push({
    name: "the textbox is role=combobox with aria-autocomplete, controlling a named listbox",
    ok: rs.role === "combobox" && ["list", "both", "none"].includes(rs.auto) && rs.controlsRole === "listbox" && rs.panelName !== "",
    detail: `role=${rs.role} autocomplete=${rs.auto} controls a ${rs.controlsRole} named "${rs.panelName}"`,
  });
  // CHECK combobox-no-stray-aria
  out.push({
    name: "the combobox state (aria-expanded, aria-haspopup, aria-controls) is on the textbox and nowhere else",
    ok: rs.stateOn.length > 0 && rs.stateOn.every((c) => c === "rfg-combobox-input"),
    detail: `on: ${rs.stateOn.join(", ")}`,
  });

  await press(page, "ArrowDown");
  s = await press(page, "ArrowDown");
  // CHECK combobox-activedescendant
  out.push({ name: "Down Arrow moves the highlighted option via aria-activedescendant, focus staying in the textbox", ok: s.activeText === "Annual report" && s.activeMarked && s.focusOnInput, detail: `active=${s.activeText} marked=${s.activeMarked} focusOnInput=${s.focusOnInput}` });

  s = await press(page, "Enter");
  // CHECK combobox-enter-picks
  out.push({ name: "Enter picks the option into the wrapped <select>", ok: s.selectValues.join() === "2", detail: `select value=${s.selectValues.join()}` });
  // CHECK combobox-select-sync
  out.push({ name: "picking fires a real change on the <select> and rfg-change", ok: s.events.includes("change") && s.events.includes("rfg-change"), detail: s.events.join(",") || "none" });
  out.push({ name: "picking closes a single-select and the textbox shows the choice", ok: !s.open && s.expanded === "false" && s.inputValue === "Annual report", detail: `open=${s.open} text="${s.inputValue}"` });

  await press(page, "ArrowDown");
  s = await state(page);
  // CHECK combobox-aria-selected
  out.push({ name: "aria-selected marks the option the <select> holds", ok: s.ariaSelected.join() === "Annual report", detail: s.ariaSelected.join(", ") || "none" });
  s = await press(page, "Escape");
  // CHECK combobox-escape
  out.push({ name: "Escape closes the listbox", ok: !s.open && s.expanded === "false", detail: `open=${s.open} aria-expanded=${s.expanded}` });

  // The documented jQuery path: set the <select>'s value from outside, then fire `change`.
  await page.evaluate(() => {
    const select = document.querySelector("rfg-combobox select");
    select.value = "4";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    document.activeElement.blur();
  });
  await page.waitForTimeout(50);
  s = await state(page);
  // CHECK combobox-select-sync
  out.push({ name: "a change made to the <select> from outside shows in the textbox", ok: s.inputValue === "Spring newsletter", detail: `text="${s.inputValue}"` });
  return out;
};

const filter = async (page) => {
  await prepare(page);
  await page.locator(INPUT).click();
  await page.keyboard.type("annual");
  await page.waitForTimeout(100);
  const s = await state(page);
  const ok = s.optionTexts.length === 3 && s.optionTexts.every((t) => t.toLowerCase().includes("annual"));
  // CHECK combobox-filter
  return [{ name: "typing filters the options to those containing the text", ok, detail: `${s.optionTexts.length} shown: ${s.optionTexts.join(", ")}` }];
};

const preselected = async (page) => {
  await prepare(page);
  const s = await state(page);
  // CHECK combobox-select-sync
  return [{ name: "the textbox shows the <select>'s pre-selected option on load", ok: s.inputValue === "Annual report", detail: `text="${s.inputValue}"` }];
};

const multi = async (page) => {
  const out = [];
  await prepare(page);
  let s = await state(page);
  out.push({ name: "one chip per selected <option>", ok: s.chips.join("|") === s.selectTexts.join("|") && s.chips.length === 2, detail: `chips: ${s.chips.join(", ")}; selected: ${s.selectTexts.join(", ")}` });
  const rb = await page.evaluate(() =>
    [...document.querySelectorAll("rfg-combobox .rfg-combobox-chip")].map((c) => [c.textContent.trim(), (c.querySelector("button") || { getAttribute: () => null }).getAttribute("aria-label")]),
  );
  // CHECK combobox-multi-remove
  out.push({ name: "each chip has a button named Remove and the chip's text", ok: rb.length > 0 && rb.every(([t, l]) => l === `Remove ${t}`), detail: rb.map(([t, l]) => `${t}:${l}`).join("; ") });

  await page.locator(INPUT).click();
  await press(page, "ArrowDown");
  await press(page, "ArrowDown");
  s = await press(page, "Enter");
  out.push({ name: "Enter adds to a multi-select and keeps the listbox open", ok: s.selectTexts.includes("Sam Rivera") && s.chips.includes("Sam Rivera") && s.open, detail: `selected: ${s.selectTexts.join(", ")}; open=${s.open}` });

  const before = s.selectTexts.length;
  s = await press(page, "Backspace");
  // CHECK combobox-multi-backspace
  out.push({ name: "Backspace in the empty textbox removes the last chip from the <select>", ok: s.selectTexts.length === before - 1 && s.chips.length === s.selectTexts.length, detail: `selected: ${s.selectTexts.join(", ")}; chips: ${s.chips.join(", ")}` });
  return out;
};

// Leaving a half-typed box: Tab out closes the list and a single-select shows its selection again,
// and the next open starts from the whole list.
const leaving = async (page) => {
  await prepare(page);
  const out = [];
  await page.locator(INPUT).click();
  await page.keyboard.type("Spr");
  await page.waitForTimeout(100);
  await page.keyboard.press("Tab");
  await page.waitForTimeout(250);
  let s = await state(page);
  const chosen = await page.evaluate(() => document.querySelector("rfg-combobox select").selectedOptions[0].textContent.trim());
  // CHECK combobox-leave-closes
  out.push({ name: "Tab out of a half-typed box closes the list and shows the selection again", ok: !s.open && s.expanded === "false" && s.inputValue === chosen, detail: `open=${s.open} aria-expanded=${s.expanded} text="${s.inputValue}" selection="${chosen}"` });
  await page.locator(INPUT).click();
  await page.waitForTimeout(100);
  s = await state(page);
  const total = await page.evaluate(() => document.querySelectorAll("rfg-combobox select option").length);
  // CHECK combobox-leave-closes
  out.push({ name: "reopening after that lists every option", ok: s.optionTexts.length === total, detail: `${s.optionTexts.length} of ${total} option(s)` });
  return out;
};

// A search with no match still leaves a valid listbox: every child is an option.
const emptyList = async (page) => {
  await prepare(page);
  await page.locator(INPUT).click();
  await page.keyboard.type("zzzq");
  await page.waitForTimeout(100);
  const r = await page.evaluate(() => {
    const input = document.querySelector("rfg-combobox .rfg-combobox-input");
    const panel = document.getElementById(input.getAttribute("aria-controls"));
    const kids = [...panel.children];
    return { shown: !panel.hidden, kids: kids.map((k) => k.getAttribute("role")), text: panel.textContent.trim() };
  });
  // CHECK combobox-empty-list
  return [{ name: "with no match the listbox holds only role=option children and says so", ok: r.shown && r.kids.length > 0 && r.kids.every((k) => k === "option") && /no matches/i.test(r.text), detail: `children: ${r.kids.join(",")}; "${r.text}"` }];
};

// A disabled <select> makes a disabled combobox: a click on the box leaves the list closed (the list no longer opens on focus, so the click handler opens it
// and must check this itself, CMP-075).
const disabled = async (page) => {
  await prepare(page);
  // The box's padding, not its middle: the middle is the disabled input, and a click on a disabled control is never dispatched.
  await page.locator(".rfg-combobox-box").click({ position: { x: 2, y: 2 }, force: true });
  await page.waitForTimeout(100);
  const s = await state(page);
  // CHECK combobox-disabled-closed
  const out = [{ name: "a click on a disabled combobox leaves the list closed", ok: !s.open && s.expanded === "false", detail: `open=${s.open} aria-expanded=${s.expanded}` }];
  // It also looks disabled, the way a disabled button does: a flat neutral fill, a muted label that still reads (the 3:1 floor
  // the button holds), a not-allowed cursor, and no opacity fade. Until 2026-12 it looked exactly like an enabled field.
  const look = await page.evaluate(() => {
    const box = document.querySelector("rfg-combobox .rfg-combobox-box");
    const input = box.querySelector(".rfg-combobox-input");
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const bs = getComputedStyle(box), is = getComputedStyle(input);
    const fill = rgba(bs.backgroundColor), label = rgba(is.color);
    const a = lum(fill), b = lum(label);
    let opacity = 1;
    for (let n = box; n; n = n.parentElement) opacity *= parseFloat(getComputedStyle(n).opacity);
    return { fillAlpha: fill[3], fill: bs.backgroundColor, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), cursor: bs.cursor, inputCursor: is.cursor, opacity, enabledLabel: !!input.disabled === false };
  });
  // CHECK combobox-disabled-look
  out.push({
    name: "a disabled combobox looks disabled: opaque neutral fill, label 3:1 or better against it, not-allowed cursor, no fade",
    ok: look.fillAlpha === 255 && look.fill !== "rgb(255, 255, 255)" && look.ratio >= 3 && look.cursor === "not-allowed" && look.inputCursor === "not-allowed" && look.opacity === 1,
    detail: `fill ${look.fill}, label ${look.ratio.toFixed(2)}:1, cursor ${look.cursor}/${look.inputCursor}, opacity ${look.opacity}`,
  });
  return out;
};

// Pointing at an option highlights it, as the keyboard's highlight does. The options had cursor: pointer and no hover look, so a
// mouse user got no sign of which row a click would pick. The label stays 4.5:1 against the hovered row.
const optionHover = async (page) => {
  await prepare(page);
  await page.locator(INPUT).click();
  await page.waitForSelector('[role="option"]');
  const opts = page.locator('[role="option"]');
  const target = opts.nth(2);
  await target.hover();
  await page.waitForTimeout(150);
  const r = await page.evaluate(() => {
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const all = [...document.querySelectorAll('[role="option"]')];
    const hovered = all.find((o) => o.matches(":hover"));
    if (!hovered) return { none: true };
    const others = all.filter((o) => o !== hovered && o.dataset.active !== "true");
    const hs = getComputedStyle(hovered);
    const a = lum(rgba(hs.backgroundColor)), b = lum(rgba(hs.color));
    return { hoverBg: hs.backgroundColor, otherBg: others.length ? getComputedStyle(others[0]).backgroundColor : "", alpha: rgba(hs.backgroundColor)[3], ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
  });
  // CHECK combobox-option-hover
  return [{
    name: "an option the pointer is over is highlighted, and its label is 4.5:1 or better against the highlight",
    ok: !r.none && r.alpha === 255 && r.hoverBg !== r.otherBg && r.ratio >= 4.5,
    detail: r.none ? "no option matched :hover" : `hovered ${r.hoverBg} vs others ${r.otherBg}, ${r.ratio.toFixed(2)}:1`,
  }];
};

module.exports = [
 { id: "components-combobox--single-select", tag: "rfg-combobox", run: optionHover },
 { id: "components-combobox--disabled", tag: "rfg-combobox", run: disabled },
  { id: "components-combobox--single-select", tag: "rfg-combobox", run: single },
  { id: "components-combobox--long-list", tag: "rfg-combobox", run: filter },
  { id: "components-combobox--single-select", tag: "rfg-combobox", run: leaving },
  { id: "components-combobox--single-select", tag: "rfg-combobox", run: emptyList },
  { id: "components-combobox--single-select-pre-selected", tag: "rfg-combobox", run: preselected },
  { id: "components-combobox--multi-select", tag: "rfg-combobox", run: multi },
  // WCAG 1.4.11: the field's edge is 3:1 against the page (../field-edge.js).
  { id: "components-combobox--single-select", tag: "rfg-combobox", run: async (page) => [await fieldEdge(page, () => document.querySelector("rfg-combobox .rfg-combobox-box"))] },
];
