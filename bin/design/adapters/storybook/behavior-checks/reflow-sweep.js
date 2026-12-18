// A sweep, not a component: every story, at 320 by 640. Rule RSP-002 (the page never scrolls sideways at 320 pixels).
// reflow-audit.js reads whole pages of an app; the component stories are not pages of an app, so no audit read them at
// 320 until 2026-12. Reading them found three components that did not fit: the page tabs and the pagination (a row of
// links that never wrapped, 436 and 452px wide) and the panel tabs with more than a few tabs (546px for seven).
//
// How it measures, as reflow-audit.js does and for the same reason: it does what a person does, a sideways wheel gesture,
// and reads where the page ended up. A root `scrollWidth` also counts content clipped by `overflow-x: clip`, which nobody
// can scroll to. A table or any other content that scrolls inside its own container does not move the page.
//
// Entries are made from the built Storybook's index, so a new story is swept without anyone listing it.
const fs = require("fs");
const path = require("path");
// STORYBOOK_DIR is where the build under test is; the mutant runner builds into its own.
const INDEX = path.join(process.env.STORYBOOK_DIR || path.resolve(__dirname, "../../../../../storybook-static"), "index.json");
const stories = fs.existsSync(INDEX)
  ? Object.values(JSON.parse(fs.readFileSync(INDEX, "utf8")).entries).filter((e) => e.type === "story")
  : [];

const run = async (page) => {
  const original = page.viewportSize();
  let r;
  try {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(async () => {
      const hosts = [...document.querySelectorAll("*")].filter((e) => e.localName.startsWith("rfg-"));
      await Promise.all(hosts.map((h) => customElements.whenDefined(h.localName)));
      await Promise.all(hosts.map((h) => h.updateComplete).filter(Boolean));
    });
    await page.waitForTimeout(250);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(160, 300);
    await page.mouse.wheel(2000, 0);
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({ moved: window.scrollX, wide: document.documentElement.scrollWidth, view: document.documentElement.clientWidth }));
  } finally {
    await page.setViewportSize(original);
  }
  // CHECK page-no-sideways-scroll
  return [{
    name: "at 320 pixels wide the page does not scroll sideways",
    ok: r.moved === 0,
    detail: r.moved === 0 ? `did not move (content ${r.wide}px in a ${r.view}px window)` : `moved ${r.moved}px sideways (content ${r.wide}px in a ${r.view}px window)`,
  }];
};

module.exports = stories.map((s) => ({ id: s.id, tag: null, run }));
