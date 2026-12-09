// Shared by the behavior checks for components that can start open (disclosure, conditional
// reveal). A check that reads the state after the page has loaded cannot see a flash: a component
// that renders closed and opens a moment later passes it. This one reloads the story with a
// recorder that samples every animation frame from the start, and fails if any frame had the
// component rendered but not open.
//
// firstPaint(page, { tag, rendered, open, name }) -> { name, ok, detail }. `rendered` and `open` run
// in the page, take the element and return a boolean: `rendered` is true once the component has
// drawn itself, `open` is true when what the markup asked for is showing.

async function firstPaint(page, { tag, rendered, open, name }) {
  await page.addInitScript(
    ([tag, renderedSrc, openSrc]) => {
      const isRendered = new Function(`return (${renderedSrc})`)();
      const isOpen = new Function(`return (${openSrc})`)();
      window.__frames = [];
      let n = 0;
      const tick = () => {
        const el = document.querySelector(tag);
        if (el && isRendered(el)) window.__frames.push(isOpen(el));
        if (++n < 180) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    [tag, rendered.toString(), open.toString()],
  );
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.__frames.length > 0, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const frames = await page.evaluate(() => window.__frames);
  const closed = frames.filter((f) => !f).length;
  return {
    name,
    ok: frames.length > 0 && closed === 0,
    detail: frames.length === 0 ? "the component was never seen rendered" : `${frames.length} frame(s) with the component drawn, ${closed} not open`,
  };
}

module.exports = { firstPaint };
