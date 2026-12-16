// AUDIT-READS: RENDER
// Reads every page at 320 CSS pixels wide and finds text that a container cuts off with nothing to say it was cut.
//
// What goes wrong, and who it fails: a label, a name or a sentence that stops at the edge of its box, with no ellipsis and no
// scrollbar, so the person reading it has no sign that anything is missing and no way to reach the rest. WCAG 1.4.10 asks that
// content be presented "without loss of information or functionality". A deliberate cut that ends in an ellipsis, or in a
// line clamp, says so, and is not reported.
//
// How it works: for every element that clips its own overflow (`overflow` hidden or clip, in either axis) and is large enough
// to show something, it asks each text node inside it where the text is drawn (`Range.getClientRects`), and reports the box if
// a piece of text lies past the box's edge on a clipped axis. It reads the text and not the box's `scrollWidth`: a box that
// clips a decoration, an icon or an image has nothing a person needed, and a box that is simply collapsed (a closed
// disclosure panel with no height) has nothing showing at all. It is silent when the clipping axis is the inline one and the box
// has `text-overflow: ellipsis`, or when the block axis has a line clamp.
//
// What it does not check: the second half of RSP-011, that the full text can be reached (a tooltip, a title, a control that
// expands). Whether a person can reach it is a question about the page's behavior and stays manual. It reads the page at rest,
// not a carousel's off-screen slide or text that only a script clips, and a closed panel is skipped by its height, so a
// collapsed panel with a few pixels of height can be missed.
//
// Reads from an adapter, all optional:
//   CLIPPED_WIDTHS   () => widths   default [320]     also the WIDTHS env var, "320,640"
//   CLIPPED_PAGES    () => paths    default: every target
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : adapter.CLIPPED_WIDTHS ? adapter.CLIPPED_WIDTHS() : [320];
const PAGES = adapter.CLIPPED_PAGES ? adapter.CLIPPED_PAGES() : targets().map((t) => t.path);

// Runs in the page. Returns { boxes, cut } where boxes is the number of clipping boxes with text it read and cut the boxes
// that hide text with nothing to say so.
const READ = () => {
  const SLACK = 2; // pixels of text past the edge that are rounding and glyph overhang, not a cut
  const name = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "");
  const clips = (v) => v === "hidden" || v === "clip";
  const shown = (el) => {
    const cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden" && !el.closest("[hidden], [inert]");
  };
  // Text a screen reader alone reads is drawn in a box a pixel across on purpose.
  const textNodes = (box) => {
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    const out = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.trim()) continue;
      const p = n.parentElement;
      if (!p || !shown(p)) continue;
      const r = p.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) continue;
      out.push(n);
    }
    return out;
  };
  let boxes = 0;
  const cut = [];
  for (const box of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(box);
    const clipX = clips(cs.overflowX);
    const clipY = clips(cs.overflowY);
    if (!clipX && !clipY) continue;
    if (!shown(box)) continue;
    const b = box.getBoundingClientRect();
    // A box with no room is closed, not clipping: a collapsed panel, a drawer off to the side.
    if (b.width < 4 || b.height < 4) continue;
    const texts = textNodes(box);
    if (!texts.length) continue;
    boxes++;
    // The edge of what the box shows, inside its border.
    const left = b.left + box.clientLeft;
    const top = b.top + box.clientTop;
    const right = left + box.clientWidth;
    const bottom = top + box.clientHeight;
    let past = null;
    for (const t of texts) {
      const range = document.createRange();
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) {
        if (!r.width || !r.height) continue;
        if (clipX && (r.right > right + SLACK || r.left < left - SLACK)) past = past || { axis: "x", text: t.textContent.trim() };
        if (clipY && (r.bottom > bottom + SLACK || r.top < top - SLACK)) past = past || { axis: "y", text: t.textContent.trim() };
      }
      if (past) break;
    }
    if (!past) continue;
    // Says it was cut: an ellipsis on the line, or a line clamp on the block.
    const ellipsis = past.axis === "x" && cs.textOverflow === "ellipsis";
    const clamp = past.axis === "y" && ((cs.webkitLineClamp && cs.webkitLineClamp !== "none") || (cs.lineClamp && cs.lineClamp !== "none"));
    if (ellipsis || clamp) continue;
    cut.push(`${name(box)} cuts "${past.text.slice(0, 28)}${past.text.length > 28 ? "…" : ""}" (${past.axis === "x" ? "sideways" : "downward"})`);
  }
  return { boxes, cut };
};

(async () => {
  const browser = await chromium.launch();
  const findings = [];
  let pages = 0, boxes = 0;
  const [email] = RUNS[0];
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 640 } });
    const page = await context.newPage();
    await signIn(page, email);
    for (const path of PAGES) {
      const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 25000 }).catch(() => null);
      if (!res || res.status() >= 400) continue;
      await page.waitForTimeout(200);
      pages++;
      const r = await page.evaluate(READ);
      boxes += r.boxes;
      // CHECK clipped-text-says-so
      for (const c of r.cut) findings.push({ where: `${path} at ${width}px`, why: c });
    }
    await context.close();
  }
  await browser.close();

  console.log(`\n${pages} page view(s) read, ${boxes} clipping box(es) with text read at ${WIDTHS.join(", ")}px`);
  console.log(`\n-- text cut off with nothing to say so (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.where}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every box that clips text ends it in an ellipsis or a clamp, or shows all of it");
  process.exitCode = findings.length ? 1 : 0;
})();
