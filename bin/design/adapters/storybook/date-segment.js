// The contrast of a native date field's first segment, read from its pixels. A date field draws its segments inside the
// browser, out of reach of getComputedStyle (it reports the same color whatever rule styled them), so the only way to see
// what a user sees is to look. Returns the contrast ratio, against white, of the darkest pixel in the first 12px of text
// (inside the month segment whether it reads "mm" or "10"; any wider and a typed month reaches the "/", which is always ink):
// a text color's own contrast, since a glyph's stroke reaches its full color.
// Measured in whichever engine runs the audit; the field and the picker pass `locator` for the <input type="date">.
// `end` reads the last 12px of the text instead of the first (needs a `zoom` above 1): a time field's am/pm or a month field's year.
// `zoom` draws the control that many times larger for the screenshot: an empty time or month field is drawn as thin hyphens,
// and a hyphen a pixel or two thick straddles pixel rows at 1x, so its darkest pixel under-reports its color (neutral-500
// read as 2.75:1 where it is 4.76:1). Zoomed in, the stroke covers whole pixels and the reading is the color.
async function darkestPixel(page, locator, zoom = 1, end = false) {
  if (zoom !== 1) await locator.evaluate((e, z) => { e.style.zoom = String(z); }, zoom);
  try {
    return await readPixels(page, locator, zoom, end);
  } finally {
    if (zoom !== 1) await locator.evaluate((e) => { e.style.zoom = ""; });
  }
}

async function readPixels(page, locator, zoom, end) {
  const box = await locator.boundingBox();
  const shot = (await locator.screenshot()).toString("base64");
  const pad = await locator.evaluate((e) => { const c = getComputedStyle(e); return parseFloat(c.borderLeftWidth) + parseFloat(c.paddingLeft); });
  return page.evaluate(async ({ shot, pad, width, zoom, end }) => {
    const img = new Image();
    img.src = "data:image/png;base64," + shot;
    await img.decode();
    const k = img.width / width;
    const cv = document.createElement("canvas");
    cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    let x0 = Math.floor(pad * k), x1 = Math.floor((pad + 12) * k);
    const y0 = Math.floor(img.height * 0.3), y1 = Math.floor(img.height * 0.7);
    if (zoom !== 1) {
      // Engines differ on whether a zoomed element's computed padding is the zoomed or the unzoomed length, so find where the
      // text starts from the pixels: past the border (ink), past the padding (white), and 12px of the unzoomed size from there.
      const all = cx.getImageData(0, y0, img.width, y1 - y0).data;
      const hasInk = (x) => { for (let y = 0; y < y1 - y0; y++) { const j = (y * img.width + x) * 4; if (all[j] + all[j + 1] + all[j + 2] < 700) return true; } return false; };
      let i = 0;
      while (i < img.width && hasInk(i)) i++;
      while (i < img.width && !hasInk(i)) i++;
      x0 = i; x1 = Math.min(img.width, i + Math.floor(12 * zoom * k));
      if (end) {
        // The last segment instead (am/pm, year): walk the text to where a gap wider than 6px of the unzoomed size begins (wider than a space between
        // words, narrower than the padding before the control's edge or a picker icon), and read the 12px before it.
        const gap = Math.floor(6 * zoom * k);
        let last = i, run = 0;
        for (let x = i; x < img.width && run < gap; x++) { if (hasInk(x)) { last = x; run = 0; } else run++; }
        x1 = last + 1; x0 = Math.max(i, x1 - Math.floor(12 * zoom * k));
      }
    }
    const d = cx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    let lowest = 9;
    for (let i = 0; i < d.length; i += 4) lowest = Math.min(lowest, 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]));
    return 1.05 / (lowest + 0.05);
  }, { shot, pad, width: box.width, zoom, end });
}

// What this engine does with <input type="date"> (or another `type`: Safari draws month as plain text, for one). Chromium and WebKit on macOS draw a native control whose segments CSS can
// reach (::-webkit-datetime-edit-*). Firefox draws a native control and ignores those, so it keeps its own look (full ink).
// An engine with no native date control reports type "text" and shows an empty text box, with nothing to style (the Linux
// WebKit build CI runs seems to be one: an empty date field there has no pixels of text at all).
async function dateSupport(page, type = "date") {
  return page.evaluate((type) => {
    const i = document.createElement("input");
    i.type = type;
    const ua = navigator.userAgent;
    // WebKit on Linux (the build CI runs) draws an empty date field with no text in it at all: observed in CI on 2026-12-18, a
    // 1.00:1 reading where Chromium, Firefox and WebKit on macOS read 4.76 or 17.83. Named narrowly so that an empty field
    // going blank in any other engine still fails.
    const blankWhenEmpty = /Linux/.test(navigator.platform) && /AppleWebKit/.test(ua) && !/Chrome|Chromium|Firefox/.test(ua);
    return { native: i.type === type, segments: CSS.supports("selector(::-webkit-datetime-edit-month-field)"), blankWhenEmpty };
  }, type);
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
