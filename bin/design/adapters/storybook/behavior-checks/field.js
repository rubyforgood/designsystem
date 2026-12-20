const { darkestPixel, dateSupport, dateVerdict } = require("../date-segment");
// Behavior checks for <rfg-field>. `run` drives the story from Node (Playwright) and returns
// [{ name, ok, detail }]. See ../component-behavior-audit.js. The field wraps the host's own native
// control and promises: the label is connected to the control (clicking it focuses the control),
// `required` sets aria-required and shows the marker, `optional` shows "(optional)", and `error`
// sets aria-invalid plus aria-describedby pointing at the rendered error text, all removed again
// when the error is cleared.

// The state of every field in the story, read in the page.
const fields = () =>
  [...document.querySelectorAll("rfg-field")].map((f) => {
    const control = f.querySelector("input, select, textarea");
    const label = f.querySelector("label");
    const describedBy = control && control.getAttribute("aria-describedby");
    const described = describedBy ? document.getElementById(describedBy) : null;
    return {
      label: f.getAttribute("label"),
      required: f.hasAttribute("required"),
      optional: f.hasAttribute("optional"),
      error: f.error || "",
      hasControl: !!control,
      // The control sits inside the rendered wrapper, after its label, so label-then-control is
      // the visual and reading order.
      ordered: !!control && !!label && control.parentElement === label.parentElement &&
        !!(label.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING),
      labelFor: !!control && !!label && control.labels && [...control.labels].includes(label),
      ariaRequired: control && control.getAttribute("aria-required"),
      marker: !!f.querySelector(".required-marker"),
      optionalText: (f.querySelector(".optional-marker") || {}).textContent || "",
      ariaInvalid: control && control.getAttribute("aria-invalid"),
      describedBy,
      describedText: described ? described.textContent.trim() : null,
      describedVisible: !!described && described.getClientRects().length > 0,
    };
  });

const checkStatic = (all) => {
  const out = [];
  out.push({
    name: "each control is moved into the field, after its label",
    ok: all.every((f) => f.hasControl && f.ordered),
    detail: all.map((f) => `${f.label}:${f.ordered}`).join(", "),
  });
  out.push({
    // CHECK label-for
    name: "each label is the control's own <label> (label.for = control.id)",
    ok: all.every((f) => f.labelFor),
    detail: all.map((f) => `${f.label}:${f.labelFor}`).join(", "),
  });
  const reqBad = all.filter((f) => (f.ariaRequired === "true") !== f.required || f.marker !== f.required);
  // CHECK field-required
  out.push({
    name: "required fields, and only those, get aria-required and the marker",
    ok: reqBad.length === 0,
    detail: all.map((f) => `${f.label}: required=${f.required} aria-required=${f.ariaRequired} marker=${f.marker}`).join("; "),
  });
  const optBad = all.filter((f) => f.optional !== (f.optionalText.trim() === "(optional)"));
  // CHECK field-optional
  out.push({
    name: "optional fields, and only those, show \"(optional)\"",
    ok: optBad.length === 0,
    detail: all.map((f) => `${f.label}:"${f.optionalText.trim()}"`).join(", "),
  });
  // CHECK no-invalid-without-error
  out.push({
    name: "a field with no error carries no aria-invalid",
    ok: all.filter((f) => !f.error).every((f) => f.ariaInvalid === null),
    detail: all.map((f) => `${f.label}: error=${!!f.error} aria-invalid=${f.ariaInvalid}`).join("; "),
  });
  return out;
};

const base = async (page) => {
  await page.evaluate(() => Promise.all([...document.querySelectorAll("rfg-field")].map((f) => f.updateComplete)));
  const all = await page.evaluate(fields);
  if (all.length === 0) return { all, out: [{ name: "story renders a field", ok: false, detail: "none" }] };
  const out = checkStatic(all);
  // Clicking the visible label text focuses the control (what the for/id link is for).
  await page.locator("rfg-field label").first().click();
  const focused = await page.evaluate(() => {
    const control = document.querySelector("rfg-field").querySelector("input, select, textarea");
    return document.activeElement === control;
  });
  // CHECK label-click
  out.push({ name: "clicking the label focuses the control", ok: focused, detail: String(focused) });
  return { all, out };
};

