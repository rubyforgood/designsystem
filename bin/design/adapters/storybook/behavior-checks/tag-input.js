const { fieldEdge } = require("../field-edge");
// Behavior checks for <rfg-tag-input>. Each `run` drives the story page from Node with real
// Playwright input and returns [{ name, ok, detail }]. See ../component-behavior-audit.js.
// What components/README.md and the story promise: Enter, comma and Tab each add the typed value
// as a chip; duplicates are refused ignoring case; Backspace in an empty box removes the last
// chip; a chip's remove button removes it; rfg-change fires with { values }; the hint is linked to
// the field; and inside a <form> the values submit under `name` as one comma-separated value.

const INPUT = "rfg-tag-input input";

const state = (page) =>
  page.evaluate(() => {
    const el = document.querySelector("rfg-tag-input");
    const input = el.shadowRoot.querySelector("input");
    const describedBy = input.getAttribute("aria-describedby");
    const hintEl = describedBy && el.shadowRoot.getElementById(describedBy);
    const form = el.closest("form");
    let formValue = null;
    if (form) {
      const fd = new FormData(form);
      formValue = fd.has(el.getAttribute("name")) ? fd.getAll(el.getAttribute("name")) : [];
    }
    return {
      values: [...el.values],
      chips: [...el.shadowRoot.querySelectorAll(".chip")].map((c) => c.textContent.trim()),
      draft: input.value,
      hint: hintEl ? hintEl.textContent.trim() : null,
      hintAttr: el.hint,
      formValue,
      events: window.__changes || [],
    };
  });

async function prepare(page) {
  await page.waitForSelector(INPUT);
  await page.evaluate(() => {
    window.__changes = [];
    document.querySelector("rfg-tag-input").addEventListener("rfg-change", (e) => window.__changes.push(e.detail.values));
  });
  await page.locator(INPUT).focus();
}

const add = async (page, text, key) => {
  await page.locator(INPUT).focus();
  await page.keyboard.type(text);
  await page.keyboard.press(key);
  await page.waitForTimeout(50);
  return state(page);
};

const run = async (page) => {
  const out = [];
  await prepare(page);
  let s = await state(page);
  out.push({ name: "the hint is linked to the field with aria-describedby", ok: !!s.hint && s.hint === s.hintAttr, detail: s.hint === null ? "aria-describedby points at nothing" : `"${s.hint}"` });

  s = await add(page, "billing", "Enter");
  // CHECK tag-add
  out.push({ name: "Enter adds the typed value as a chip and clears the box", ok: s.values.at(-1) === "billing" && s.chips.at(-1) === "billing" && s.draft === "", detail: `values=${s.values.join(",")} draft="${s.draft}"` });
  out.push({ name: "rfg-change fires with { values }", ok: s.events.length === 1 && s.events[0].join() === s.values.join(), detail: JSON.stringify(s.events) });

  s = await add(page, "ops", ",");
  // CHECK tag-add
  out.push({ name: "comma adds the value (and isn't typed into it)", ok: s.values.at(-1) === "ops" && s.draft === "", detail: `values=${s.values.join(",")} draft="${s.draft}"` });

  s = await add(page, "q3", "Tab");
  // CHECK tag-add
  out.push({ name: "Tab adds the value", ok: s.values.at(-1) === "q3", detail: `values=${s.values.join(",")}` });

  const before = s.values.length;
  s = await add(page, "URGENT", "Enter");
  // CHECK tag-duplicate
  out.push({ name: "a duplicate is refused, ignoring case", ok: s.values.length === before && !s.values.includes("URGENT") && s.draft === "", detail: `values=${s.values.join(",")}` });

  await page.locator(INPUT).focus();
  await page.keyboard.press("Backspace");
  await page.waitForTimeout(50);
  s = await state(page);
  // CHECK tag-remove
  out.push({ name: "Backspace in the empty box removes the last chip", ok: s.values.length === before - 1 && !s.values.includes("q3"), detail: `values=${s.values.join(",")}` });

  await page.locator('rfg-tag-input button[aria-label="Remove urgent"]').click();
  await page.waitForTimeout(50);
  s = await state(page);
  // CHECK tag-remove
  out.push({ name: "a chip's remove button removes that chip", ok: !s.values.includes("urgent") && !s.chips.includes("urgent"), detail: `values=${s.values.join(",")}` });
  return out;
};

const form = async (page) => {
  const out = [];
  await prepare(page);
  let s = await state(page);
  // CHECK tag-form
  out.push({ name: "the values are in the form's FormData under `name`", ok: JSON.stringify(s.formValue) === '["design"]', detail: JSON.stringify(s.formValue) });
  s = await add(page, "research", "Enter");
  // CHECK tag-form
  out.push({ name: "an added value submits as one comma-separated value", ok: JSON.stringify(s.formValue) === '["design,research"]', detail: JSON.stringify(s.formValue) });
  return out;
};

