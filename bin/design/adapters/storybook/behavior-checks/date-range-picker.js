const { fieldEdge } = require("../field-edge");
// Behavior checks for <rfg-date-range-picker>. Each `run` drives the story page from Node with
// real Playwright input and returns [{ name, ok, detail }]. See ../component-behavior-audit.js.
// What components/README.md and the story promise: choosing a preset applies it at once (rfg-change
// with { start, end, label }), closes the panel and renames the trigger; the matching preset carries
// aria-current; a custom range shows its dates on the trigger; editing the custom dates commits
// once after a pause (debounced), keeps the panel open, and swaps an inverted range rather than
// erroring, and says so in a status message (CMP-086); Escape closes and returns focus to the trigger.

const TRIGGER = "rfg-date-range-picker rfg-button .control";

const state = (page) =>
  page.evaluate(() => {
    const picker = document.querySelector("rfg-date-range-picker");
    // In light DOM now; the shadow-root fallback keeps these checks running (and the styling check failing) if it goes back.
    const host = picker.querySelector('rfg-button[slot="trigger"]') || picker.shadowRoot.querySelector('rfg-button[slot="trigger"]');
    const control = host.querySelector(".control");
    const panel = control.getAttribute("aria-controls") && (document.getElementById(control.getAttribute("aria-controls")) || picker.querySelector("#" + control.getAttribute("aria-controls")) || picker.shadowRoot?.getElementById(control.getAttribute("aria-controls")));
    let a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    const presets = panel ? [...panel.querySelectorAll(".rfg-drp-preset")] : [];
    return {
      open: !!panel && !panel.hidden,
      label: control.textContent.trim(),
      current: presets.filter((p) => p.getAttribute("aria-current") === "true").map((p) => p.textContent.trim()),
      focusOnTrigger: a === control,
      start: picker.start,
      end: picker.end,
      events: window.__changes || [],
    };
  });

async function prepare(page) {
  await page.waitForSelector(TRIGGER);
  await page.evaluate(() => {
    window.__changes = [];
    document.querySelector("rfg-date-range-picker").addEventListener("rfg-change", (e) => window.__changes.push(e.detail));
  });
}

const openPanel = async (page) => {
  await page.locator(TRIGGER).click();
  await page.waitForTimeout(100);
};

const preset = async (page) => {
  const out = [];
  await prepare(page);
  let s = await state(page);
  // CHECK drp-trigger
  out.push({ name: "with no range the trigger asks for one", ok: s.label === "Select a date range", detail: `"${s.label}"` });

  // The trigger must be drawn as the system's secondary small button, the same as one placed on the
  // page by itself. It was once the browser's gray default button: <rfg-button> takes its styles from
  // the document, and the picker's shadow root kept them out.
  const drawn = await page.evaluate(async () => {
    const props = ["backgroundColor", "borderTopWidth", "borderTopColor", "borderTopLeftRadius", "fontFamily", "fontSize", "fontWeight", "color", "paddingTop", "paddingLeft", "height"];
    const read = (el) => { const c = getComputedStyle(el); return Object.fromEntries(props.map((k) => [k, c[k]])); };
    const ref = document.createElement("rfg-button");
    ref.setAttribute("variant", "secondary");
    ref.setAttribute("size", "sm");
    ref.textContent = "Reference";
    document.body.appendChild(ref);
    await ref.updateComplete;
    const want = read(ref.querySelector(".control"));
    const picker = document.querySelector("rfg-date-range-picker");
    const trigger = picker.querySelector('rfg-button[slot="trigger"]') || picker.shadowRoot.querySelector('rfg-button[slot="trigger"]');
    const got = read(trigger.querySelector(".control"));
    ref.remove();
    const differs = props.filter((k) => want[k] !== got[k]).map((k) => `${k}: ${got[k]} (secondary button has ${want[k]})`);
    return differs;
  });
  // CHECK drp-trigger-styled
  out.push({ name: "the trigger is drawn as the secondary small button", ok: drawn.length === 0, detail: drawn.length ? drawn.join("; ") : "same as a standalone secondary small button" });

  await openPanel(page);
  await page.locator(".rfg-drp-preset", { hasText: "Last 7 days" }).click();
  await page.waitForTimeout(50);
  s = await state(page);
  const d = s.events[0] || {};
  // CHECK drp-preset-commits
  out.push({
    name: "choosing a preset fires one rfg-change with { start, end, label }",
    ok: s.events.length === 1 && d.start === "2026-11-12" && d.end === "2026-11-19" && d.label === "Last 7 days",
    detail: JSON.stringify(s.events),
  });
  // CHECK drp-preset-commits
  out.push({ name: "choosing a preset closes the panel and renames the trigger", ok: !s.open && s.label === "Last 7 days", detail: `open=${s.open} label="${s.label}"` });

  await openPanel(page);
  s = await state(page);
  // CHECK drp-current
  out.push({ name: "aria-current marks the chosen preset, and only it", ok: s.current.join("|") === "Last 7 days", detail: s.current.join(", ") || "none" });

  await page.keyboard.press("Escape");
  await page.waitForTimeout(50);
  s = await state(page);
  out.push({ name: "Escape closes the panel and returns focus to the trigger", ok: !s.open && s.focusOnTrigger, detail: `open=${s.open} focusOnTrigger=${s.focusOnTrigger}` });

  // The open panel is moved to <body> by <rfg-popover>, out of reach of the picker's shadow styles.
  // Fixed in v0.1.3 by injecting the panel styles into the document; before, none of them applied.
  // Reopen it (Escape just closed it): "Last 7 days" is still the current preset.
  await openPanel(page);
  const look = await page.evaluate(() => {
    const p = document.querySelector(".rfg-drp-panel");
    const presets = document.querySelector(".rfg-drp-presets");
    const current = document.querySelector('.rfg-drp-preset[aria-current="true"]');
    const probe = document.createElement("div");
    probe.style.background = "var(--color-brand-50)";
    document.body.appendChild(probe);
    const brand50 = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return {
      display: p ? getComputedStyle(p).display : "no panel",
      divider: presets ? getComputedStyle(presets).borderRightWidth : "no presets",
      currentBg: current ? getComputedStyle(current).backgroundColor : "no current preset",
      brand50,
    };
  });
  out.push({ name: "the open panel lays presets beside the date fields", ok: look.display === "flex", detail: look.display });
  out.push({ name: "a divider separates the presets from the date fields", ok: parseFloat(look.divider) >= 1, detail: look.divider });
  out.push({ name: "the current preset is tinted brand-50", ok: look.currentBg === look.brand50, detail: `${look.currentBg} vs ${look.brand50}` });
  await page.keyboard.press("Escape");
  return out;
};

