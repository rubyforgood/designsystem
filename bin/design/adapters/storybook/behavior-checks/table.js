// Behavior checks for <rfg-table>. Each check function runs inside the story page (page.evaluate),
// so it can only use browser APIs, and returns [{ name, ok, detail }]. See ../component-behavior-audit.js.
// v0.1.0 shipped with none of these cell styles applying (`::slotted(table) td` matches nothing).

const check = () => {
  const out = [];
  const cell = (sel) => document.querySelector(`rfg-table ${sel}`);
  const numeric = cell("td.numeric");
  const plain = cell("td:not([class])");
  const date = cell("td.date");
  if (!numeric || !plain) return [{ name: "story has a numeric cell and a plain cell", ok: false, detail: "missing" }];
  const n = getComputedStyle(numeric);
  const p = getComputedStyle(plain);
  // CHECK table-numeric-align
  out.push({ name: "numeric cell is right-aligned", ok: n.textAlign === "right", detail: n.textAlign });
  // CHECK table-tabular-digits
  out.push({ name: "numeric cell uses tabular digits", ok: n.fontVariantNumeric.includes("tabular-nums"), detail: n.fontVariantNumeric });
  // CHECK table-top-align
  out.push({ name: "cells align to the top", ok: p.verticalAlign === "top", detail: p.verticalAlign });
  // >= 8px, not > 0: browsers give table cells 1px of padding by default, which a > 0 check
  // passed even in v0.1.0, when none of the component's cell styles applied.
  out.push({ name: "cells have padding", ok: parseFloat(p.paddingTop) >= 8, detail: p.paddingTop });
  out.push({ name: "rows have a bottom border", ok: parseFloat(p.borderBottomWidth) > 0, detail: p.borderBottomWidth });
  if (date) {
    const d = getComputedStyle(date);
    // CHECK table-date-nowrap
    out.push({ name: "date cell doesn't wrap", ok: d.whiteSpace === "nowrap", detail: d.whiteSpace });
  }
  return out;
};

// `clip` is the opt-in single-line cut: one line and an ellipsis.
const clip = () => {
  const cell = document.querySelector("rfg-table td.clip");
  const t = getComputedStyle(cell);
  // CHECK table-clip
  return [{ name: "a clip cell shows one line with an ellipsis", ok: t.textOverflow === "ellipsis" && t.whiteSpace === "nowrap", detail: `${t.textOverflow} ${t.whiteSpace}` }];
};

// Long text is limited to three lines, and a button after it shows the rest. The button exists only
// where text is cut off, keeps one label open and closed, and toggles with the keyboard.
const clamp = async (page) => {
  await page.waitForSelector("rfg-table .clamp");
  await page.waitForTimeout(500);
  const read = () =>
    page.evaluate(() => {
      const [long, short] = [...document.querySelectorAll("rfg-table .clamp")];
      // line-height computes to "normal", so a line is the height of the one-line note beside it.
      const lines = (el) => Math.round(el.clientHeight / short.clientHeight);
      const button = long.nextElementSibling;
      return {
        longLines: lines(long),
        longCut: long.scrollHeight > long.clientHeight + 1,
        shortHasButton: !!(short.nextElementSibling && short.nextElementSibling.matches("button")),
        tag: button && button.tagName,
        role: button && button.getAttribute("role"),
        expanded: button && button.getAttribute("aria-expanded"),
        controls: button && button.getAttribute("aria-controls") === long.id && !!long.id,
        label: button ? button.textContent.trim() : "",
        shown: lines(long),
        attr: long.hasAttribute("data-expanded"),
        full: long.scrollHeight <= long.clientHeight + 1,
      };
    });
  const out = [];
  const closed = await read();
  // CHECK table-clamp-lines
  out.push({ name: "long text is limited to three lines", ok: closed.longCut && closed.longLines === 3, detail: `lines=${closed.longLines} cut=${closed.longCut}` });
  // CHECK table-clamp-button
  out.push({ name: "text that is cut off has a native button with aria-expanded", ok: closed.tag === "BUTTON" && closed.role === null && closed.expanded === "false" && closed.controls, detail: `tag=${closed.tag} role=${closed.role} expanded=${closed.expanded} controls=${closed.controls}` });
  // CHECK table-clamp-fits
  out.push({ name: "text that fits has no button", ok: !closed.shortHasButton, detail: `shortHasButton=${closed.shortHasButton}` });

  const button = page.locator("rfg-table .rfg-clamp-toggle").first();
  // Without a button there is nothing to press: the checks below report that rather than hang.
  if (!(await button.count())) await page.evaluate(() => document.body.focus());
  else await button.focus();
  await page.keyboard.press("Enter");
  const opened = await read();
  // CHECK table-clamp-toggle
  out.push({ name: "Enter shows all the text and sets aria-expanded to true", ok: opened.expanded === "true" && opened.full && opened.attr, detail: `expanded=${opened.expanded} full=${opened.full}` });
  // CHECK table-clamp-label
  out.push({ name: "the button label is the same open and closed", ok: opened.label === closed.label && closed.label !== "", detail: `"${closed.label}" / "${opened.label}"` });
  await page.keyboard.press("Space");
  const again = await read();
  out.push({ name: "Space limits the text to three lines again", ok: again.expanded === "false" && again.longLines === 3 && again.longCut, detail: `expanded=${again.expanded} lines=${again.longLines}` });

  // Text that becomes short loses its button, on its own.
  await page.evaluate(() => { document.querySelector("rfg-table .clamp").textContent = "Short now."; });
  await page.waitForTimeout(300);
  const gone = await page.evaluate(() => !document.querySelector("rfg-table .rfg-clamp-toggle"));
  out.push({ name: "a note edited to fit loses its button", ok: gone, detail: `gone=${gone}` });
  return out;
};

