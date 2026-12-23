// AUDIT-READS: AUDITS, spec/fixtures/
// Fixture tests for the spec's audit claims.
//
//   node bin/design/fixture-tests.js              run every fixture in spec/fixtures/manifest.json
//   node bin/design/fixture-tests.js --selftest   the runner tells pass from fail (see below)
//   node bin/design/fixture-tests.js --mutants    each check, broken, is noticed by its fixtures
//
// spec-lint.py confirms that a rule's `audit: script#check` names a check that has a marker. That
// proves a name exists, not that the check fires. This does the other half: for each fixture it runs
// the *canonical* audit against a static page and requires it to report what the manifest says.
//
//   fail page   broken the way the check is about. The audit must report it, and the report must
//               contain the stated text, so a check that fails for some other reason does not pass.
//   pass page   changed in a way that is NOT a violation (a benign look-alike). The audit must be
//               silent. This is the control that catches a check that fires on everything.
//
// The audit is copied from bin/design/ into a temporary directory beside adapters/fixtures/targets.js
// and run there, so the bytes under test are the very script the spec's `// CHECK` marker is in.
// Nothing under bin/design/ is modified.
//
// Two controls, because a fixture that passes the first time has not yet shown it is sensitive:
//   --selftest  inverts every expectation; a runner that agrees with whatever it is told fails.
//   --mutants   copies the audit, disables ONE check (the code is otherwise identical), and requires
//               the fixtures for that check to stop behaving as the manifest says. A fixture that
//               still passes with its check removed is not testing it.
//
// A run that examined nothing has not passed: each audit's output is required to say it looked at
// exactly one page, and a different count (including zero) is reported as VACUOUS, a failure.
//
// What a green run does and does not mean. It means: on these pages, this audit reports a violation
// of this shape and stays silent on this benign shape. It does not mean the audit finds every
// violation of the rule, and the pages are small on purpose.
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const FIXTURES = path.join(ROOT, "spec/fixtures");
const ADAPTER = path.join(__dirname, "adapters/fixtures/targets.js");