const selected = async (page) => {
  await prepare(page);
  await openPanel(page);
  const s = await state(page);
  return [
    // CHECK drp-trigger
    { name: "a range matching a preset shows the preset's name on the trigger", ok: s.label === "Last 30 days", detail: `"${s.label}"` },
    // CHECK drp-current
    { name: "aria-current marks the matching preset on load", ok: s.current.join("|") === "Last 30 days", detail: s.current.join(", ") || "none" },
  ];
};

const custom = async (page) => {
  const out = [];
  await prepare(page);
  let s = await state(page);
  // Formatted with the runtime locale, so check it's the dates, not their exact spelling.
  // CHECK drp-trigger
  out.push({ name: "a range matching no preset shows its dates on the trigger", ok: /2026/.test(s.label) && s.label.includes("–"), detail: `"${s.label}"` });

  await openPanel(page);
  s = await state(page);
  // CHECK drp-current
  out.push({ name: "no preset is aria-current for a custom range", ok: s.current.length === 0, detail: s.current.join(", ") || "none" });

  // Set From after To (inverted), then To, within the debounce window.
  const inputs = page.locator('input[type="date"]');
  await inputs.nth(0).fill("2026-10-05");
  await inputs.nth(1).fill("2026-10-01");
  await page.waitForTimeout(150);
  s = await state(page);
  // CHECK drp-debounce
  out.push({ name: "custom edits don't commit before the pause", ok: s.events.length === 0, detail: `${s.events.length} rfg-change after 150ms` });
  await page.waitForTimeout(500);
  s = await state(page);
  const d = s.events[0] || {};
  // CHECK drp-debounce
  out.push({ name: "two quick edits commit once", ok: s.events.length === 1, detail: `${s.events.length} rfg-change` });
  // CHECK drp-swap
  out.push({ name: "an inverted range is swapped, not rejected", ok: d.start === "2026-10-01" && d.end === "2026-10-05", detail: JSON.stringify(d) });
  // CHECK drp-stays-open
  out.push({ name: "the panel stays open while custom dates are edited", ok: s.open, detail: `open=${s.open}` });
  out.push(await fieldEdge(page, () => document.querySelector('.rfg-drp-custom input[type="date"]'), "custom range date fields have a 3:1 edge (WCAG 1.4.11)"));

  // The two date fields are the system's fields, drawn the way a field placed on the page by itself is: its
  // label and its control. Height is not compared: Chrome's date control has a minimum of its own.
  const looks = await page.evaluate(async () => {
    const inputProps = ["backgroundColor", "borderTopWidth", "borderTopColor", "borderTopLeftRadius", "fontFamily", "fontSize", "color", "paddingTop", "paddingLeft"];
    const labelProps = ["fontFamily", "fontSize", "fontWeight", "color"];
    const read = (el, props) => { const c = getComputedStyle(el); return Object.fromEntries(props.map((k) => [k, c[k]])); };
    const ref = document.createElement("rfg-field");
    ref.setAttribute("label", "Reference");
    ref.innerHTML = '<input type="text" id="drp-ref-field" />';
    document.body.appendChild(ref);
    await ref.updateComplete;
    const want = { input: read(ref.querySelector("input"), inputProps), label: read(ref.querySelector("label"), labelProps) };
    const fields = [...document.querySelectorAll(".rfg-drp-custom rfg-field")];
    const found = fields.map((f) => ({ input: read(f.querySelector("input"), inputProps), label: read(f.querySelector("label"), labelProps) }));
    ref.remove();
    if (fields.length !== 2) return [`${fields.length} of the 2 custom range fields are rfg-field`];
    return found.flatMap((got, i) => ["input", "label"].flatMap((part) => Object.keys(want[part]).filter((k) => want[part][k] !== got[part][k]).map((k) => `field ${i + 1} ${part} ${k}: ${got[part][k]} (a field has ${want[part][k]})`)));
  });
  // CHECK drp-fields-styled
  out.push({ name: "the custom range fields are drawn as the system's fields", ok: looks.length === 0, detail: looks.length ? looks.join("; ") : "same label and control as a standalone field" });
  return out;
};