// A visually hidden label in a header cell (position: absolute, as Tailwind's sr-only is) must be
// positioned against the table, not an ancestor outside it. If it isn't, the label escapes the
// table's scroll box and widens the page: SkillRx's topics list scrolled sideways to 744px on a
// 390px phone. Storybook's own page clips that overflow, so measuring the page width here passed
// against the old code; this checks the cause instead. Before v0.1.6 it failed.
const contained = async () => {
  const el = document.querySelector("rfg-table");
  await el.updateComplete;
  const th = [...el.querySelectorAll("th")].pop();
  const label = document.createElement("span");
  label.textContent = "Actions";
  label.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
  th.appendChild(label);
  const cb = label.offsetParent;
  const inside = !!cb && (cb === el || el.contains(cb));
  label.remove();
  // CHECK table-contained
  return [{ name: "a hidden header label is positioned within the table", ok: inside, detail: cb ? cb.tagName.toLowerCase() + (cb.id ? "#" + cb.id : "") : "none" }];
};

// A table that is wider than its box scrolls inside it, and the keyboard can scroll it: at 320px the
// box is a named stop that ArrowRight moves, and with room to spare it is not a stop at all.
const scrollByKeyboard = async (page) => {
  const original = page.viewportSize();
  const out = [];
  try {
    await page.setViewportSize({ width: 320, height: original.height });
    await page.waitForTimeout(300);
    const narrow = await page.evaluate(() => {
      const box = document.querySelector("rfg-table").shadowRoot.querySelector(".scroll");
      return { overflows: box.scrollWidth > box.clientWidth, tabindex: box.getAttribute("tabindex"), role: box.getAttribute("role"), name: box.getAttribute("aria-label") || "" };
    });
    await page.evaluate(() => document.querySelector("rfg-table").shadowRoot.querySelector(".scroll").focus());
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(100);
    const moved = await page.evaluate(() => document.querySelector("rfg-table").shadowRoot.querySelector(".scroll").scrollLeft);
    // CHECK table-scroll-keyboard
    out.push({ name: "a table wider than its box is a named keyboard stop that ArrowRight scrolls", ok: narrow.overflows && narrow.tabindex === "0" && narrow.role === "region" && narrow.name !== "" && moved > 0, detail: `overflows=${narrow.overflows} tabindex=${narrow.tabindex} role=${narrow.role} name="${narrow.name}" scrollLeft=${moved}` });
    await page.setViewportSize({ width: 1600, height: original.height });
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => {
      const box = document.querySelector("rfg-table").shadowRoot.querySelector(".scroll");
      return { overflows: box.scrollWidth > box.clientWidth, tabindex: box.getAttribute("tabindex") };
    });
    // CHECK table-scroll-keyboard
    out.push({ name: "a table with room to spare is not a keyboard stop", ok: !wide.overflows && wide.tabindex === null, detail: `overflows=${wide.overflows} tabindex=${wide.tabindex}` });
  } finally {
    await page.setViewportSize(original);
  }
  return out;
};

// A table with no caption says so in the console; one with a caption does not. The warning fires
// when the element first renders, so this reloads the story with a listener already attached.
const captionWarns = async (page) => {
  const warnings = [];
  page.on("console", (m) => m.type() === "warning" && warnings.push(m.text()));
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("rfg-table");
  await page.waitForTimeout(300);
  const hasCaption = await page.evaluate(() => !!document.querySelector("rfg-table table caption"));
  const warned = warnings.some((w) => /caption/i.test(w));
  // CHECK table-caption-warns
  return [{ name: "a table with no caption warns in the console, one with a caption does not", ok: warned === !hasCaption, detail: `caption=${hasCaption} warned=${warned}` }];
};

module.exports = [
  { id: "components-table--default", tag: "rfg-table", check: contained },
  { id: "components-table--default", tag: "rfg-table", check },
  { id: "components-table--wrapping-cell-still-top-aligns", tag: "rfg-table", check },
  { id: "components-table--long-text", tag: "rfg-table", run: clamp },
  { id: "components-table--single-line-clip", tag: "rfg-table", check: clip },
  { id: "components-table--default", tag: "rfg-table", run: scrollByKeyboard },
  { id: "components-table--default", tag: "rfg-table", run: captionWarns },
  { id: "components-table--missing-caption-warns", tag: "rfg-table", run: captionWarns },
];
