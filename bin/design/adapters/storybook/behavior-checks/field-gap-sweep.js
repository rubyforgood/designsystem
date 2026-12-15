// A sweep, not a component: every story, every `rfg-field` that has something after it in the same parent. Rule
// CMP-102 (stacked fields are one field gap apart). It exists because the form stories (the autosave and form
// validation patterns, the error summary's form) stacked their fields with nothing between them, so the page
// the system shows as its own example looked cramped, and the system already names the value
// (`--spacing-field-gap`, FND-010). Components set no margin of their own (CMP-098), so the gap is the page's to
// supply, and the stories are the page.
//
// On each story it finds every `rfg-field` in the story's root whose next visible sibling is another box, and
// reads the space between the field's bottom edge and that sibling's top edge. Less than the token's value is a
// finding. A field that is last in its parent, or beside another in a row, is not read.
//
// Entries are made from the built Storybook's index, so a new story is swept without anyone listing it.
const fs = require("fs");
const path = require("path");
// STORYBOOK_DIR is where the build under test is; the mutant runner builds into its own.
const INDEX = path.join(process.env.STORYBOOK_DIR || path.resolve(__dirname, "../../../../../storybook-static"), "index.json");
const stories = fs.existsSync(INDEX)
  ? Object.values(JSON.parse(fs.readFileSync(INDEX, "utf8")).entries).filter((e) => e.type === "story")
  : [];

const scan = () => {
  const root = document.querySelector("#storybook-root") || document.body;
  // The token's value in pixels: a probe element takes the custom property as its height.
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;height:var(--spacing-field-gap)";
  document.body.appendChild(probe);
  const gap = probe.getBoundingClientRect().height;
  probe.remove();
  const findings = [];
  let looked = 0;
  for (const field of root.querySelectorAll("rfg-field")) {
    const a = field.getBoundingClientRect();
    if (!a.height) continue;
    let next = field.nextElementSibling;
    while (next && !next.getBoundingClientRect().height) next = next.nextElementSibling;
    if (!next) continue;
    const n = next.getBoundingClientRect();
    if (n.top < a.bottom - 1) continue; // beside it, in a row
    looked++;
    const space = Math.round((n.top - a.bottom) * 10) / 10;
    if (space < gap - 0.5) findings.push(`${next.localName} is ${space}px below a field (the field gap is ${gap}px)`);
  }
  return { looked, gap, findings: [...new Set(findings)] };
};

const run = async (page) => {
  await page.evaluate(async () => {
    const hosts = [...document.querySelectorAll("*")].filter((e) => e.localName.startsWith("rfg-"));
    await Promise.all(hosts.map((h) => customElements.whenDefined(h.localName)));
    await Promise.all(hosts.map((h) => h.updateComplete).filter(Boolean));
  });
  const { looked, gap, findings } = await page.evaluate(scan);
  // CHECK field-gap
  return [{
    name: looked ? "stacked fields are a field gap apart" : "nothing to look at on this story",
    ok: findings.length === 0 && gap > 0,
    detail: findings.length ? findings.join("; ") : gap > 0 ? `${looked} field(s) looked at, field gap ${gap}px` : "the field gap token is not defined",
  }];
};

module.exports = stories.map((s) => ({ id: s.id, tag: null, run }));
