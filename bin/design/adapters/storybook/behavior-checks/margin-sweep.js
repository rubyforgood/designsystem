// A sweep, not a component: every story, every `rfg-*` element on it. Rule PAT-071 (a component sets no margin on its
// own outer element). The page places a component; a margin on the element itself adds to whatever gap the page
// already chose, and the two are never the same twice. Margins on elements inside a component are its own business.
//
// The entries are made from the built Storybook's index, so a new story is swept without anyone listing it. A story
// with no `rfg-*` element on it reports "nothing to measure" and passes: the count of elements measured is in each
// line, and a run where it is zero everywhere is a run that looked at nothing.
const fs = require("fs");
const path = require("path");

// STORYBOOK_DIR is where the build under test is, when it is not the one in the repository root (the mutant runner builds into its own).
const INDEX = path.join(process.env.STORYBOOK_DIR || path.resolve(__dirname, "../../../../../storybook-static"), "index.json");
const stories = fs.existsSync(INDEX)
  ? Object.values(JSON.parse(fs.readFileSync(INDEX, "utf8")).entries).filter((e) => e.type === "story")
  : [];

const check = async () => {
  const root = document.querySelector("#storybook-root");
  const hosts = [root, ...root.querySelectorAll("*")].filter((e) => e.localName.startsWith("rfg-"));
  await Promise.all(hosts.map((h) => customElements.whenDefined(h.localName)));
  await Promise.all(hosts.map((h) => h.updateComplete).filter(Boolean));
  const withMargin = hosts.filter((h) => {
    const c = getComputedStyle(h);
    return [c.marginTop, c.marginRight, c.marginBottom, c.marginLeft].some((m) => m !== "0px");
  });
  // CHECK no-outer-margin
  return [{
    name: hosts.length ? "no component sets a margin on its own element" : "nothing to measure on this story",
    ok: withMargin.length === 0,
    detail: withMargin.length
      ? `${withMargin.map((h) => { const c = getComputedStyle(h); return `<${h.localName}> margin ${c.marginTop} ${c.marginRight} ${c.marginBottom} ${c.marginLeft}`; }).join("; ")}`
      : `${hosts.length} element(s) measured`,
  }];
};

module.exports = stories.map((s) => ({ id: s.id, tag: null, check }));
