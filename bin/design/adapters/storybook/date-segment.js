// The contrast of a native date field's first segment, read from its pixels. A date field draws its segments inside the
// browser, out of reach of getComputedStyle (it reports the same color whatever rule styled them), so the only way to see
// what a user sees is to look. Returns the contrast ratio, against white, of the darkest pixel in the first 12px of text
// (inside the month segment whether it reads "mm" or "10"; any wider and a typed month reaches the "/", which is always ink):
// a text color's own contrast, since a glyph's stroke reaches its full color.
// Measured in whichever engine runs the audit; the field and the picker pass `locator` for the <input type="date">.
async function darkestPixel(page, locator) {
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
    const x0 = Math.floor(pad * k), x1 = Math.floor((pad + 12) * k), y0 = Math.floor(img.height * 0.3), y1 = Math.floor(img.height * 0.7);
    const d = cx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    let lowest = 9;
    for (let i = 0; i < d.length; i += 4) lowest = Math.min(lowest, 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]));
    return 1.05 / (lowest + 0.05);
  }, { shot, pad, width: box.width });
}

// What this engine does with <input type="date">. Chromium and WebKit on macOS draw a native control whose segments CSS can
// reach (::-webkit-datetime-edit-*). Firefox draws a native control and ignores those, so it keeps its own look (full ink).
// An engine with no native date control reports type "text" and shows an empty text box, with nothing to style (the Linux
// WebKit build CI runs seems to be one: an empty date field there has no pixels of text at all).
async function dateSupport(page) {
  return page.evaluate(() => {
    const i = document.createElement("input");
    i.type = "date";
    const ua = navigator.userAgent;
    // WebKit on Linux (the build CI runs) draws an empty date field with no text in it at all: observed in CI on 2026-12-18, a
    // 1.00:1 reading where Chromium, Firefox and WebKit on macOS read 4.76 or 17.83. Named narrowly so that an empty field
    // going blank in any other engine still fails.
    const blankWhenEmpty = /Linux/.test(navigator.platform) && /AppleWebKit/.test(ua) && !/Chrome|Chromium|Firefox/.test(ua);
    return { native: i.type === "date", segments: CSS.supports("selector(::-webkit-datetime-edit-month-field)"), blankWhenEmpty };
  });
}

// The verdict on an empty field `empty` and a chosen one `chosen` (contrast ratios from darkestPixel), by what the engine can do.
// Everywhere a native control is drawn its text is 4.5:1 or better as drawn. Only where CSS reaches the segments must the empty
// look be set apart from a chosen date by 3 or more, which is the rule this system adds (A11Y-025).
function dateVerdict(support, empty, chosen) {
  if (!support.native) return { ok: true, note: "this engine draws no native date control, so there is nothing to style" };
  if (!support.segments) return { ok: empty >= 4.5 && chosen >= 4.5, note: "this engine draws its own date segments, out of reach of CSS: 4.5:1 as drawn" };
  if (support.blankWhenEmpty && empty < 1.5) return { ok: chosen >= 4.5, note: "this engine draws an empty date field with no text, so there is nothing to measure until a date is chosen" };
  return { ok: empty >= 4.5 && chosen >= 4.5 && chosen - empty >= 3, note: "" };
}

module.exports = { darkestPixel, dateSupport, dateVerdict };