const run = async (page) => (await base(page)).out;

const runError = async (page) => {
  const { all, out } = await base(page);
  if (all.length === 0) return out;
  const f = all[0];
  // CHECK field-invalid
  out.push({ name: "an error sets aria-invalid on the control", ok: f.ariaInvalid === "true", detail: String(f.ariaInvalid) });
  // CHECK field-error-text
  out.push({
    name: "aria-describedby points at a visible element holding the error text",
    ok: !!f.error && f.describedText !== null && f.describedText.includes(f.error) && f.describedVisible,
    detail: `${f.describedBy} -> ${JSON.stringify(f.describedText)}`,
  });
  // Clearing the error removes it everywhere.
  const cleared = await page.evaluate(async () => {
    const field = document.querySelector("rfg-field");
    field.error = "";
    await field.updateComplete;
    const control = field.querySelector("input, select, textarea");
    return {
      invalid: control.getAttribute("aria-invalid"),
      describedBy: control.getAttribute("aria-describedby"),
      errorShown: !!field.querySelector(".error"),
    };
  });
  // CHECK field-error-cleared
  out.push({
    name: "clearing the error removes aria-invalid, aria-describedby and the message",
    ok: cleared.invalid === null && cleared.describedBy === null && !cleared.errorShown,
    detail: JSON.stringify(cleared),
  });
  return out;
};

// A hint and an error together, and the control's own aria-describedby: all three are kept in order,
// and clearing the error takes away only the error.
const runHint = async (page) => {
  const { all, out } = await base(page);
  if (all.length === 0) return out;
  const r = await page.evaluate(async () => {
    const field = document.querySelector("rfg-field");
    const control = field.querySelector("input, select, textarea");
    const texts = () =>
      (control.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => (document.getElementById(id) ? document.getElementById(id).textContent.trim() : `(missing ${id})`));
    const both = texts();
    const want = { hint: field.hint, error: field.error };
    field.error = "";
    await field.updateComplete;
    return { both, after: texts(), ...want, note: document.getElementById("email-note").textContent.trim() };
  });
  // CHECK field-describedby-kept
  out.push({
    name: "the control's own description, the hint and the error are all described, and clearing the error keeps the other two",
    ok: r.both.join("|") === [r.note, r.hint, r.error].join("|") && r.after.join("|") === [r.note, r.hint].join("|"),
    detail: `with error: ${JSON.stringify(r.both)}; after clearing: ${JSON.stringify(r.after)}`,
  });
  return out;
};

// A select the field wraps is drawn by the system. WebKit draws a native select at 22px and ignores the
// field's padding and minimum height unless its appearance is none, so a select beside a text input was
// 12px shorter in Safari; Chromium draws it at 34px either way, so the height alone cannot tell the two
// apart there and the check reads the appearance too. Forced-colors mode keeps the native select on purpose.
const runSelect = async (page) => {
  const out = await run(page);
  const r = await page.evaluate(() => {
    const select = document.querySelector("rfg-field select");
    if (!select) return { none: true };
    const input = document.createElement("input");
    input.className = "";
    select.parentElement.appendChild(input);
    const inputHeight = input.getBoundingClientRect().height;
    input.remove();
    const cs = getComputedStyle(select);
    return {
      forced: matchMedia("(forced-colors: active)").matches,
      appearance: cs.appearance,
      height: select.getBoundingClientRect().height,
      inputHeight,
    };
  });
  // CHECK field-select-height
  out.push({
    name: "a select in a field is drawn by the system: no native appearance, as tall as a text input",
    ok: !r.none && (r.forced || (r.appearance === "none" && Math.abs(r.height - r.inputHeight) < 0.5)),
    detail: r.none ? "no select" : `appearance=${r.appearance} select=${r.height}px input=${r.inputHeight}px forced-colors=${r.forced}`,
  });
  return out;
};