// The swap is announced (CMP-086). Its own run, with its own page load, so that a failure here cannot hide the results of the checks above.
const swapNote = async (page) => {
  const out = [];
  await prepare(page);
  await openPanel(page);
  const inputs = page.locator('input[type="date"]');
  await inputs.nth(0).fill("2026-10-05");
  await inputs.nth(1).fill("2026-10-01");
  await page.waitForTimeout(650);
  const note = await page.evaluate(() => { const n = document.querySelector(".rfg-drp-note"); const f = [...document.querySelectorAll('.rfg-drp-custom input[type="date"]')].map((i) => i.value); return n ? { role: n.getAttribute("role"), text: n.textContent.trim(), fields: f } : null; });
  // CHECK drp-swap-announced
  out.push({ name: "a swapped range is announced in a status region and the fields show the swapped dates", ok: !!note && note.role === "status" && /swapped/.test(note.text) && note.fields.join() === "2026-10-01,2026-10-05", detail: JSON.stringify(note) });
  await inputs.nth(1).fill("2026-10-09");
  await page.waitForTimeout(100);
  const cleared = await page.evaluate(() => { const n = document.querySelector(".rfg-drp-note"); return n ? n.textContent.trim() : null; });
  // CHECK drp-swap-announced
  out.push({ name: "the message clears when the dates are edited again", ok: cleared === "", detail: JSON.stringify(cleared) });
  return out;
};

// A native date field draws its segments inside the browser, out of reach of getComputedStyle, so this reads the pixels of
// the first segment. Safari draws an empty field as today's date in a pale periwinkle, 2.54:1 on white; Chromium draws
// "mm/dd/yyyy" in full ink, which makes an empty field look filled in. The system's answer: an empty field's segments are
// neutral-500 (4.76:1), a chosen date's are neutral-900. Measured here in Chromium: the rule is the same one Safari reads,
// but Safari's own paint is not exercised by this audit.
const darkestPixel = async (page, locator) => {
  const box = await locator.boundingBox();
  const shot = (await locator.screenshot()).toString("base64");
  const pad = await locator.evaluate((e) => { const c = getComputedStyle(e); return parseFloat(c.borderLeftWidth) + parseFloat(c.paddingLeft); });
  return page.evaluate(async ({ shot, pad, width }) => {
    const img = new Image();
    img.src = "data:image/png;base64," + shot;
    await img.decode();
    const k = img.width / width;
    const cv = document.createElement("canvas");
    cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    const x0 = Math.floor(pad * k), x1 = Math.floor((pad + 20) * k), y0 = Math.floor(img.height * 0.3), y1 = Math.floor(img.height * 0.7);
    const d = cx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    let lowest = 9;
    for (let i = 0; i < d.length; i += 4) lowest = Math.min(lowest, 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]));
    return 1.05 / (lowest + 0.05);
  }, { shot, pad, width: box.width });
};

const emptyLook = async (page) => {
  await prepare(page);
  await openPanel(page);
  const first = page.locator('.rfg-drp-custom input[type="date"]').first();
  const empty = await darkestPixel(page, first);
  await first.fill("2026-10-05");
  await page.waitForTimeout(100);
  await page.locator('.rfg-drp-custom input[type="date"]').nth(1).focus();
  await page.waitForTimeout(100);
  const chosen = await darkestPixel(page, first);
  // CHECK drp-empty-look
  return [{
    name: "an empty date field's segments are 4.5:1 or better against the field, and lighter than a chosen date's",
    ok: empty >= 4.5 && chosen >= 4.5 && chosen - empty >= 3,
    detail: `empty ${empty.toFixed(2)}:1, chosen ${chosen.toFixed(2)}:1`,
  }];
};

module.exports = [
  { id: "components-date-range-picker--default", tag: "rfg-date-range-picker", run: preset },
  { id: "components-date-range-picker--default", tag: "rfg-date-range-picker", run: emptyLook },
  { id: "components-date-range-picker--with-range-already-selected", tag: "rfg-date-range-picker", run: selected },
  { id: "components-date-range-picker--with-custom-range", tag: "rfg-date-range-picker", run: custom },
  { id: "components-date-range-picker--with-custom-range", tag: "rfg-date-range-picker", run: swapNote },
];
