// A sweep, not a component: every story, under a page CSS reset. Rule PAT-072 (a component's look survives the page's
// reset). A page's own rules beat a component's `::slotted` rules, and a reset zeroes padding, margin and borders and
// takes away list bullets and link colors, so what a component styles on children the page wrote is the first thing a
// reset erases. This takes each story, reads the computed style of every element the component styles, adds a reset
// shaped like Tailwind's preflight in `@layer base`, and reads them again.
//
// "An element the component styles" is one a `::slotted(...)` rule of its host matches, or one a rule in a style
// sheet in the page that names an `rfg-` element or class matches (a light-DOM component injects its own sheet), and
// only the properties those rules declare are compared. What the component never declares is the page's, and a reset
// is allowed to change it.
//
// The reset is in `@layer base`, as Tailwind's is: an app that resets without layers would beat a component in more
// places than this reads. What the reset does not touch (font-size, say) is not checked.
const fs = require("fs");
const path = require("path");

// STORYBOOK_DIR is where the build under test is, when it is not the one in the repository root (the mutant runner builds into its own).
const INDEX = path.join(process.env.STORYBOOK_DIR || path.resolve(__dirname, "../../../../../storybook-static"), "index.json");
const stories = fs.existsSync(INDEX)
  ? Object.values(JSON.parse(fs.readFileSync(INDEX, "utf8")).entries).filter((e) => e.type === "story")
  : [];

const RESET = `@layer base {
  *, ::before, ::after { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid; }
  a { color: inherit; text-decoration: inherit; }
  button, input, select, optgroup, textarea { font: inherit; color: inherit; background-color: transparent; border-radius: 0; }
  ol, ul, menu { list-style: none; }
  h1, h2, h3, h4, h5, h6 { font-size: inherit; font-weight: inherit; }
  img, svg, video, canvas, audio, iframe, embed, object { display: block; }
}`;
const PROPS = ["margin-top", "margin-right", "margin-bottom", "margin-left", "padding-top", "padding-right", "padding-bottom", "padding-left",
  "color", "text-decoration-line", "background-color", "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
  "list-style-type", "border-top-left-radius", "display"];

// What the component says it styles: for each element, the properties a matching rule of the component declares. A reset
// that changes a property the component never declared (a paragraph's default margin, an input's default padding) has
// changed the page's own default, not the component's look, so only declared properties are compared.
const snapshot = (page, PROPS) => page.evaluate((PROPS) => {
  const root = document.querySelector("#storybook-root");
  const hosts = [...root.querySelectorAll("*")].filter((e) => e.localName.startsWith("rfg-"));
  const declared = new Map(); // element -> Set of longhand property names
  const note = (e, rule) => { const set = declared.get(e) || new Set(); for (const n of rule.style) set.add(n); declared.set(e, set); };
  // Hover, focus and press are momentary, so a rule written for them is read as a rule for the element. :disabled is not: it is
  // true or false for each element in the story, so a rule for it is matched against the elements that really are disabled
  // (stripping it made a disabled-look rule read as a background on every enabled input too).
  // A selector list split at its own commas only. A comma inside :where(...), :not(...) or [...] belongs to that function, and
  // splitting there left pieces the browser auto-closes into other selectors (":where(a > input:not([type=x])" is read as a
  // complete selector), so a rule for a disabled input read as a rule for every input.
  const topLevel = (list) => { const out = []; let depth = 0, start = 0; for (let i = 0; i < list.length; i++) { const ch = list[i]; if (ch === "(" || ch === "[") depth++; else if (ch === ")" || ch === "]") depth--; else if (ch === "," && depth === 0) { out.push(list.slice(start, i)); start = i + 1; } } out.push(list.slice(start)); return out; };
  const stripState = (s) => s.replace(/:(hover|focus-visible|focus|active|focus-within|checked)/g, "");
  const flat = (rules) => rules.flatMap((r) => (r.cssRules && !r.selectorText ? flat([...r.cssRules]) : [r]));
  for (const h of hosts) {
    if (!h.shadowRoot) continue;
    const sheets = [...h.shadowRoot.adoptedStyleSheets, ...[...h.shadowRoot.querySelectorAll("style")].map((s) => s.sheet)].filter(Boolean);
    for (const sh of sheets) {
      let rules = [];
      try { rules = flat([...sh.cssRules]); } catch { continue; }
      for (const r of rules) {
        for (const m of (r.selectorText || "").matchAll(/::slotted\(([^)]+)\)/g)) { try { for (const c of h.children) if (c.matches(stripState(m[1]))) note(c, r); } catch {} }
      }
    }
  }
  for (const sh of document.styleSheets) {
    if (sh.ownerNode && sh.ownerNode.id === "reset-sweep") continue;
    let rules = [];
    try { rules = flat([...sh.cssRules]); } catch { continue; }
    for (const r of rules) {
      if (!r.selectorText || !/rfg-/.test(r.selectorText)) continue;
      for (const sel of topLevel(r.selectorText).filter((x) => /rfg-/.test(x))) { try { for (const e of root.querySelectorAll(stripState(sel.trim()))) if (!e.localName.startsWith("rfg-")) note(e, r); } catch {} }
    }
  }
  const out = [];
  for (const [e, names] of declared) {
    const c = getComputedStyle(e);
    const host = hosts.find((h) => h.contains(e));
    const props = PROPS.filter((k) => names.has(k));
    out.push([`${host ? host.localName : "?"} > ${e.localName}${e.getAttribute("role") ? "[role=" + e.getAttribute("role") + "]" : ""}`, Object.fromEntries(props.map((k) => [k, c.getPropertyValue(k)]))]);
  }
  return out;
}, PROPS);

const run = async (page) => {
  await page.evaluate(async () => {
    const root = document.querySelector("#storybook-root");
    const hosts = [root, ...root.querySelectorAll("*")].filter((e) => e.localName.startsWith("rfg-"));
    await Promise.all(hosts.map((h) => customElements.whenDefined(h.localName)));
    await Promise.all(hosts.map((h) => h.updateComplete).filter(Boolean));
  });
  const before = await snapshot(page, PROPS);
  await page.addStyleTag({ content: RESET }).then((h) => h.evaluate((n) => { n.id = "reset-sweep"; }));
  await page.waitForTimeout(80);
  const after = await snapshot(page, PROPS);
  const changed = [];
  // The snapshots list the same elements in the same order; compare them pairwise.
  for (let i = 0; i < before.length && i < after.length; i++) {
    const d = Object.keys(before[i][1]).filter((k) => before[i][1][k] !== after[i][1][k]).map((k) => `${k} ${before[i][1][k]} to ${after[i][1][k]}`);
    if (d.length) changed.push(`${before[i][0]}: ${d.slice(0, 3).join(", ")}`);
  }
  // CHECK survives-reset
  return [{
    name: before.length ? "what the component styles looks the same under a page reset" : "nothing the component styles on this story",
    ok: changed.length === 0,
    detail: changed.length ? [...new Set(changed)].slice(0, 3).join("; ") : `${before.length} element(s) read`,
  }];
};

module.exports = stories.map((s) => ({ id: s.id, tag: null, run }));
