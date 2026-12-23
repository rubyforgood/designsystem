// AUDIT-READS: RENDER
// Copy audit, reimplemented against rendered pages instead of Rails/ERB source.
//
// Phase 3 of the genericization plan. copy-audit.rb's checks split cleanly into two halves: the
// *rules* (WCAG 2.4.4 vague links, WCAG 1.3.3 sensory instructions, gendered/ableist wording,
// politeness filler, shouting) are plain English-language regexes with zero Human Essentials
// content in them at all -- and the *extraction* (grep app/views for `label: "..."`, recognize
// Rails helper calls like `link_to`/`essentials_link_button`, walk config/locales/**/*.yml) is
// entirely Rails-specific.
//
// This keeps the rules, unmodified in substance, and replaces the extraction: crawl every screen
// the adapter knows about, in a real browser, and read the *rendered* text -- link labels,
// aria-labels, and every element's own direct text. Works against any app the adapter points at,
// because "what does the page say" doesn't care what rendered it.
//
// What's deliberately not carried over: the `hint without a full stop` check, which depended on
// Rails form builder's `hint:` key -- a Local semantic category with no generic DOM equivalent.
// A team adopting this could reinstate it by convention (e.g. `[data-hint]`) if they want it.
//
// Usage: pw bin/design/copy-audit.js [--verbose]
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, visit, RUNS, BASE } = adapter;

// House-style decisions, as an optional adapter export (the rules leave them to the adopting team).
// Without it the audit behaves as it always has.
//   COPY = { allowPlease: true,         // COPY-006: the house style keeps "please"; the check does nothing
//            acronyms: ["NDBN", ...],   // COPY-007: real all-caps acronyms, beyond the generic list
//            genericButtons: ["ok"],    // COPY-008: button labels that name no action (default: "submit" only)
//            allowLinks: ["learn more"],// COPY-001: link texts that are acceptable in this product
//            myInControls: true,        // COPY-010: "my"/"I" is allowed in button, label and legend text
//            firstPerson: "allow",      // COPY-010/011: the product chose a first-person voice; both checks do nothing
//            firstPersonPaths: ["^/welcome", ...],  // COPY-011: screens that are letters, where "we" has a sender
//            allowedFirstPerson: ["^We.ll review"], // COPY-011: strings where "we" names a party acting for the reader
//            allowEmoji: true }         // CMP-008: the product shows user-written text that may hold emoji; the check does nothing
const COPY = { allowPlease: false, acronyms: [], genericButtons: [], allowLinks: [], myInControls: false, firstPerson: "flag",
  firstPersonPaths: [], allowedFirstPerson: [], allowEmoji: false, ...(adapter.COPY || {}) };
