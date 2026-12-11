// The adapter for static fixture pages: a fourth worked example of the adapter contract, beside the
// Rails, reference-app and Storybook adapters. It points a canonical audit at exactly one HTML page
// served from spec/fixtures/ (or a few, when a check compares pages), so a rule's claim ("this audit reports a violation of this shape and
// stays silent on this benign shape") can be tested rather than only named.
//
// It is not run from here. bin/design/fixture-tests.js copies the canonical audit from bin/design/
// into a temporary directory next to a copy of this file, so the bytes under test are the very
// script the spec's `// CHECK` marker lives in, not an adapter's older copy of it.
//
// Environment:  BASE_URL      where spec/fixtures/ is served (the runner sets it)
//               FIXTURE_PAGE  the page to audit, as a path such as /A11Y-024/fail.html; several,
//                             comma-separated, for a check that compares pages (title uniqueness)
// One role, no authentication: `signIn` does nothing and `visit` is a plain navigation.
const BASE = process.env.BASE_URL || "http://127.0.0.1:4310";
const PASSWORD = process.env.SEED_PASSWORD || "unused";

function targets() {
  const page = process.env.FIXTURE_PAGE;
  if (!page) throw new Error("FIXTURE_PAGE is not set (a path such as /A11Y-024/fail.html)");
  return page.split(",").map((p) => ({ path: p, controller: "fixtures", action: p }));
}

const SECONDARY = () => false;
const ADMIN = () => false;
const PRIMARY = (p) => !ADMIN(p) && !SECONDARY(p);
const RUNS = [["viewer", PRIMARY]];

async function signIn() {}

async function visit(page, urlPath, { timeout = 30000 } = {}) {
  // Up to three tries when the navigation itself throws (not for an HTTP error status). In CI, Firefox refused a navigation now and then
  // ("no response") on a page that loaded in the run before and the run after: once on the first fixture, and once each on two later
  // ones even with a single retry. The error is printed on the last failure, so a page that really cannot be reached says why.
  let res = null, err = null;
  for (let attempt = 0; attempt < 3 && !res; attempt++) {
    if (attempt) await page.waitForTimeout(500 * attempt);
    res = await page.goto(BASE + urlPath, { waitUntil: "domcontentloaded", timeout }).catch((e) => { err = e; return null; });
  }
  if (!res && err) console.error(`navigation to ${urlPath} failed three times: ${String(err.message).split("\n")[0]}`);
  if (!res || res.status() >= 400) return null;
  await page.waitForTimeout(120);
  res.landed = new URL(page.url()).pathname;
  return res;
}

// wcag-audit.js visits a default list of signed-out pages (a Rails app's sign-in and error pages)
// unless the adapter exports its own. A fixture has none, so none are visited and none are reported
// as skipped.
const SIGNED_OUT = [];

// Icon audit: a fixture's buttons are `.btn`, its glyphs `<i class="ic-...">`, and its lexicon is the
// file a run names in ICON_LEXICON (unset falls back to the audit's own).
const ICON_SCHEME = { button: ".btn", glyph: "i", glyphName: "class:ic-", disclosure: ["ic-chevron"] };
const ICON_DIRECTION = { "ic-up": "out", "ic-down": "in" };
const ICON_LEXICON = process.env.ICON_LEXICON;

// Foundations audit: a run declares its decisions as JSON in FOUNDATIONS (unset: none declared).
const FOUNDATIONS = process.env.FOUNDATIONS ? JSON.parse(process.env.FOUNDATIONS) : undefined;

// Copy audit: a run declares its house-style decisions as JSON in COPY (unset: none declared).
const COPY = process.env.COPY ? JSON.parse(process.env.COPY) : undefined;

// Form flow audit: every fixture page is a form to submit.
const FORMS = () => true;
// Form flow audit: which edge the actions line up with; a run can name another in FORM_ACTIONS_ALIGN.
const FORM_ACTIONS_ALIGN = process.env.FORM_ACTIONS_ALIGN;

// Button audit: a fixture's buttons are `.btn` plus `btn-primary`, `btn-danger`, `btn-secondary` or `btn-ghost`; the page
// header's actions sit in the element the audit looks for by default, `[data-page-header="actions"]`.
// Which edge the header's actions line up with; a run can name another in PAGE_ACTIONS_ALIGN.
const PAGE_ACTIONS_ALIGN = process.env.PAGE_ACTIONS_ALIGN;
const BUTTON_VARIANTS = [["btn-primary", "primary"], ["btn-danger", "danger"], ["btn-secondary", "secondary"], ["btn-ghost", "ghost"]];

// Row actions audit: every fixture page holds one `table`, headed "Actions" in its last column, and is read as the one person.
const TABLES = "table";
const TABLE_PAGES = () => targets().map((t) => t.path);

// Native dialog audit: a fixture's confirming controls carry data-confirm, and every fixture page is read.
const CONFIRM_TRIGGERS = "[data-confirm]";
const CONFIRM_PAGES = () => targets().map((t) => t.path);

// Address audit: a run declares its decisions as JSON in ADDRESS (unset: none declared).
const ADDRESS = process.env.ADDRESS ? JSON.parse(process.env.ADDRESS) : {};
const ADDRESS_LABELS = ADDRESS.labels;
const ADDRESS_STATE_SELECT = ADDRESS.stateSelect;
const ADDRESS_PARTS_ONLY = ADDRESS.partsOnly;
const ADDRESS_POSTAL_NUMERIC = ADDRESS.postalNumeric;

module.exports = { CONFIRM_TRIGGERS, CONFIRM_PAGES, TABLES, TABLE_PAGES, PAGE_ACTIONS_ALIGN, BUTTON_VARIANTS, ADDRESS_LABELS, ADDRESS_STATE_SELECT, ADDRESS_PARTS_ONLY, ADDRESS_POSTAL_NUMERIC, FORM_ACTIONS_ALIGN, FORMS, COPY, FOUNDATIONS, ICON_SCHEME, ICON_DIRECTION, ICON_LEXICON, SIGNED_OUT, BASE, PASSWORD, targets, signIn, visit, RUNS, SECONDARY, ADMIN, PRIMARY };
