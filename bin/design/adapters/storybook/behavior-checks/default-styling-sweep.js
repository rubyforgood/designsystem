// A sweep, not a component: every story, everything a component draws. Rule CMP-100 (a component draws no
// browser-default control or text). It exists because the date range picker's trigger was the browser's gray
// default button (`<rfg-button>` takes its styles from the document, and the picker's shadow root kept them
// out), and nothing looked at what was drawn. axe, the keyboard audit and the other behavior checks all passed.
//
// On each story it sets the page's own font to Georgia first, so a component that forgot to set its own
// typeface draws in Georgia and is caught; with the host page's font left alone it would inherit that and pass.
// It looks only inside `rfg-*` elements and the panels they open (a popover moves its panel out to <body>), so
// text a story writes itself is not blamed on a component. Then it
// opens every popover, menu, combobox and date picker it can find (up to three triggers) and looks again, because
// a panel is drawn only when open. Three kinds of finding:
//   - text, or a field's value, in a font other than the system typeface (`--font-sans`, or a monospace one);
//     a button that holds only an icon draws no text and is skipped
//   - a button in the browser's default look: its gray fill, or an outset border
//   - an input, select or textarea with the browser's inset border
//
// Entries are made from the built Storybook's index, so a new story is swept without anyone listing it. A story
// with no `rfg-*` element reports "nothing to look at" and passes; each result line counts the elements looked at,
// so a run that looked at nothing anywhere would show it.
const fs = require("fs");
const path = require("path");
// STORYBOOK_DIR is where the build under test is; the mutant runner builds into its own.
const INDEX = path.join(process.env.STORYBOOK_DIR || path.resolve(__dirname, "../../../../../storybook-static"), "index.json");
const stories = fs.existsSync(INDEX)
  ? Object.values(JSON.parse(fs.readFileSync(INDEX, "utf8")).entries).filter((e) => e.type === "story")
  : [];

// Run in the page. Returns { looked, findings }.
const scan = () => {
  const sans = getComputedStyle(document.documentElement).getPropertyValue("--font-sans").split(",")[0].trim().replace(/["']/g, "");
  const SKIP = new Set(["script", "style", "svg", "path", "link", "meta", "title", "head", "html", "defs", "use", "circle", "rect", "g", "line", "polyline", "polygon", "slot", "br"]);
  const NO_TEXT_INPUT = new Set(["radio", "checkbox", "hidden", "range", "color", "file"]);
  const isRfg = (el) => el.localName && el.localName.startsWith("rfg-");
  // A popover moves its panel out to <body> while it is open, so the panel is no longer inside any `rfg-*`
  // element. It is still a component's, and is found through the `aria-controls` of a control inside one.
  const panels = [];
  const collect = (root) => {
    for (const el of root.querySelectorAll("*")) {
      if (el.shadowRoot) collect(el.shadowRoot);
      const id = el.getAttribute && el.getAttribute("aria-controls");
      if (!id) continue;
      for (let n = el; n; n = n.parentNode || n.host) {
        if (n.nodeType === 1 && isRfg(n)) {
          const panel = document.getElementById(id) || (el.getRootNode().getElementById && el.getRootNode().getElementById(id));
          if (panel) panels.push(panel);
          break;
        }
      }
    }
  };
  collect(document);
  // Inside a component: it, or an ancestor in the flat tree, is an `rfg-*` element, or it is in an open panel.
  const insideRfg = (el) => {
    for (let n = el; n; n = n.parentNode || n.host) if (n.nodeType === 1 && (isRfg(n) || panels.includes(n))) return true;
    return false;
  };
  const findings = [];
  let looked = 0;
  const seen = new Set();
  const walk = (root) => {
    for (const el of root.querySelectorAll("*")) {
      if (el.shadowRoot) walk(el.shadowRoot);
      if (seen.has(el)) continue;
      seen.add(el);
      const tag = el.localName;
      if (SKIP.has(tag) || !insideRfg(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const c = getComputedStyle(el);
      if (c.visibility === "hidden") continue;
      looked++;
      const type = el.getAttribute("type");
      const name = tag + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).join(".") : "") + (type ? `[type=${type}]` : "");
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const isField = ["input", "select", "textarea"].includes(tag) && !NO_TEXT_INPUT.has(type);
      const drawsText = hasText || isField;
      if (drawsText && !el.shadowRoot && !c.fontFamily.includes(sans) && !/mono|courier|menlo|monaco/i.test(c.fontFamily)) {
        findings.push(`${name} draws text in ${c.fontFamily.split(",")[0]}`);
      }
      if (tag === "button" || (tag === "input" && ["button", "submit", "reset"].includes(type))) {
        if (c.backgroundColor === "rgb(239, 239, 239)" || /outset|inset|groove|ridge/.test(c.borderTopStyle)) findings.push(`${name} is the browser's default button`);
      }
      if (["input", "select", "textarea"].includes(tag) && /inset|groove|ridge/.test(c.borderTopStyle)) findings.push(`${name} has the browser's inset border`);
    }
  };
  walk(document);
  return { looked, findings: [...new Set(findings)] };
};

const TRIGGERS = [
  "rfg-popover [slot=trigger] .control",
  "rfg-menu [slot=trigger] .control",
  "rfg-combobox .rfg-combobox-box",
  "rfg-date-range-picker rfg-button .control",
  "rfg-modal [slot=trigger] .control",
].join(", ");

const run = async (page) => {
  await page.evaluate(async () => {
    const hosts = [...document.querySelectorAll("*")].filter((e) => e.localName.startsWith("rfg-"));
    await Promise.all(hosts.map((h) => customElements.whenDefined(h.localName)));
    await Promise.all(hosts.map((h) => h.updateComplete).filter(Boolean));
    document.body.style.fontFamily = "Georgia, serif";
  });
  const closed = await page.evaluate(scan);
  let looked = closed.looked;
  const findings = [...closed.findings];
  const triggers = page.locator(TRIGGERS);
  const n = Math.min(await triggers.count(), 3);
  for (let i = 0; i < n; i++) {
    try {
      await triggers.nth(i).click({ timeout: 1500 });
      await page.waitForTimeout(300);
      const opened = await page.evaluate(scan);
      looked += opened.looked;
      for (const f of opened.findings) if (!findings.includes(f)) findings.push(f);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
    } catch (e) {
      // A trigger that cannot be clicked here (covered, or gone after the last panel closed) is skipped; the
      // closed-state scan above still counts.
    }
  }
  // CHECK no-browser-default-styling
  return [{
    name: looked ? "no component draws the browser's default control or text" : "nothing to look at on this story",
    ok: findings.length === 0,
    detail: findings.length ? findings.join("; ") : `${looked} element(s) looked at`,
  }];
};

module.exports = stories.map((s) => ({ id: s.id, tag: null, run }));