// A disabled control is drawn disabled, like a disabled button. Left to the browser, an input and a textarea were a 30% gray
// wash over white with a near-black label, and a select was the enabled look at 0.7 opacity: easy to mistake for enabled.
const runDisabled = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-field").updateComplete);
  const rows = await page.evaluate(() => {
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    return [...document.querySelectorAll("rfg-field")].map((f) => {
      const c = f.querySelector("input, select, textarea");
      const s = getComputedStyle(c);
      const fill = rgba(s.backgroundColor), label = rgba(s.color);
      const a = lum(fill), b = lum(label);
      return { tag: c.tagName.toLowerCase(), disabled: c.disabled, fillAlpha: fill[3], fill: s.backgroundColor, white: fill[0] === 255 && fill[1] === 255 && fill[2] === 255,
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), cursor: s.cursor, opacity: parseFloat(s.opacity) };
    });
  });
  // CHECK field-disabled-look
  return [{
    name: "a disabled input, select and textarea are drawn disabled: opaque neutral fill (not white), label 3:1 or better, not-allowed cursor, no fade",
    ok: rows.length === 3 && rows.every((r) => r.disabled && r.fillAlpha === 255 && !r.white && r.ratio >= 3 && r.cursor === "not-allowed" && r.opacity === 1),
    detail: rows.map((r) => `${r.tag}: ${r.fill}, ${r.ratio.toFixed(2)}:1, ${r.cursor}, opacity ${r.opacity}`).join("; "),
  }];
};

// Placeholder text is text (WCAG 1.4.3). Safari's own is rgb(169, 169, 169), 2.3:1 on white; Chromium's is 4.6:1, so this
// audit, which runs in Chromium, could not see the difference by reading the browser's default. It asserts the system's color
// instead: the placeholder is the neutral-500 token, fully opaque, and 4.5:1 or better against the control.
const runPlaceholder = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-field").updateComplete);
  const rows = await page.evaluate(() => {
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const probe = document.createElement("span");
    probe.style.color = "var(--color-neutral-500)";
    document.body.appendChild(probe);
    const token = getComputedStyle(probe).color;
    probe.remove();
    return [...document.querySelectorAll("rfg-field")].map((f) => {
      const c = f.querySelector("input, textarea");
      const ph = getComputedStyle(c, "::placeholder");
      const a = lum(rgba(ph.color)), b = lum(rgba(getComputedStyle(c).backgroundColor));
      return { tag: c.tagName.toLowerCase(), has: !!c.placeholder, color: ph.color, isToken: ph.color === token, opacity: parseFloat(ph.opacity),
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
    });
  });
  // CHECK field-placeholder-look
  return [{
    name: "placeholder text is the neutral-500 color at full opacity, 4.5:1 or better against the control",
    ok: rows.length === 3 && rows.every((r) => r.has && r.isToken && r.opacity === 1 && r.ratio >= 4.5),
    detail: rows.map((r) => `${r.tag}: ${r.color}${r.isToken ? "" : " (not the token)"}, ${r.ratio.toFixed(2)}:1, opacity ${r.opacity}`).join("; "),
  }];
};

