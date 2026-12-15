// A sweep, not a component: every story, every box a component lays out in a row or column with a gap. Rule
// CMP-101 (a component draws no space for something it does not show). It exists because `<rfg-button>` put its
// empty icon slot in a flex container with a gap, so a text-only button drew its label 6px off center; the same
// slot was then found in the callout, the flash message and the status pill. A flex container puts its `gap`
// between its items, and an element with nothing in it is still an item.
//
// On each story it walks every `rfg-*` element and its shadow root. A flex or grid container with a gap that is
// laid out (it has a size) is looked at; an item that is laid out as a box but has no size along the gap's
// direction is a finding, because the gap beside it is drawn for nothing. Items with `display: none` or
// `display: contents` take no gap and are not findings. A grid is read along its columns only.
//
// Entries are made from the built Storybook's index, so a new story is swept without anyone listing it. Each
// result line counts the containers looked at, so a run that looked at nothing anywhere would show it.
const fs = require("fs");
const path = require("path");
// STORYBOOK_DIR is where the build under test is; the mutant runner builds into its own.
const INDEX = path.join(process.env.STORYBOOK_DIR || path.resolve(__dirname, "../../../../../storybook-static"), "index.json");
const stories = fs.existsSync(INDEX)
  ? Object.values(JSON.parse(fs.readFileSync(INDEX, "utf8")).entries).filter((e) => e.type === "story")
  : [];

// Run in the page. Returns { looked, findings }.
const scan = () => {
  const isRfg = (el) => el.localName && el.localName.startsWith("rfg-");
  const inside = (el) => {
    for (let n = el; n; n = n.parentNode || n.host) if (n.nodeType === 1 && isRfg(n)) return true;
    return false;
  };
  const label = (el) => el.localName + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).join(".") : "");
  const findings = [];
  let looked = 0;
  const walk = (root) => {
    for (const el of root.querySelectorAll("*")) {
      if (el.shadowRoot) walk(el.shadowRoot);
      if (!inside(el)) continue;
      const c = getComputedStyle(el);
      if (!/flex|grid/.test(c.display)) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const column = c.display.includes("flex") && c.flexDirection.startsWith("column");
      if (!(parseFloat(column ? c.rowGap : c.columnGap) > 0)) continue;
      // What the container lays out: its element children, text beside them (an anonymous item), and what a
      // `display: contents` child (a slot) passes through, which is its assigned nodes.
      const parts = [];
      const collect = (node) => {
        for (const k of node.childNodes) {
          if (k.nodeType === 3) { if (k.textContent.trim()) parts.push(null); continue; }
          if (k.nodeType !== 1) continue;
          const kc = getComputedStyle(k);
          if (kc.display === "none" || kc.position === "absolute" || kc.position === "fixed") continue;
          if (kc.display === "contents") {
            if (k.localName === "slot") for (const a of k.assignedNodes({ flatten: true })) { if (a.nodeType === 3 ? a.textContent.trim() : true) parts.push(a.nodeType === 1 ? a : null); }
            else if (!k.shadowRoot) collect(k); // a host with a shadow root draws its children where its own slots put them
            continue;
          }
          parts.push(k);
        }
      };
      collect(el);
      const items = parts.filter(Boolean);
      if (parts.length < 2) continue;
      looked++;
      for (const k of items) {
        const r = k.getBoundingClientRect();
        if (column ? r.height < 1 : r.width < 1) findings.push(`${label(k)} in ${label(el)}`);
      }
    }
  };
  walk(document);
  return { looked, findings: [...new Set(findings)] };
};

const run = async (page) => {
  await page.evaluate(async () => {
    const hosts = [...document.querySelectorAll("*")].filter((e) => e.localName.startsWith("rfg-"));
    await Promise.all(hosts.map((h) => customElements.whenDefined(h.localName)));
    await Promise.all(hosts.map((h) => h.updateComplete).filter(Boolean));
  });
  const { looked, findings } = await page.evaluate(scan);
  // CHECK no-empty-gap
  return [{
    name: looked ? "no component draws a gap beside an empty item" : "nothing to look at on this story",
    ok: findings.length === 0,
    detail: findings.length ? findings.join("; ") : `${looked} container(s) looked at`,
  }];
};

module.exports = stories.map((s) => ({ id: s.id, tag: null, run }));