// How each audit says what it saw. The audits do not gate their exit code on findings, so the
// printed report is what is read.
const PROFILES = {
  "keyboard-audit.js": {
    examined: (out) => (out.match(/(\d+) screens checked/) || [])[1],
    pass: /no keyboard findings/,
    fail: /screen\(s\) with findings/,
  },
  // wcag-audit.js runs axe over the page. Its last line always prints a violation count, so the
  // failing pattern needs a non-zero one.
  "wcag-audit.js": {
    examined: (out) => (out.match(/(\d+) pages audited/) || [])[1],
    pass: /no violations/,
    fail: /[1-9]\d* distinct violation/,
  },
  // wcag22-audit.js runs five criteria and, against one static page, four of them examine nothing and
  // fail the run (its own "examined nothing" guard, working). So this one check is called directly
  // through a small harness instead of the audit's command line, the way audit-selftest.js uses it.
  "wcag22-audit.js": {
    module: { fn: "focusNotObscured" },
    examined: (out) => (out.match(/(\d+) screens checked/) || [])[1],
    looked: (out) => (out.match(/(\d+) focusable controls/) || [])[1],
    pass: /no findings/,
    fail: /screen\(s\) with findings/,
  },
  "tooltip-audit.js": {
    examined: (out) => (out.match(/icon-only controls across (\d+) screens/) || [])[1],
    // The pass line also needs at least one control looked at: a page with none would pass.
    looked: (out) => (out.match(/(\d+) icon-only controls across/) || [])[1],
    pass: /, 0 defects\./,
    fail: /, [1-9]\d* defects\./,
  },
  // icon-audit.js reads a button's label and glyph, and compares them across every page it visits.
  // It prints "N pages" (those that had any buttons) and "M distinct label/kind pairs".
  "icon-audit.js": {
    examined: (out) => (out.match(/\n(\d+) pages, /) || [])[1],
    looked: (out) => (out.match(/pages, (\d+) distinct/) || [])[1],
    pass: /no findings/,
    fail: /\d+ finding\(s\)/,
  },
  // theme-tokens-audit.js checks a CSS file, not a page: the fixture is passed as its last argument.
  "theme-tokens-audit.js": {
    fileArg: true,
    examined: (out) => (out.match(/(\d+) file\(s\) checked/) || [])[1],
    pass: /all resolve/,
    fail: /unresolved/,
  },
  "copy-audit.js": {
    examined: (out) => (out.match(/(\d+) page\(s\) checked/) || [])[1],
    looked: (out) => (out.match(/(\d+) text strings read/) || [])[1],
    pass: /, 0 finding\(s\)/,
    fail: /, [1-9]\d* finding\(s\)/,
  },
  "foundations-audit.js": {
    examined: (out) => (out.match(/(\d+) screens checked/) || [])[1],
    looked: (out) => (out.match(/(\d+) text elements read/) || [])[1],
    pass: /no foundations findings/,
    fail: /screen\(s\) with findings/,
  },
  // form-flow-audit.js submits a form and reads what comes back. "N form(s) checked" is the page count and
  // "M field(s) read" the thing looked at; a page whose form it could not find would read zero of both.
  "form-flow-audit.js": {
    examined: (out) => (out.match(/(\d+) form\(s\) checked/) || [])[1],
    looked: (out) => (out.match(/(\d+) field\(s\) read/) || [])[1],
    pass: /\nno findings/,
    fail: /\d+ form\(s\) with findings/,
  },
  // address-audit.js reads the fields whose names say they are part of an address. "N screen(s)" is the page count and "M address fields" what it looked at; a page with none would read zero, which is a vacuous pass and is reported as one.
  // button-audit.js reads the actions in each page header. "N page headers checked" is the page count; a page with no
  // actions container reads zero, which is a vacuous pass and is reported as one.
  "button-audit.js": {
    examined: (out) => (out.match(/page headers checked:\s+(\d+)/) || [])[1],
    pass: /\n0 finding\(s\)/,
    fail: /\n[1-9]\d* finding\(s\)/,
  },
  // row-actions-audit.js reads the actions column of each table. "N tables" is the page count; a page whose table has no actions column reads zero, which is a vacuous pass and is reported as one.
  "row-actions-audit.js": {
    examined: (out) => (out.match(/(\d+) tables,/) || [])[1],
    pass: /every actions column is consistent/,
    fail: /\d+ finding\(s\) across/,
  },
  // native-dialog-audit.js presses each control that asks for a confirmation. "on N page(s)" is the page count and "N confirmation(s) pressed" what it looked at; a page where every control sat in a closed menu would press none, which is a vacuous pass and is reported as one.
  "native-dialog-audit.js": {
    examined: (out) => (out.match(/on (\d+) page\(s\)/) || [])[1],
    looked: (out) => (out.match(/(\d+) confirmation\(s\) pressed/) || [])[1],
    pass: /none -- every confirmation opened/,
    fail: /not the app's own dialog \([1-9]/,
  },
  // export-scope-audit.js downloads each list's export and counts its rows against the list's stated total. "N page(s) read" is the page count and "M export(s) compared" what it looked at; a page whose list states no total, or has no export link, is named as not examined and counts toward neither.
  "export-scope-audit.js": {
    examined: (out) => (out.match(/(\d+) page\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) export\(s\) compared/) || [])[1],
    pass: /none -- every export held as many rows/,
    fail: /exports that do not match their list \([1-9]/,
  },
  // table-sort-audit.js presses each sortable column (the first twice) and reads the rows' order. "on N page(s)" is the page count and "N sort press(es)" what it looked at; tables with no sort control press nothing, which is a vacuous pass and is reported as one.
  "table-sort-audit.js": {
    examined: (out) => (out.match(/on (\d+) page\(s\)/) || [])[1],
    looked: (out) => (out.match(/(\d+) sort press/) || [])[1],
    pass: /none -- every sorted table says/,
    fail: /sorting that does not say so \([1-9]/,
  },
  // nav-current-audit.js visits every page the persistent navigation links to. "N page(s) read" is the seed-page count and "N page(s) checked for the current item" what it looked at; a seed page with no persistent navigation is named as not examined, and a run that checked nothing is a vacuous pass reported as one.
  "nav-current-audit.js": {
    examined: (out) => (out.match(/(\d+) page\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) page\(s\) checked/) || [])[1],
    pass: /none -- every page behind the navigation marks exactly one/,
    fail: /navigation that does not say where you are \([1-9]/,
  },
  // tenant-shown-audit.js looks for the tenant's name in each signed-in page's banner. "N page(s) read" is the page count and "N page(s) checked for the tenant" what it looked at; an adapter that names no tenant examines nothing and says so.
  "tenant-shown-audit.js": {
    examined: (out) => (out.match(/(\d+) page\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) page\(s\) checked/) || [])[1],
    pass: /none -- every signed-in page names the tenant/,
    fail: /pages that do not say which tenant you are in \([1-9]/,
  },
  // print-audit.js reads each page as the browser prints it. "N page(s) read" is the page count and "N page(s) printed" what it looked at; an adapter that names no printed page examines nothing and says so.
  "print-audit.js": {
    examined: (out) => (out.match(/(\d+) page\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) page\(s\) printed/) || [])[1],
    pass: /none -- every page prints its content/,
    fail: /pages that do not print well \([1-9]/,
  },
  // retired-pages-audit.js requests each retired address without following the redirect. "N retired page(s) read" is the count named and "M requested" the ones that answered; an adapter that names none examines nothing and says so.
  "retired-pages-audit.js": {
    examined: (out) => (out.match(/(\d+) retired page\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) requested/) || [])[1],
    pass: /none -- every retired page redirects permanently/,
    fail: /retired pages that do not lead to their replacement \([1-9]/,
  },
  // detail-list-audit.js reads the description lists in main. "N description list(s) read" is what it looked at; a run that found none says so in its pass line and is not counted as a pass about anything.
  "detail-list-audit.js": {
    examined: (out) => (out.match(/(\d+) page\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) description list\(s\) read/) || [])[1],
    pass: /none -- every label has a value and no value is blank/,
    fail: /details that show a label with no value \([1-9]/,
  },
  // reflow-audit.js swipes each page sideways at 320 px and lists what ends past the right edge. "N page view(s) read" is the count loaded and "M swiped" the ones it swiped.
  "reflow-audit.js": {
    examined: (out) => (out.match(/(\d+) page view\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) swiped/) || [])[1],
    pass: /none -- no page scrolls sideways/,
    fail: /pages that do not reflow \([1-9]/,
  },
  // clipped-text-audit.js finds text a box cuts off with no ellipsis or clamp. "N page view(s) read" is the count loaded and "M clipping box(es)" the boxes with text it read; a page with no clipping box says so and is not counted as a pass about anything.
"clipped-text-audit.js": {
examined: (out) => (out.match(/(\d+) page view\(s\) read/) || [])[1],
looked: (out) => (out.match(/(\d+) clipping box/) || [])[1],
pass: /none -- every box that clips text/,
fail: /text cut off with nothing to say so \([1-9]/,
},
// short-viewport-audit.js adds up the fixed and sticky chrome on a 740 by 360 screen. "N page view(s) read" is the count loaded and "M fixed or sticky element(s) counted" what it added up; a page with none says so and is not counted as a pass about anything.
"short-viewport-audit.js": {
examined: (out) => (out.match(/(\d+) page view\(s\) read/) || [])[1],
looked: (out) => (out.match(/(\d+) fixed or sticky element/) || [])[1],
pass: /none -- fixed and sticky chrome covers at most/,
fail: /too little of a short viewport \([1-9]/,
},
// overlay-fit-audit.js opens each dialog and popover at 320 by 640. "N page view(s) read" is the count loaded and "M overlay(s) opened" what it opened; a page that opens nothing says so and is not counted as a pass about anything.
"overlay-fit-audit.js": {
examined: (out) => (out.match(/(\d+) page view\(s\) read/) || [])[1],
looked: (out) => (out.match(/(\d+) overlay\(s\) opened/) || [])[1],
pass: /none -- every overlay opened fits/,
fail: /do not fit or cannot be used \([1-9]/,
},
// target-size-audit.js measures each control against WCAG 2.5.8 with its exceptions. "N page view(s) read" is the count loaded and "M target(s) measured" the controls it looked at.
  "target-size-audit.js": {
    examined: (out) => (out.match(/(\d+) page view\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) target\(s\) measured/) || [])[1],
    pass: /none -- every target is 24x24/,
    fail: /targets that are too small \([1-9]/,
  },
  // live-results-audit.js changes a select on a list that updates in place, then types into a text filter. "N page(s) read" is the page count and "N filter change(s) read" what it looked at; a page that reloads on change, or whose select changes nothing, is named as not examined, and a run that changed nothing is a vacuous pass reported as one.
  "live-results-audit.js": {
    examined: (out) => (out.match(/(\d+) page\(s\) read/) || [])[1],
    looked: (out) => (out.match(/(\d+) filter change/) || [])[1],
    pass: /none -- every in-place filter said how many results/,
    fail: /in-place filtering that leaves people out \([1-9]/,
  },
  // selection-audit.js ticks the row boxes of each table. "on N page(s)" is the page count and "N box(es) ticked" what it looked at; a table with fewer than three row boxes is skipped and named, and a run that ticked none is a vacuous pass reported as one.
  "selection-audit.js": {
    examined: (out) => (out.match(/on (\d+) page\(s\)/) || [])[1],
    looked: (out) => (out.match(/(\d+) box\(es\) ticked/) || [])[1],
    pass: /none -- every table's selection says/,
    fail: /selection that misreports itself \([1-9]/,
  },
  // pinned-columns-audit.js reads each table that pins a column. "on N page(s)" is the page count and "N with a pinned column" what it looked at; tables with nothing pinned are not read, which is a vacuous pass and is reported as one.
  "pinned-columns-audit.js": {
    examined: (out) => (out.match(/on (\d+) page\(s\)/) || [])[1],
    looked: (out) => (out.match(/(\d+) with a pinned column/) || [])[1],
    pass: /none -- every pinned column earns/,
    fail: /pinned columns that do harm \([1-9]/,
  },
  "address-audit.js": {
    examined: (out) => (out.match(/(\d+) screen\(s\) with address fields/) || [])[1],
    looked: (out) => (out.match(/(\d+) address fields/) || [])[1],
    pass: /, 0 finding\(s\)/,
    fail: /, [1-9]\d* finding\(s\)/,
  },
  "unsafe-link-audit.js": {
    examined: (out) => (out.match(/(\d+) screens checked/) || [])[1],
    pass: /no unsafe links/,
    fail: /screen\(s\) with findings/,
  },
  // wcag-manual.js prints two counts: pages put through the expensive checks (only under --all) and
  // pages put through the cheap ones (title, language, skip link). It does gate its exit code, but
  // the printed report is read here for the same reason as the others.
  "wcag-manual.js": {
    examined: (out, run) => {
      const m = out.match(/(\d+) pages against [^\n·]*· (\d+) against/);
      return m && ((run.args || []).includes("--all") ? m[1] : m[2]);
    },
    pass: /— no failures/,
    fail: /— \d+ page\(s\)/,
  },
};

// Each mutation disables exactly one check in a copy of the audit. `find` must occur exactly once, so
// a mutation that silently does nothing is an error and not a pass.
const MUTANTS = [
  { audit: "button-audit.js", check: "actions-at-most-three", find: "seen.filter((r) => r.count > 3)", replace: "seen.filter((r) => false)" },
  { audit: "button-audit.js", check: "one-primary", find: 'filter((v) => v === "primary").length > 1', replace: 'filter((v) => v === "primary").length > 99' },
  { audit: "button-audit.js", check: "primary-last", find: 'r.variants.includes("primary") && r.variants[ALIGN === "left" ? 0 : r.variants.length - 1] !== "primary"', replace: "false" },
  { audit: "button-audit.js", check: "destructive-not-last", find: "seen.filter((r) => /danger/.test(", replace: "seen.filter((r) => false && /danger/.test(" },
  { audit: "button-audit.js", check: "actions-only-actions", find: "seen.filter((r) => r.strays.length)", replace: "seen.filter((r) => false)" },
  { audit: "row-actions-audit.js", check: "actions-menu-at-three", find: "!t.menu && Math.max(...t.counts) >= 3", replace: "false" },
  { audit: "row-actions-audit.js", check: "actions-stable", find: "acting(t).length > 1", replace: "false" },
  { audit: "row-actions-audit.js", check: "actions-visible-without-hover", find: "t.hidden && t.focusHidden", replace: "false" },
  { audit: "row-actions-audit.js", check: "actions-visible-without-hover", find: "t.hidden && t.touchHidden", replace: "false" },
  { audit: "row-actions-audit.js", check: "actions-named-by-row", find: "new Set(named).size < named.length", replace: "false" },
  { audit: "row-actions-audit.js", check: "actions-quiet", find: "withActions.filter((t) => t.filled.length)", replace: "withActions.filter((t) => false)" },
  { audit: "native-dialog-audit.js", check: "no-native-dialog", find: "if (natives.length) findings.push(", replace: "if (false) findings.push(" },
  { audit: "native-dialog-audit.js", check: "confirm-opens-own-dialog", find: "else if (!own) findings.push(", replace: "else if (false) findings.push(" },
  { audit: "export-scope-audit.js", check: "export-whole-list", find: "if (exported < total && exported === shown)", replace: "if (false)" },
  { audit: "export-scope-audit.js", check: "export-keeps-filters", find: "else if (exported !== total)", replace: "else if (false)" },
  { audit: "export-scope-audit.js", check: "export-holds-shown-rows", find: "if (missing.length) findings.push", replace: "if (false) findings.push" },
  { audit: "live-results-audit.js", check: "live-count-announced", find: "if (!s0.hasStatus) add(", replace: "if (false) add(" },
  { audit: "live-results-audit.js", check: "live-count-announced", find: "else if (!/\\d|\\bno\\b/i.test(r.statusText) || r.statusText === s0.status) add(", replace: "else if (false) add(" },
  { audit: "live-results-audit.js", check: "live-focus-stays", find: "if (!r.focusKept) add(", replace: "if (false) add(" },
  { audit: "live-results-audit.js", check: "live-region-persists", find: "if (s0.hasStatus && !r.statusKept) add(", replace: "if (false) add(" },
  { audit: "live-results-audit.js", check: "live-results-not-live", find: "if (r.liveHolding) add(", replace: "if (false) add(" },
  { audit: "live-results-audit.js", check: "live-text-debounced", find: "if (requests > 1 || r.changes > 1) add(", replace: "if (false) add(" },
  { audit: "live-results-audit.js", check: "live-url-in-step", find: "if (s0.selectName && new URL(r.url)", replace: "if (false && new URL(r.url)" },
  { audit: "live-results-audit.js", check: "live-export-follows", find: "if (!has(r.exportHref || \"\")) add(", replace: "if (false) add(" },
  { audit: "nav-current-audit.js", check: "nav-marks-current", find: "if (r.marked.length === 0) add(", replace: "if (false) add(" },
  { audit: "nav-current-audit.js", check: "nav-marks-current", find: "else if (r.marked.length > 1) add(", replace: "else if (false) add(" },
  { audit: "nav-current-audit.js", check: "nav-marks-current", find: "[...r.links, ...r.tabs]", replace: "[...r.links]" },
  { audit: "nav-current-audit.js", check: "nav-current-visible", find: "if (r.hidden.length) add(", replace: "if (false) add(" },
  { audit: "tenant-shown-audit.js", check: "tenant-shown", find: "if (!text.toLowerCase().includes(String(name).toLowerCase())) findings.push(", replace: "if (false) findings.push(" },
  { audit: "print-audit.js", check: "print-hides-chrome", find: "if (r.stillPrints.length) findings.push(", replace: "if (false) findings.push(" },
  { audit: "print-audit.js", check: "print-main-shown", find: "if (!r.mainShown) findings.push(", replace: "if (false) findings.push(" },
  { audit: "print-audit.js", check: "print-fits-page", find: "if (r.wide > 1) findings.push(", replace: "if (false) findings.push(" },
  { audit: "retired-pages-audit.js", check: "retired-redirects-permanently", find: "if (!redirected) findings.push(", replace: "if (false) findings.push(" },
  { audit: "retired-pages-audit.js", check: "retired-redirects-permanently", find: "else if (status !== 301 && status !== 308)", replace: "else if (false)" },
  { audit: "retired-pages-audit.js", check: "retired-lands-on-replacement", find: "if (target !== to) {", replace: "if (false) {" },
  { audit: "retired-pages-audit.js", check: "retired-lands-on-replacement", find: "if (!landed || landed.status() >= 400) findings.push(", replace: "if (false) findings.push(" },
  { audit: "detail-list-audit.js", check: "detail-value-not-blank", find: "if (r.emptyValues.length) findings.push(", replace: "if (false) findings.push(" },
  { audit: "detail-list-audit.js", check: "detail-term-has-value", find: "if (r.termsAlone.length) findings.push(", replace: "if (false) findings.push(" },
  { audit: "reflow-audit.js", check: "reflow-page-scroll", find: "if (scrolled > 0) findings.push(", replace: "if (false) findings.push(" },
  { audit: "reflow-audit.js", check: "reflow-content-cut-off", find: "if (spill.length) findings.push(", replace: "if (false) findings.push(" },
  { audit: "clipped-text-audit.js", check: "clipped-text-says-so", find: "for (const c of r.cut) findings.push(", replace: "for (const c of []) findings.push(" },
{ audit: "clipped-text-audit.js", check: "clipped-text-says-so", find: "if (ellipsis || clamp) continue;", replace: "if (false) continue;" },
{ audit: "clipped-text-audit.js", check: "clipped-text-says-so", find: "if (b.width < 4 || b.height < 4) continue;", replace: "if (false) continue;" },
{ audit: "clipped-text-audit.js", check: "clipped-text-says-so", find: "if (r.width <= 1 || r.height <= 1) continue;", replace: "if (false) continue;" },
{ audit: "clipped-text-audit.js", check: "clipped-text-says-so", find: "if (clipX && (r.right > right + SLACK || r.left < left - SLACK))", replace: "if (false)" },
{ audit: "clipped-text-audit.js", check: "clipped-text-says-so", find: "if (clipY && (r.bottom > bottom + SLACK || r.top < top - SLACK))", replace: "if (false)" },
{ audit: "short-viewport-audit.js", check: "short-viewport-chrome", find: "if (r.covered > r.vh * SHARE) findings.push(", replace: "if (false) findings.push(" },
{ audit: "short-viewport-audit.js", check: "short-viewport-chrome", find: "covered += bottom - Math.max(top, cursor);", replace: "covered += bottom - top;" },
{ audit: "short-viewport-audit.js", check: "short-viewport-chrome", find: 'if (cs.position === "sticky" && cs.top === "auto" && cs.bottom === "auto") return false;', replace: "" },
{ audit: "short-viewport-audit.js", check: "short-viewport-chrome", find: "r.right > 0 && r.left < vw && ", replace: "" },
{ audit: "short-viewport-audit.js", check: "short-viewport-chrome", find: 'if (cs.position !== "fixed" && cs.position !== "sticky") return false;', replace: 'if (cs.position !== "fixed") return false;' },
{ audit: "short-viewport-audit.js", check: "short-viewport-chrome", find: 'if (cs.position !== "fixed" && cs.position !== "sticky") return false;', replace: 'if (cs.position !== "sticky") return false;' },
{ audit: "overlay-fit-audit.js", check: "overlay-fits-side", find: "if (rb.left < -1 || rb.right > vw + 1) problems.push(", replace: "if (false) problems.push(" },
{ audit: "overlay-fit-audit.js", check: "overlay-fits-top", find: "if (rb.top < -1) problems.push(", replace: "if (false) problems.push(" },
{ audit: "overlay-fit-audit.js", check: "overlay-fits-bottom", find: "if (rb.bottom > vh + 1) problems.push(", replace: "if (false) problems.push(" },
{ audit: "overlay-fit-audit.js", check: "overlay-controls-reachable", find: "if (cut.length) problems.push(", replace: "if (false) problems.push(" },
{ audit: "overlay-fit-audit.js", check: "overlay-controls-reachable", find: "if ((below && scrollsY(a)) || (right && scrollsX(a))) { reached = true; break; }", replace: "" },
{ audit: "overlay-fit-audit.js", check: "overlay-fits-side", find: ".filter((el) => !window.__overlayBefore.has(el))", replace: "" },
{ audit: "target-size-audit.js", check: "target-size-minimum", find: "if (r.small.length) findings.push(", replace: "if (false) findings.push(" },
  { audit: "target-size-audit.js", check: "target-size-minimum", find: '.filter(({ el }) => !el.closest("p, li"))', replace: "" },
  { audit: "target-size-audit.js", check: "target-size-minimum", find: "for (const l of el.labels || [])", replace: "for (const l of [])" },
  { audit: "target-size-audit.js", check: "target-size-minimum", find: "return all.some((o) => separate(o.el, t.el) && circleHitsBox(c, o.r)) || undersized.some((o) => separate(o.el, t.el) && Math.hypot(c.x - center(o.r).x, c.y - center(o.r).y) < 24);", replace: "return true;" },
  { audit: "wcag-audit.js", check: "viewport-width", find: "const WIDTH = Number(process.env.WIDTH || 1280);", replace: "const WIDTH = 1280;" },
  { audit: "table-sort-audit.js", check: "sort-one-column", find: "if (t.sorted.length > 1)", replace: "if (false)" },
  { audit: "table-sort-audit.js", check: "sort-on-header", find: "if (t.misplaced.length)", replace: "if (false)" },
  { audit: "table-sort-audit.js", check: "sort-on-header", find: "if (once && once.misplaced.length && !t.misplaced.length)", replace: "if (false)" },
  { audit: "table-sort-audit.js", check: "sort-control-named", find: "if (t.names.some((x) => !x))", replace: "if (false)" },
  { audit: "table-sort-audit.js", check: "sort-marks-sorted-column", find: "if (!once || !head(once))", replace: "if (false)" },
  { audit: "table-sort-audit.js", check: "sort-toggles-direction", find: "if (twice && head(twice) === head(once))", replace: "if (false)" },
  { audit: "table-sort-audit.js", check: "sort-orders-rows", find: "if (problem) add(", replace: "if (false) add(" },
  { audit: "table-sort-audit.js", check: "sort-orders-rows", find: "else if (twice && head(twice)) await rowsInOrder", replace: "else if (false) await rowsInOrder" },
  { audit: "table-sort-audit.js", check: "sort-orders-rows", find: "for (const column of t.sortable) {", replace: "for (const column of t.sortable.slice(0, 1)) {" },
  { audit: "table-sort-audit.js", check: "sort-orders-rows", find: "if (xs.every((x) => NUM.test(x))) {", replace: "if (false) {" },
  { audit: "table-sort-audit.js", check: "sort-orders-rows", find: "} else if (xs.every((x) => DATE.test(x))) {", replace: "} else if (false) {" },
  { audit: "table-sort-audit.js", check: "sort-orders-rows", find: "if (xs.every((x) => /^\\d{1,2}\\/\\d{1,2}\\//.test(x))) candidates.push", replace: "if (false) candidates.push" },
  { audit: "selection-audit.js", check: "select-row-named", find: "if (names.some((x) => !x)) add(", replace: "if (false) add(" },
  { audit: "selection-audit.js", check: "select-row-named", find: "else if (dupes.length) add(", replace: "else if (false) add(" },
  { audit: "selection-audit.js", check: "select-all-reflects-some", find: "if (!(some.indeterminate && !some.checked)) add(", replace: "if (false) add(" },
  { audit: "selection-audit.js", check: "select-all-reflects-all", find: "if (!(every.checked && !every.indeterminate)) add(", replace: "if (false) add(" },
  { audit: "selection-audit.js", check: "select-all-reflects-all", find: "else if (none.checked || none.indeterminate) add(", replace: "else if (false) add(" },
  { audit: "selection-audit.js", check: "select-count-announced", find: "if (!after.some(", replace: "if (false && !after.some(" },
  { audit: "selection-audit.js", check: "select-shift-range", find: "if (!(await b.nth(1).isChecked())) add(", replace: "if (false) add(" },
  { audit: "selection-audit.js", check: "select-range-keyboard", find: "if (!(await k.nth(1).isChecked())) add(", replace: "if (false) add(" },
  { audit: "pinned-columns-audit.js", check: "pin-only-when-scrolls", find: "if (!reads.some((r) => r.scrolls)) findings.push(", replace: "if (false) findings.push(" },
  { audit: "pinned-columns-audit.js", check: "pin-leaves-room", find: "if (crowded) findings.push(", replace: "if (false) findings.push(" },
  { audit: "pinned-columns-audit.js", check: "pin-does-not-hide-focus", find: "if (f.hidden.length) {", replace: "if (false) {" },
  { audit: "pinned-columns-audit.js", check: "pin-leaves-room", find: "if (moved > 20) held =", replace: "if (false) held =" },
  { audit: "address-audit.js", check: "address-autocomplete", find: "if (f.autocomplete !== want.token && !(want.alsoOneLine", replace: "if (false && !(want.alsoOneLine" },
  { audit: "address-audit.js", check: "address-named", find: "if (!named) bad.push(", replace: "if (false) bad.push(" },
  { audit: "address-audit.js", check: "postal-not-number", find: 'if (f.role === "zip" && f.type === "number") {', replace: "if (false) {" },
  { audit: "address-audit.js", check: "postal-inputmode", find: 'if (f.role === "zip" && f.type !== "number" && f.inputmode !== "numeric" && NUMERIC_POSTAL) {', replace: "if (false) {" },
  { audit: "form-flow-audit.js", check: "form-novalidate", find: "if (!form.novalidate) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "errors-wait-for-submit", find: "if (early.alerts > 0 || early.fields.some((f) => f.invalid)) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "values-kept", find: "if (Object.keys(sentinels).length && kept < Object.keys(sentinels).length) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "required-enforced", find: "if (emptyRequired.length && notFlagged.length) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "error-wording", find: "if (badWords.length) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "row-controls-named-apart", find: "if (form.duplicates.length) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "fieldset-legend", find: "if (loose.length) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "form-owns-its-submit", find: "if (form.orphanSubmits) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "form-owns-its-submit", find: "if (form.split) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "actions-after-fields", find: "if (form.actions && !form.actions.below) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "actions-aligned", find: 'if (form.actions && ALIGN === "left" && form.actions.leftGap > 4) found.push(', replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "no-nested-form", find: "if (nestedForm(source)) found.push(", replace: "if (false) found.push(" },
  { audit: "form-flow-audit.js", check: "one-alert", find: "if (after.alerts > 1) found.push(", replace: "if (false) found.push(" },
  { audit: "keyboard-audit.js", check: "positive-tabindex",
    find: '.filter((el) => Number(el.getAttribute("tabindex")) > 0)', replace: ".filter(() => false)" },
  { audit: "keyboard-audit.js", check: "inert-aware",
    find: '.filter((el) => !el.closest("[inert]"));', replace: ";" },
  { audit: "keyboard-audit.js", check: "offscreen-focusable",
    find: "return r.right <= 0 || r.left >= window.innerWidth + document.documentElement.scrollWidth;", replace: "return false;" },
  { audit: "keyboard-audit.js", check: "mouse-only", find: "const mouseOnly = clickTargets()", replace: "const mouseOnly = []" },
  { audit: "keyboard-audit.js", check: "mouse-only", find: '"tab", "treeitem"].includes(role)) return false;', replace: '"tab", "treeitem"].includes(role) && false) return false;' },
  { audit: "keyboard-audit.js", check: "mouse-only", find: 'if ([...el.querySelectorAll(FOCUSABLE)].some((f) => !f.disabled && f.getAttribute("tabindex") !== "-1" && !f.closest("[inert]"))) return false;', replace: "if (false) return false;" },
  { audit: "wcag22-audit.js", check: "focus-not-obscured", find: "if (hit) {", replace: "if (false) {" },
  { audit: "tooltip-audit.js", check: "named", find: 'named: Boolean(el.getAttribute("aria-label") || text),', replace: "named: true," },
  { audit: "tooltip-audit.js", check: "agrees", find: 'agrees: !el.dataset.tooltip || el.dataset.tooltip === (el.getAttribute("aria-label") || text)', replace: "agrees: true" },
  { audit: "theme-tokens-audit.js", check: "token-references-resolve",
    find: "const missing = refs.filter((r) => !defined.has(r));", replace: "const missing = [];" },
  { audit: "icon-audit.js", check: "one-label-one-glyph",
    find: "const split = rows.filter((r) => r.variants.size > 1 && !excused(r.label));", replace: "const split = [];" },
  { audit: "icon-audit.js", check: "glyph-in-lexicon", find: "if (known.has(icon)) continue;", replace: "continue;" },
  { audit: "icon-audit.js", check: "direction-matches-word",
    find: "if (DIRECTION[icon] && DIRECTION[icon] !== word[1]) {", replace: "if (false) {" },
  { audit: "icon-audit.js", check: "generic-verb-no-glyph", find: "!r.iconOnly && GENERIC.has", replace: "false && GENERIC.has" },
  { audit: "copy-audit.js", check: "vague-link", find: "kind === \"link\" && VAGUE_LINK.test(t) &&", replace: "false &&", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "sensory-instruction", find: "\"sensory instruction (WCAG 1.3.3)\": (t) => SENSORY.test(t),", replace: "\"sensory instruction (WCAG 1.3.3)\": () => false,", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "gendered-wording", find: "\"gendered wording\": (t) => GENDERED.test(t),", replace: "\"gendered wording\": () => false,", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "ableist-wording", find: "\"ableist wording\": (t) => ABLEIST.test(t),", replace: "\"ableist wording\": () => false,", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "politeness-filler", find: "\"politeness filler\": (t) => !COPY.allowPlease && POLITENESS.test(t),", replace: "\"politeness filler\": () => false,", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "shouting", find: "\"shouting\": (t) => shouting(t).length > 0", replace: "\"shouting\": () => false", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "emoji-status", find: "\"emoji character\": (t) => !COPY.allowEmoji && EMOJI.test(t)", replace: "\"emoji character\": () => false", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "generic-button-label", find: "\"generic button label\": (t, kind) => kind === \"button\" && GENERIC_BUTTONS.has(t.toLowerCase().replace(/[.!\\s]+$/g, \"\")),", replace: "\"generic button label\": () => false,", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "question-title", find: "\"page title is a question\": (t, kind) => kind === \"title\" && /\\?\\s*$/.test(t),", replace: "\"page title is a question\": () => false,", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "first-person-plural", find: "\"first-person plural\": (t) => COPY.firstPerson !== \"allow\" && (FIRST_PLURAL.test(t) || FIRST_PLURAL_US.test(t)) && !ALLOWED_FIRST_PERSON.some((re) => re.test(t))", replace: "\"first-person plural\": () => false", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "mixed-voice", find: "return mine && yours ?", replace: "return false ?", also: [["if (got !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "vague-link", find: "    !x.described && !(x.named && !VAGUE_LINK.test(x.named)),", replace: "    true,", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "question-title", find: "if (h.closest(\"label, legend\") || h.querySelector(\"label, legend\")) continue;", replace: ";", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "error-wording", find: "\"framework error wording\": (t, kind) => kind === \"error\" && badWording(t),", replace: "\"framework error wording\": () => false,", also: [["if (actual !== expected) {", "if (false) {"]] },
  // Reading open shadow roots: a button or an error message a web component draws inside its own root.
  { audit: "copy-audit.js", check: "generic-button-label", find: "if (el.shadowRoot) roots.push(el.shadowRoot);", replace: ";", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "copy-audit.js", check: "error-wording", find: "if (el.shadowRoot) roots.push(el.shadowRoot);", replace: ";", also: [["if (actual !== expected) {", "if (false) {"]] },
  { audit: "foundations-audit.js", check: "inline-declaration", find: 'if (!prop.startsWith("--")) { inline.push(', replace: "if (false) { inline.push(" },
  { audit: "foundations-audit.js", check: "one-typeface", find: "if (m.families.length > 1) problems.push(", replace: "if (false) problems.push(" },
  { audit: "foundations-audit.js", check: "font-origin", find: "new URL(req.url()).origin !== ORIGIN) {", replace: "false) {" },
  { audit: "foundations-audit.js", check: "text-transform",
    find: '.filter((el) => ["uppercase", "capitalize"].includes(getComputedStyle(el).textTransform))', replace: ".filter(() => false)" },
  { audit: "foundations-audit.js", check: "elevation-set", find: "if (OPTS.maxShadows != null && m.shadows.length > OPTS.maxShadows)", replace: "if (false)" },
  { audit: "foundations-audit.js", check: "radius-set", find: "if (OPTS.maxRadii != null && m.radii.length > OPTS.maxRadii)", replace: "if (false)" },
  { audit: "foundations-audit.js", check: "dark-scheme-live", find: "if (changed) problems.push(", replace: "if (false) problems.push(" },
  { audit: "foundations-audit.js", check: "dark-scheme-contrast", find: "if (bad.length) problems.push(", replace: "if (false) problems.push(" },
  { audit: "unsafe-link-audit.js", check: "unsafe-scheme", find: "if (unsafe.includes(proto)) found.push(", replace: "if (false) found.push(" },
  { audit: "wcag-manual.js", check: "skip-link", find: "if (ahead > 5) {", replace: "if (false) {" },
  { audit: "wcag-manual.js", check: "skip-link", find: "if (!/main/i.test(landed)) {", replace: "if (false) {" },
  { audit: "wcag-manual.js", check: "page-title-unique", find: "else if (titles.has(title)) record(", replace: "else if (false) record(" },
  { audit: "wcag-manual.js", check: "page-title", find: "if (!title || title.trim().length < 3) record(", replace: "if (false) record(" },
  { audit: "wcag-manual.js", check: "page-language", find: "if (!lang) record(", replace: "if (false) record(" },
  { audit: "wcag-manual.js", check: "focus-visible", find: "if (!hasOutline && !hasRing) bad.push(", replace: "if (false) bad.push(" },
  { audit: "keyboard-audit.js", check: "viewport-width",
    find: "const WIDTH = Number(process.env.WIDTH || 1280);", replace: "const WIDTH = 1280;" },
];

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".csv": "text/csv" };

function serve() {
  const server = http.createServer((req, res) => {
    const p = path.join(FIXTURES, decodeURIComponent(req.url.split("?")[0]));
    if (!p.startsWith(FIXTURES)) { res.writeHead(403); return res.end(); }
    // A file named <page>.redirect holds "<status> <location>" and makes <page> answer with that redirect, so a fixture can
    // stand in for a retired page (PAT-064).
    if (fs.existsSync(p + ".redirect")) {
      const [status, location] = fs.readFileSync(p + ".redirect", "utf8").trim().split(/\s+/);
      res.writeHead(Number(status), { Location: location });
      return res.end();
    }
    fs.readFile(p, (err, body) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
      res.end(body);
    });
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// Async on purpose: the fixture server lives in this process, and a synchronous spawn would block
// its event loop, so the audit's page load would hang until the timeout.
function exec(cmd, args, opts) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, opts);
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    const timer = setTimeout(() => { child.kill("SIGKILL"); resolve({ out, error: "timed out after 90s" }); }, 90000);
    child.on("error", (e) => { clearTimeout(timer); resolve({ out, error: String(e) }); });
    child.on("close", () => { clearTimeout(timer); resolve({ out }); });
  });
}

// Calls one exported check of an audit against the one fixture page. The check records through
// `captureInto`, so what it reports is read directly, without the rest of the audit's run.
const harness = (audit, fn) => `
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const audit = require("./${audit}");
const found = [];
audit.captureInto((criterion, where, detail) => found.push({ criterion, where, detail }));
(async () => {
  const page0 = process.env.FIXTURE_PAGE.split(",")[0];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(process.env.BASE_URL + page0, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(150);
  const focusable = await page.evaluate(() => document.querySelectorAll("a[href], button, input, select, textarea, [tabindex]").length);
  await audit.${fn}(page, page0);
  await browser.close();
  console.log("1 screens checked, " + focusable + " focusable controls");
  found.forEach((f) => console.log("FINDING " + f.criterion + ": " + f.detail));
  console.log(found.length ? found.length + " screen(s) with findings" : "no findings");
})();
`;

const pagesOf = (run) => run.pages || [run.page];
const checksOf = (f) => f.checks || f.axe.map((x) => "axe:" + x);
// A fail run says what must be in the report: literal text, or (for axe) a rule id on its own report line.
const reported = (run, out) => run.axeRule
  ? new RegExp("^[A-Z?]+\\s+" + run.axeRule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "m").test(out)
  : !run.contains || out.includes(run.contains);

async function runAudit(audit, tmp, base, run, srcDir = __dirname) {
  const profile = PROFILES[audit];
  if (!profile) return { verdict: "ERROR", detail: `no output profile for ${audit}; add one to PROFILES` };
  const src = path.join(srcDir, audit);
  if (!fs.existsSync(src)) return { verdict: "ERROR", detail: `${src} does not exist` };
  fs.copyFileSync(src, path.join(tmp, audit));
  fs.copyFileSync(ADAPTER, path.join(tmp, "targets.js"));
  // Module mode: call one exported check through a harness, not the audit's whole command line.
  let entry = audit;
  if (profile.module) {
    entry = "harness-" + audit;
    fs.writeFileSync(path.join(tmp, entry), harness(audit, profile.module.fn));
  }
  const fileArg = profile.fileArg ? [path.join(FIXTURES, pagesOf(run)[0])] : [];
  const r = await exec("node", [entry, ...(run.args || []), ...fileArg], {
    cwd: tmp,
    env: {
      ...process.env,
      NODE_PATH: path.join(ROOT, "node_modules"),
      BASE_URL: base,
      FIXTURE_PAGE: pagesOf(run).map((x) => "/" + x).join(","),
      // "$FIXTURES" in a value stands for the fixtures directory, so a manifest can name a file there.
      ...Object.fromEntries(Object.entries(run.env || {}).map(([k, v]) => [k, String(v).replace("$FIXTURES", FIXTURES)])),
    },
  });
  const out = r.out;
  if (r.error) return { verdict: "ERROR", detail: r.error, out };
  const ex = profile.examined(out, run);
  if (ex === undefined || ex === null) return { verdict: "ERROR", detail: "the audit did not say how many pages it checked", out };
  // CHECK vacuous-run
  if (Number(ex) !== pagesOf(run).length) return { verdict: "VACUOUS", detail: `examined ${ex} page(s), expected ${pagesOf(run).length}`, out };
  if (profile.looked && !(Number(profile.looked(out)) >= 1)) return { verdict: "VACUOUS", detail: "looked at 0 controls", out };
  const failed = profile.fail.test(out);
  const passed = profile.pass.test(out);
  if (failed && !passed) return { verdict: "fail", out };
  if (passed && !failed) return { verdict: "pass", out };
  return { verdict: "ERROR", detail: "could not tell pass from fail in the output", out };
}

// One mutant per axe rule a fixture covers: the suite's own axe.run call, with that single rule
// disabled. It shows each fixture depends on the rule being run by this suite, not on axe working.
const AXE_RUN = '{ runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] }';
const axeMutants = (manifest) => manifest.fixtures.filter((f) => f.axe).flatMap((f) => f.axe.map((id) => ({
  audit: f.audit, check: "axe:" + id, find: AXE_RUN,
  replace: `{ runOnly: { type: "tag", values: tags }, rules: { ${JSON.stringify(id)}: { enabled: false } }, resultTypes: ["violations"] }`,
})));

async function mutants(manifest, base, tmp) {
  const lines = [];
  let bad = 0;
  const ALL = [...MUTANTS, ...axeMutants(manifest)].filter((m) => !process.env.AUDIT || m.audit === process.env.AUDIT);
  for (const m of ALL) {
    const src = fs.readFileSync(path.join(__dirname, m.audit), "utf8");
    const n = src.split(m.find).length - 1;
    if (n !== 1) { lines.push(`FAIL  ${m.audit}#${m.check}: the code to mutate occurs ${n} times (want exactly 1)`); bad++; continue; }
    const dir = fs.mkdtempSync(path.join(tmp, "mutant-"));
    let mutated = src.replace(m.find, m.replace);
    // The audit checks its own probe table at start-up and exits if a check is wrong. A mutant that
    // trips that is "noticed" by the audit's own control, not by a fixture, so disable it here.
    for (const [f, r] of m.also || []) {
      if (mutated.split(f).length - 1 !== 1) { lines.push(`FAIL  ${m.audit}#${m.check}: the companion code to mutate does not occur exactly once`); bad++; mutated = null; break; }
      mutated = mutated.replace(f, r);
    }
    if (mutated === null) continue;
    fs.writeFileSync(path.join(dir, m.audit), mutated);
    const mine = manifest.fixtures.filter((f) => f.audit === m.audit && checksOf(f).includes(m.check));
    if (!mine.length) { lines.push(`FAIL  ${m.audit}#${m.check}: no fixture lists this check`); bad++; continue; }
    const broke = [];
    for (const f of mine) for (const run of f.runs) {
      const res = await runAudit(m.audit, tmp, base, run, dir);
      const stillOk = res.verdict === run.expect && !(run.expect === "fail" && !reported(run, res.out));
      if (!stillOk) broke.push(`${pagesOf(run).join("+")}${run.env ? " " + Object.entries(run.env).map(([k, v]) => k + "=" + v).join(" ") : ""}`);
    }
    // CHECK mutant-noticed
    if (broke.length) lines.push(`  ok  ${m.audit}#${m.check} disabled: noticed by ${broke.join("; ")}`);
    else { lines.push(`FAIL  ${m.audit}#${m.check} disabled: every fixture still behaved as the manifest says, so none of them tests this check`); bad++; }
  }
  console.log(lines.join("\n"));
  console.log(bad ? `\n${bad}/${ALL.length} mutants were NOT noticed` : `\nall ${ALL.length} mutants were noticed by their fixtures`);
  return bad;
}

async function main() {
  const selftest = process.argv.includes("--selftest");
  const manifest = JSON.parse(fs.readFileSync(path.join(FIXTURES, "manifest.json"), "utf8"));
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "spec-fixtures-"));
  let bad = 0, total = 0;
  const lines = [];

  if (process.argv.includes("--mutants")) {
    const b = await mutants(manifest, base, tmp);
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(b ? 1 : 0);
  }

  // AUDIT=row-actions-audit.js narrows a run to one audit while it is being written. A full run leaves it unset.
  for (const f of manifest.fixtures.filter((f) => !process.env.AUDIT || f.audit === process.env.AUDIT)) {
    for (const run of f.runs) {
      total++;
      // The selftest inverts every expectation. If the runner can tell pass from fail, every run
      // must now come out as a mismatch; a runner that agrees with whatever it is told fails here.
      // CHECK inverted-expectation
      const expect = selftest ? (run.expect === "pass" ? "fail" : "pass") : run.expect;
      const res = await runAudit(f.audit, tmp, base, run);
      const env = run.env ? " " + Object.entries(run.env).map(([k, v]) => `${k}=${v}`).join(" ") : "";
      const label = `${f.rules.join("+")} ${f.audit}#${checksOf(f).join(",")} ${pagesOf(run).join("+")}${env}`;
      let ok = res.verdict === expect;
      let why = ok ? "" : ` got ${res.verdict}${res.detail ? " (" + res.detail + ")" : ""}`;
      // CHECK fail-for-stated-reason
      if (ok && expect === "fail" && !selftest && !reported(run, res.out)) {
        ok = false;
        why = ` failed, but not for the stated reason: the report does not contain ${JSON.stringify(run.axeRule || run.contains)}`;
      }
      if (selftest) {
        // In the selftest a mismatch is the success condition.
        const mismatched = res.verdict !== expect && (res.verdict === "pass" || res.verdict === "fail");
        lines.push(`${mismatched ? "  ok " : "FAIL "} ${label} (expectation inverted: wanted ${expect}, got ${res.verdict})`);
        if (!mismatched) bad++;
      } else {
        lines.push(`${ok ? "  ok " : "FAIL "} ${label} (expected ${expect}${why})`);
        // What the audit itself said, so a run in another engine can be read without reproducing it.
        if (!ok && res.out && process.env.BROWSER) lines.push(res.out.trim().split("\n").slice(0, 14).map((l) => "        | " + l).join("\n"));
        if (!ok) bad++;
      }
    }
  }
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(lines.join("\n"));
  if (total === 0) { console.log("\nno fixtures ran: a run that examined nothing has not passed"); process.exit(1); }
  if (selftest) {
    console.log(bad ? `\nSELFTEST FAILED: ${bad}/${total} runs did not register the inverted expectation` : `\nselftest ok: all ${total} runs registered an inverted expectation as a mismatch`);
  } else {
    console.log(bad ? `\n${bad}/${total} fixture runs failed` : `\n${total}/${total} fixture runs behaved as the manifest says`);
  }
  process.exit(bad ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