// An empty native date field is drawn by the system (A11Y-025). Its segments are out of reach of getComputedStyle, so this
// reads their pixels: empty is neutral-500 (4.76:1 on white), a chosen date neutral-900, and typing a date makes the first
// the second, which is what the input listener on the control is for.
const runDate = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-field").updateComplete);
  const support = await dateSupport(page);
  const inputs = page.locator('rfg-field input[type="date"]');
  const read = async (i) => (support.native ? darkestPixel(page, inputs.nth(i)) : 0);
  const empty = await read(0);
  const chosen = await read(1);
  await inputs.nth(0).fill("2026-10-05");
  await page.waitForTimeout(100);
  await inputs.nth(1).focus();
  await page.waitForTimeout(100);
  const typed = await read(0);
  const verdict = dateVerdict(support, empty, chosen);
  // Typing a date must draw it as a chosen one: only where the segments are styled does that differ from an empty field's look.
  const typedOk = !support.native || !support.segments || typed - empty >= 3;
  // CHECK field-date-empty-look
  return [{
    name: "an empty date field is drawn empty (4.5:1 or better, lighter than a chosen date), and typing a date draws it as chosen",
    ok: verdict.ok && typedOk,
    detail: `empty ${empty.toFixed(2)}:1, chosen ${chosen.toFixed(2)}:1, after typing ${typed.toFixed(2)}:1${verdict.note ? "; " + verdict.note : ""}`,
  }];
};

// The same look for the other types the stylesheet covers: each is an empty field and a chosen one in a story. Each type is
// judged by what this engine does with it (Safari draws month as a text box, Firefox has no month input at all).
const TYPES = [["datetime-local", "2026-10-05T14:30"], ["time", "14:30"], ["month", "2026-10"]];
const runOtherTypes = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-field").updateComplete);
  const out = [];
  for (const [type, value] of TYPES) {
    const support = await dateSupport(page, type);
    const inputs = page.locator(`rfg-field input[type="${type}"]`);
    // The first segment and the last (am/pm, year): a segment the stylesheet missed would be pale at one end only.
    const read = async (i) => (support.native ? Math.min(await darkestPixel(page, inputs.nth(i), 2), 99) : 0);
    const readEnd = async (i) => (support.native ? darkestPixel(page, inputs.nth(i), 2, true) : 0);
    const emptyEnd = await readEnd(0);
    const chosenEnd = await readEnd(1);
    const empty = await read(0);
    const chosen = await read(1);
    await inputs.nth(0).fill(value);
    await page.waitForTimeout(100);
    await inputs.nth(1).focus();
    await page.waitForTimeout(100);
    const typed = await read(0);
    const typedEnd = await readEnd(0);
    const verdict = dateVerdict(support, empty, chosen);
    const verdictEnd = dateVerdict(support, emptyEnd, chosenEnd);
    const typedOk = !support.native || !support.segments || (typed - empty >= 3 && typedEnd - emptyEnd >= 3);
    // CHECK field-other-date-types-look
    out.push({
      name: `an empty ${type} field is drawn empty (4.5:1 or better, lighter than a chosen value), and typing a value draws it as chosen`,
      ok: verdict.ok && verdictEnd.ok && typedOk,
      detail: `first segment: empty ${empty.toFixed(2)}:1, chosen ${chosen.toFixed(2)}:1, after typing ${typed.toFixed(2)}:1; last segment: empty ${emptyEnd.toFixed(2)}:1, chosen ${chosenEnd.toFixed(2)}:1, after typing ${typedEnd.toFixed(2)}:1${verdict.note ? "; " + verdict.note : ""}`,
    });
  }
  return out;
};

module.exports = [
  { id: "components-field--with-other-date-and-time-fields", tag: "rfg-field", run: runOtherTypes },
  { id: "components-field--disabled", tag: "rfg-field", run: runDisabled },
  { id: "components-field--with-placeholder", tag: "rfg-field", run: runPlaceholder },
  { id: "components-field--with-a-date-field", tag: "rfg-field", run: runDate },
  { id: "components-field--default", tag: "rfg-field", run },
  { id: "components-field--with-error", tag: "rfg-field", run: runError },
  { id: "components-field--with-hint-and-error", tag: "rfg-field", run: runHint },
  { id: "components-field--with-select-control", tag: "rfg-field", run: runSelect },
  { id: "components-field--mixed-required-and-optional", tag: "rfg-field", run },
];