const GENERIC_BUTTONS = new Set(["submit", ...COPY.genericButtons.map((b) => b.toLowerCase())]);
const ALLOWED_LINKS = new Set(COPY.allowLinks.map((l) => l.toLowerCase()));
const FIRST_PERSON_PATHS = COPY.firstPersonPaths.map((p) => new RegExp(p));
const ALLOWED_FIRST_PERSON = COPY.allowedFirstPerson.map((p) => new RegExp(p, "i"));
// First-person plural. "us" is matched lowercase only, so the country code US is not one.
const FIRST_PLURAL = /\b(?:we|we're|we've|we'll|our|ours)\b/i;
const FIRST_PLURAL_US = /\bus\b/;
// First-person singular, and the second person it must not be mixed with (COPY-010).
const FIRST_SINGULAR = { test: (t) => /\b(?:my|me|mine)\b/i.test(t) || /\bI\b/.test(t) };
const SECOND = /\b(?:you|your|yours)\b/i;
const CONTROL_TAGS = new Set(["button", "label", "legend", "option", "summary"]);

const VERBOSE = process.argv.includes("--verbose");

// COPY-018. A message that states a fault about the attribute ("Name can't be blank", "Email is invalid")
// instead of an instruction ("Enter a project name"), or blames or apologizes. The same two patterns as
// form-flow-audit.js, which is the source of the list: each audit here is one self-contained file that is
// copied beside an adapter, so the list is repeated rather than shared. error-wording-sync-check.js fails
// CI if the two drift apart.
const FRAMEWORK_DEFAULT = /\b(?:can['\u2019]t|cannot|can not) be (?:blank|empty)\b|\bmust exist\b|\bis (?:invalid|required|not a number|not included in the list|too (?:short|long))\b|\bmust be filled out\b/i;
const BLAMING = /\b(?:valid|invalid|oops|sorry|you forgot|illegal|forbidden|prohibited)\b/i;
const badWording = (t) => FRAMEWORK_DEFAULT.test(t) || BLAMING.test(t);

// WCAG 2.4.4 Link Purpose. Unmodified from copy-audit.rb.
const VAGUE_LINK = /^[\s"'(]*(?:click here|here|this link|read more|learn more|more info(?:rmation)?|see more|more|details|click|link|this|go here|continue)[\s"'.,!)]*$/i;

// WCAG 1.3.3 Sensory Characteristics: instructions must not depend on shape, size or position.
// A comparative "below/above" ("items below their recommended quantity") is not spatial; the
// lookahead is what tells them apart -- unmodified from copy-audit.rb.
const COMPARATIVE = String.raw`(?!\s+(?:the|their|its|his|her|your|our|an?|\d|minimum|maximum|recommended|average|target|cost|zero)\b)`;
const SENSORY = new RegExp(
  String.raw`\b(?:link|button|field|form|table|box|section|menu|item|list|option|row|card|step|question|answer|column|panel|tab|chart)s?\s+(?:below|above)\b` + COMPARATIVE +
  `|` + String.raw`\b(?:see|shown|listed|click|choose|select|pick|enter|fill|use|check|review|complete)\s+(?:below|above)\b` + COMPARATIVE +
  `|` + String.raw`\bthe\s+\w+s?\s+(?:below|above)\b` + COMPARATIVE +
  `|` + String.raw`\bto\s+the\s+(?:left|right)\b` +
  `|` + String.raw`\bthe\s+(?:green|red|blue|round|square)\s+(?:button|link|box)\b`,
  "i"
);

const GENDERED = /\b(?:he\/she|s\/he|his\/her|him\/her|he\s+or\s+she|his\s+or\s+her)\b|\b(?:chairman|chairwoman|manpower|man-hours|mankind|manned|salesman|salesmen)\b|\bguys\b/i;

const ABLEIST = /\b(?:crazy|insane|insanely|lame|dumb|idiotic|moronic|psycho|schizophrenic|spaz)\b|\bsanity[\s-]check\b|\b(?:blind|deaf|tone-deaf)\s+to\b|\bcripple[sd]?\b|\bfalls?\s+on\s+deaf\s+ears\b|\bdummy\b/i;

const POLITENESS = /\bplease\b/i;

// CMP-008: a character that renders as an emoji (a status is a pill, or an icon beside a word, never a
// glyph in the string). \p{Emoji_Presentation} is what draws as a picture by default; a pictographic
// character followed by the emoji selector U+FE0F is drawn as one too. Text symbols (a check mark
// U+2713, an arrow, (c)) are not matched.
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u;

// Generic only -- deliberately not carrying HE's domain acronyms (NDBN, PDX, FPL...) into a
// system with no such domain. Extend this per adoption, the same way copy-audit.rb's ACRONYMS
// list was this project's memory of which shouting was real.
const ACRONYMS = new Set(["CSV", "PDF", "URL", "URLS", "ID", "IDS", "FAQ", "FAQS", "US", "USA",
  "UK", "ZIP", "API", "UPC", "HTML", "CSS", "JS", "OK", "NO", "YES", "ASAP", "QR", "AM", "PM",
  "UTC", "GMT", ...COPY.acronyms.map((a) => a.toUpperCase())]);

function shouting(text) {
  return (text.match(/\b[A-Z]{3,}\b/g) || []).filter((w) => !ACRONYMS.has(w));
}

const CHECKS = {
  // CHECK vague-link
  // A vague link is excused by an aria-label that is not itself vague, by an aria-describedby (the
  // programmatic context WCAG 2.4.4 counts), and by an adapter's allowLinks.
  "link text (WCAG 2.4.4)": (t, kind, x = {}) => kind === "link" && VAGUE_LINK.test(t) && !ALLOWED_LINKS.has(t.toLowerCase().replace(/[\s"'.,!)]+$/g, "")) &&
    !x.described && !(x.named && !VAGUE_LINK.test(x.named)),
  // CHECK sensory-instruction
  "sensory instruction (WCAG 1.3.3)": (t) => SENSORY.test(t),
  // CHECK gendered-wording
  "gendered wording": (t) => GENDERED.test(t),
  // CHECK ableist-wording
  "ableist wording": (t) => ABLEIST.test(t),
  // CHECK politeness-filler
  "politeness filler": (t) => !COPY.allowPlease && POLITENESS.test(t),
  // CHECK shouting
  "shouting": (t) => shouting(t).length > 0,
  // CHECK generic-button-label
  "generic button label": (t, kind) => kind === "button" && GENERIC_BUTTONS.has(t.toLowerCase().replace(/[.!\s]+$/g, "")),
  // CHECK question-title
  "page title is a question": (t, kind) => kind === "title" && /\?\s*$/.test(t),
  // CHECK error-wording
  "framework error wording": (t, kind) => kind === "error" && badWording(t),
  // CHECK first-person-plural
  "first-person plural": (t) => COPY.firstPerson !== "allow" && (FIRST_PLURAL.test(t) || FIRST_PLURAL_US.test(t)) && !ALLOWED_FIRST_PERSON.some((re) => re.test(t)),
  // CHECK emoji-status
  "emoji character": (t) => !COPY.allowEmoji && EMOJI.test(t)
};

// A mixed voice is a property of a screen, not of one string: "my" on a screen that also says "your"
// (Material: "Avoid mixing me/my with you/your"; Apple: do not switch perspective). Returns the pair,
// or null. With controlsOk, "my" inside a button, label or legend does not count (Microsoft allows
// it there, to show the user's control).
// CHECK mixed-voice
function mixedVoice(items, controlsOk) {
  const mine = items.find((i) => i.kind !== "title" && FIRST_SINGULAR.test(i.text) && !(controlsOk && (i.kind === "button" || CONTROL_TAGS.has(i.tag))));
  const yours = items.find((i) => i.kind !== "title" && SECOND.test(i.text));
  return mine && yours ? `"${mine.text.slice(0, 40)}" beside "${yours.text.slice(0, 40)}"` : null;
}

// Proof before trust, same discipline as copy-audit.rb's PROBES and page-audit.rb's detector
// tables. A check that has never been shown to fire might be correct or might be inert.
const PROBES = [
  ["Choose the items below", "sensory instruction (WCAG 1.3.3)", true],
  ["Items below their recommended on-hand quantity", "sensory instruction (WCAG 1.3.3)", false],
  ["Fill out the details below about your bank", "sensory instruction (WCAG 1.3.3)", true],
  ["click here", "link text (WCAG 2.4.4)", true, "link"],
  ["Add another item", "link text (WCAG 2.4.4)", false, "link"],
  ["Details", "link text (WCAG 2.4.4)", false, "copy"],
  ["Read more", "link text (WCAG 2.4.4)", false, "link", { named: "Read more about the August report" }],
  ["Read more", "link text (WCAG 2.4.4)", false, "link", { described: true }],
  ["Read more", "link text (WCAG 2.4.4)", true, "link", { named: "More" }],
  ["Ask him/her to confirm", "gendered wording", true],
  ["The other bank", "gendered wording", false],
  ["That would be crazy", "ableist wording", true],
  ["Blind Item", "ableist wording", false],
  ["Please try again", "politeness filler", !COPY.allowPlease],
  ["Pleasant Valley", "politeness filler", false],
  ["SAVE CHANGES", "shouting", true],
  ["Export to CSV", "shouting", false],
  ["Submit", "generic button label", true, "button"],
  ["Submit.", "generic button label", true, "button"],
  ["Submit report", "generic button label", false, "button"],
  ["Submit", "generic button label", false, "copy"],
  ["Need help?", "page title is a question", true, "title"],
  ["Help", "page title is a question", false, "title"],
  ["Still need help?", "page title is a question", false, "copy"],
  ["Name can't be blank", "framework error wording", true, "error"],
  ["Name can\u2019t be blank", "framework error wording", true, "error"],
  ["Email is invalid", "framework error wording", true, "error"],
  ["Oops, something went wrong", "framework error wording", true, "error"],
  ["Enter a project name", "framework error wording", false, "error"],
  ["Name must be 35 characters or less", "framework error wording", false, "error"],
  ["Name can't be blank", "framework error wording", false, "copy"],
  ["We will email you", "first-person plural", COPY.firstPerson !== "allow" && !ALLOWED_FIRST_PERSON.some((re) => re.test("We will email you"))],
  ["Contact us", "first-person plural", COPY.firstPerson !== "allow"],
  ["Visit the US office", "first-person plural", false],
  ["Status of usage and the mystery", "first-person plural", false],
  ["\u2705 Approved", "emoji character", !COPY.allowEmoji],
  ["Awaiting review \u{1F557}", "emoji character", !COPY.allowEmoji],
  ["Warning \u26A0\uFE0F", "emoji character", !COPY.allowEmoji],
  ["\u2713 Approved", "emoji character", false],
  ["\u00A9 2026 Example", "emoji character", false],
  ["Next \u279C", "emoji character", false]
];

for (const [text, check, expected, kind, extra] of PROBES) {
  const actual = CHECKS[check](text, kind || "copy", extra);
  if (actual !== expected) {
    console.error(`copy-audit.js: the ${JSON.stringify(check)} check is wrong.`);
    console.error(`  ${JSON.stringify(text)} (${kind || "copy"}) => ${actual}, expected ${expected}`);
    process.exit(2);
  }
}

// The same discipline for the one check that reads a whole screen.
const item = (text, kind = "copy", tag = "p") => ({ text, kind, tag });
const PAGE_PROBES = [
  [[item("Edit my profile"), item("Your report is ready")], false, true],
  [[item("Your profile"), item("Your report is ready")], false, false],
  [[item("My account"), item("Account")], false, false],
  [[item("Remember my password", "button", "button"), item("Change your settings")], false, true],
  [[item("Remember my password", "button", "button"), item("Change your settings")], true, false],
  [[item("My account", "copy", "h2"), item("Change your settings")], true, true],
  [[item("Help"), item("Need your help?", "title", "h1"), item("Me and my team", "title", "h1")], false, false]
];
for (const [items, controlsOk, expected] of PAGE_PROBES) {
  const got = mixedVoice(items, controlsOk) !== null;
  if (got !== expected) {
    console.error("copy-audit.js: the \"mixed voice\" check is wrong.");
    console.error(`  ${JSON.stringify(items.map((i) => i.text))} (controlsOk ${controlsOk}) => ${got}, expected ${expected}`);
    process.exit(2);
  }
}

// Each element's own direct text, not its descendants' -- avoids double-counting a <p> and the
// <span> inside it as two findings over the same words.
const EXTRACT = () => {
  const out = [];
  const skip = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
  const clean = (t) => (t || "").replace(/\s+/g, " ").trim();
  // The document and every open shadow root in it. A web component draws its own words inside its shadow
  // root, where document.querySelectorAll and a walk from document.body never reach.
  const roots = [document];
  for (let i = 0; i < roots.length; i++) {
    for (const el of roots[i].querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
  }
  const all = (selector) => roots.flatMap((r) => [...r.querySelectorAll(selector)]);
  for (const root of roots) {
    const walker = document.createTreeWalker(root === document ? document.body : root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (el) => skip.has(el.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let node;
    while ((node = walker.nextNode())) {
      // Each element's own direct text, not its descendants' -- avoids double-counting a <p> and the
      // <span> inside it as two findings over the same words.
      const direct = clean([...node.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" "));
      if (direct) out.push({ tag: node.tagName.toLowerCase(), text: direct, kind: "copy" });
    }
  }
  for (const b of all("button, input[type=submit], input[type=button], [role=button]")) {
    const text = clean(b.tagName === "INPUT" ? b.value : b.textContent);
    if (text) out.push({ tag: b.tagName.toLowerCase(), text, kind: "button" });
  }
  for (const h of all("h1")) {
    const text = clean(h.textContent);
    // A single-question form page makes its label or legend the h1 (GOV.UK's question-pages pattern,
    // so a screen reader announces the question once). That h1 is a prompt, not a page title.
    if (h.closest("label, legend") || h.querySelector("label, legend")) continue;
    if (text) out.push({ tag: "h1", text, kind: "title" });
  }
  for (const a of all("a")) {
    const text = clean(a.textContent);
    if (text) out.push({ tag: "a", text, kind: "link", named: (a.getAttribute("aria-label") || "").trim(), described: a.hasAttribute("aria-describedby") });
  }
  for (const el of all("[aria-label]")) {
    const text = (el.getAttribute("aria-label") || "").trim();
    if (text) out.push({ tag: el.tagName.toLowerCase(), text, kind: "copy" });
  }
  // The words of each error message (COPY-018): what an invalid control is described by, and the links in
  // an alert (an error summary's items, which are the host's own when the alert is in a shadow root).
  for (const c of all('[aria-invalid="true"]')) {
    for (const id of (c.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean)) {
      const el = c.getRootNode().getElementById ? c.getRootNode().getElementById(id) : null;
      if (el && clean(el.textContent)) out.push({ tag: el.tagName.toLowerCase(), text: clean(el.textContent), kind: "error" });
    }
  }
  for (const alert of all('[role="alert"]')) {
    const host = alert.getRootNode().host;
    for (const link of (host || alert).querySelectorAll("a")) {
      if (clean(link.textContent)) out.push({ tag: "a", text: clean(link.textContent), kind: "error" });
    }
  }
  return out;
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const findings = {};
  for (const name of [...Object.keys(CHECKS), "mixed voice"]) findings[name] = [];
  const seen = new Set();
  let pagesChecked = 0, read = 0;

  for (const [email, wants] of RUNS) {
    await signIn(page, email);
    for (const t of targets().filter((x) => wants(x.path))) {
      const res = await visit(page, t.path);
      if (!res) continue;
      pagesChecked += 1;
      const items = await page.evaluate(EXTRACT);
      read += items.length;
      if (COPY.firstPerson !== "allow") {
        const mixed = mixedVoice(items.filter((i) => i.text.length <= 400), COPY.myInControls);
        if (mixed) findings["mixed voice"].push({ path: t.path, text: mixed });
      }
      for (const { text, kind, named, described } of items) {
        if (text.length > 400) continue;
        for (const [name, test] of Object.entries(CHECKS)) {
          if (name === "first-person plural" && FIRST_PERSON_PATHS.some((re) => re.test(t.path))) continue;
          if (!test(text, kind, { named, described })) continue;
          const key = `${name}|${t.path}|${text}`;
          if (seen.has(key)) continue;
          seen.add(key);
          findings[name].push({ path: t.path, text });
        }
      }
    }
  }
  await browser.close();

  let total = 0;
  for (const [name, hits] of Object.entries(findings)) {
    console.log(`${name.padEnd(34)} ${hits.length}`);
    total += hits.length;
    if (!hits.length) continue;
    const shown = VERBOSE ? hits : hits.slice(0, 6);
    for (const h of shown) console.log(`    ${h.path.padEnd(30)} ${h.text.slice(0, 74)}`);
    if (hits.length > shown.length) console.log(`    ... ${hits.length - shown.length} more (--verbose)`);
  }
  console.log(`\n${pagesChecked} page(s) checked, ${read} text strings read, ${total} finding(s)`);
  process.exit(total > 0 ? 1 : 0);
})();