// Each change is said to assistive technology in a polite status region, without moving focus:
// a value added, a value removed, and a value refused because it is already there.
const announce = async (page) => {
  await prepare(page);
  const out = [];
  const status = () => page.evaluate(() => document.querySelector("rfg-tag-input").shadowRoot.querySelector('[role="status"]').textContent.trim());
  let s = await add(page, "billing", "Enter");
  await page.waitForTimeout(100);
  const added = await status();
  s = await add(page, "BILLING", "Enter");
  await page.waitForTimeout(100);
  const refused = await status();
  await page.locator(INPUT).focus();
  const last = (await state(page)).values.at(-1);
  await page.keyboard.press("Backspace");
  await page.waitForTimeout(100);
  const removed = await status();
  // CHECK tag-announce
  out.push({
    name: "adding, refusing a duplicate and removing each update the polite status region",
    ok: added === "Added billing" && refused === "BILLING is already added" && removed === `Removed ${last}`,
    detail: `${JSON.stringify(added)}, ${JSON.stringify(refused)}, ${JSON.stringify(removed)}`,
  });
  return out;
};

// The form submits the values joined by commas, so no value may contain one: pasted text with a comma
// becomes separate values.
const paste = async (page) => {
  await prepare(page);
  await page.locator(INPUT).focus();
  await page.locator(INPUT).fill("alpha, beta");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  const s = await state(page);
  // CHECK tag-no-comma-values
  return [{ name: "pasted text with a comma becomes separate values, and no value contains a comma", ok: s.values.includes("alpha") && s.values.includes("beta") && s.values.every((v) => !v.includes(",")), detail: `values=${s.values.join(" | ")}` }];
};

// A server that splits on something other than a comma: `separator=";"` joins the values and splits pasted text on it, so a comma is an ordinary
// character in a value (CMP-082).
const separator = async (page) => {
  await prepare(page);
  let s = await state(page);
  const out = [];
  // CHECK tag-separator
  out.push({ name: "with separator=\";\" the values submit joined by it, a value may hold a comma", ok: JSON.stringify(s.formValue) === '["design;research, notes"]', detail: JSON.stringify(s.formValue) });
  await page.locator(INPUT).focus();
  await page.locator(INPUT).fill("p; q");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  s = await state(page);
  // CHECK tag-separator
  out.push({ name: "pasted text splits on the separator and not on a comma", ok: s.values.includes("p") && s.values.includes("q"), detail: `values=${s.values.join(" | ")}` });
  s = await add(page, "a, b", "Enter");
  // CHECK tag-separator
  out.push({ name: "a comma typed with another separator stays inside one value", ok: s.values.includes("a, b"), detail: `values=${s.values.join(" | ")}` });
  return out;
};

// A disabled tag input (CMP-105): nothing can be typed or removed, its value is left out of the form (as a native disabled
// input's is), and it is drawn disabled like a disabled button.
const disabled = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-tag-input").updateComplete);
  const r = await page.evaluate(() => {
    const t = document.querySelector("rfg-tag-input");
    const input = t.shadowRoot.querySelector("input");
    const form = t.closest("form");
    const box = t.shadowRoot.querySelector(".box");
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const bs = getComputedStyle(box), is = getComputedStyle(input);
    const fill = rgba(bs.backgroundColor), label = rgba(is.color);
    const a = lum(fill), b = lum(label);
    return {
      inputDisabled: input.disabled, matches: t.matches(":disabled"), chips: t.shadowRoot.querySelectorAll(".chip").length,
      removeButtons: t.shadowRoot.querySelectorAll(".chip button").length,
      form: form ? [...new FormData(form).keys()] : null,
      fill: bs.backgroundColor, fillAlpha: fill[3], ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), cursor: bs.cursor,
    };
  });
  // CHECK tag-disabled
  const out = [{
    name: "a disabled tag input has a disabled text box, no remove buttons, matches :disabled, and leaves its value out of the form",
    ok: r.inputDisabled && r.matches && r.chips > 0 && r.removeButtons === 0 && Array.isArray(r.form) && !r.form.includes("tags"),
    detail: `input disabled=${r.inputDisabled} :disabled=${r.matches} chips=${r.chips} remove buttons=${r.removeButtons} form keys=${JSON.stringify(r.form)}`,
  }];
  // CHECK tag-disabled-look
  out.push({
    name: "a disabled tag input is drawn disabled: an opaque neutral fill (not white), a text color 3:1 or better against it, a not-allowed cursor",
    ok: r.fillAlpha === 255 && r.fill !== "rgb(255, 255, 255)" && r.ratio >= 3 && r.cursor === "not-allowed",
    detail: `fill ${r.fill}, text ${r.ratio.toFixed(2)}:1, cursor ${r.cursor}`,
  });
  return out;
};

module.exports = [
  { id: "components-tag-input--disabled", tag: "rfg-tag-input", run: disabled },
  { id: "components-tag-input--default", tag: "rfg-tag-input", run },
  { id: "components-tag-input--in-a-real-form", tag: "rfg-tag-input", run: form },
  { id: "components-tag-input--with-another-separator", tag: "rfg-tag-input", run: separator },
  { id: "components-tag-input--default", tag: "rfg-tag-input", run: announce },
  { id: "components-tag-input--default", tag: "rfg-tag-input", run: paste },
  // WCAG 1.4.11: the field's edge is 3:1 against the page (../field-edge.js).
  { id: "components-tag-input--default", tag: "rfg-tag-input", run: async (page) => [await fieldEdge(page, () => { const t = document.querySelector("rfg-tag-input"); return (t.shadowRoot || t).querySelector(".box, .rfg-tag-input-box, [class*=box]"); })] },
];
