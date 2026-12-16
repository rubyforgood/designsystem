// A control harness for what this repo can actually run in CI -- not the same thing as
// audit-selftest.js, and that difference is the point, not an oversight.
//
// audit-selftest.js (the original control harness, per the audit-suite skill) plants a defect and
// a benign look-alike directly into a live Human Essentials page and checks each audit reports on
// exactly the right one. It needs a running Rails app with seeded data and imports the Rails
// adapter (./targets, the sibling of this one) directly. There is no Rails app in this repo, so it
// cannot run here, and porting its mutation-injection pattern to be adapter-agnostic is real,
// unstarted work -- noted in docs/portability/, not silently worked around.
//
// What this repo *does* have is docs/portability/adapter-reference-app.md's documented, measured
// outcome for each audit run against examples/reference-app -- some clean, some catching a
// deliberately planted violation, some crashing on a known, written-up gap. Re-running them and
// diffing against that documented outcome is a real regression check: it fails the way a control
// harness should fail -- when behavior drifts from what was actually verified -- rather than
// merely asserting "exit 0", which would be silently wrong for the three audits documented to
// exit non-zero on purpose.
//
// Usage: node known-outcomes.js
// Exit 0 if every audit's exit code matches its documented outcome; 1 if any drifted, printing
// which and how -- drift is data, not just a build failure, the same discipline the rest of this
// suite applies to its own findings.
const { execFileSync } = require("child_process");

// Documented in docs/portability/adapter-reference-app.md. Update both together.
const EXPECTED = {
  "keyboard-audit.js": { exit: 0, why: "genuinely portable, no findings" },
  "wcag-audit.js": { exit: 0, why: "genuinely portable, 0 axe violations" },
  "disclosure-audit.js": { exit: 1, says: "1 with a defect", why: "detection portable, Local pixel thresholds flag this app's different-but-reasonable CSS" },
  "table-audit.js": { exit: 0, why: "vacuous pass -- .data-table class coupling, not a real clean bill of health" },
  "row-actions-audit.js": { exit: 0, why: "clean on the dashboard's table (1 table, 2 actions a row); five deliberate breaks of it were each reported" },
  "native-dialog-audit.js": { exit: 0, why: "clean: the dashboard's three Delete buttons each open the page's own dialog; two deliberate breaks (a native confirm(), no dialog) were reported" },
  "export-scope-audit.js": { exit: 0, why: "clean: the dashboard's export holds the whole filtered list from the first page, a later page and a sorted view (4 exports compared); two deliberate breaks (page only, filters dropped) were reported" },
  "table-sort-audit.js": { exit: 0, why: "clean: pressing Name marks it ascending, pressing it again descending; five deliberate breaks of it were each reported" },
  "live-results-audit.js": { exit: 0, why: "clean on /dashboard?live=1 (an in-place filter with a status region outside the results, a debounced search, the address and export link following); seven deliberate breaks of it were each reported" },
  "nav-current-audit.js": { exit: 0, why: "clean on the two pages the navigation links to (Dashboard and Settings each mark themselves current); on its first run the audit reported that neither did, and the page was fixed. Two deliberate breaks (nothing marked, everything marked) were each reported" },
  "tenant-shown-audit.js": { exit: 0, why: "clean: every signed-in page names the tenant (Example Org) in its banner; a copy whose banner names only the person was reported" },
  "print-audit.js": { exit: 0, why: "clean on /dashboard once the print styles hide the banner and the sidebar; before them the audit reported both still printing" },
  "retired-pages-audit.js": { exit: 0, why: "clean: /reports/summary answers 301 to /dashboard, which answers; the route was added for this audit, and a copy answering 302 or 404 is reported by the fixtures" },
  "detail-list-audit.js": { exit: 0, why: "clean on /projects/1, the one record page the reference app has (a description list of four values, one a dash and one a link); the page was added for this audit, and blank values are reported by the fixtures" },
  "reflow-audit.js": { exit: 0, why: "clean at 320px on both pages: neither scrolls sideways and nothing is cut off. A copy with a 700px banner was reported by both checks" },
  "clipped-text-audit.js": { exit: 0, why: "clean at 320px: 3 clipping boxes with text read on the two pages (the dashboard's names are cut with an ellipsis, so a long one says so); a copy of the app without the ellipsis was reported" },
  "overlay-fit-audit.js": { exit: 0, why: "clean at 320x640: the three Delete buttons each open the page's own dialog (3 opened, 6 controls read), which fits; a copy with the dialog 26rem wide and no maximum was reported on all three" },
  "short-viewport-audit.js": { exit: 0, why: "clean at 740x360: the reference app's header is sticky (about 37px of 360), counted on both pages; a copy with a 160px-taller header was reported on both" },
  "target-size-audit.js": { exit: 0, why: "clean at 1280 and 375px once the reference app gave its text fields a 28px minimum height and its checkbox label padding; before that the audit reported the checkbox and label as 152x18 and the email field as 279x21, which were real. A copy without the CSS is reported again" },
  "selection-audit.js": { exit: 0, why: "clean on /dashboard?select=1 (three rows, a header box, a status count, a Shift range); four deliberate breaks (unnamed rows, a header that never reads partly, no count, no range) were each reported" },
  "pinned-columns-audit.js": { exit: 0, why: "clean on /dashboard?columns=many (Name pinned on a scrolling table, scroll-padding clears it); three deliberate breaks (no scroll-padding, a table that fits, a pinned column that is too wide) were each reported" },
  "copy-audit.js": { exit: 1, says: "2 finding(s)", why: "catches the two deliberately planted copy violations" },
  "icon-audit.js": { exit: 1, says: "icon-lexicon.json", why: "crash -- missing icon-lexicon.json, a content dependency, not adapter coupling" },
  "tooltip-audit.js": { exit: 1, says: "tooltip-audit.js:115", why: "crash -- hardcoded /donations path plus an unguarded null deref" },

  // Second batch -- docs/portability/adapter-reference-app.md's "second batch" section.
  "address-audit.js": { exit: 0, why: "clean on the one address form (/addresses/new); four deliberate breaks of it were each reported" },
  "confirm-audit.js": { exit: 1, says: "not the app's own dialog (3)", why: "changed 2026-12-09 -- the dashboard's Delete buttons now carry data-confirm, so it finds them and then looks for the Rails app's own dialog markup (`data-confirm-dialog-target`), which this app does not have: 3 findings that are coupling, not defects. native-dialog-audit.js is the portable version" },
  "flash-of-hidden-audit.js": { exit: 0, why: "clean -- no client-side JS to cause a flash" },
  "layout-shift-audit.js": { exit: 0, why: "clean -- every screen under Chrome's 0.02 CLS noise floor" },
  "overlay-audit.js": { exit: 0, why: "vacuous pass -- no dialogs/popovers on this app" },
  "responsive-audit.js": { exit: 0, why: "12 real findings (reflow, target size), but this audit doesn't gate exit code on findings" },
  "route-sweep.js": { exit: 0, why: "1 real finding (no brand font loaded), but this audit doesn't gate exit code on findings" },
  "tab-set-audit.js": { exit: 0, why: "vacuous pass -- no tab UI on this app" },
  "wayfinding-audit.js": { exit: 0, why: "clean -- every screen is a nav root or carries a breadcrumb" },
  "wcag-manual.js": { exit: 1, says: "skip link moved focus to", why: "real findings -- confirmed skip-link/tabindex defect, not coupling" },
  "wcag22-audit.js": { exit: 1, says: "EXAMINED NOTHING", why: "real findings -- same skip-link defect wcag-manual.js finds" },
  "button-audit.js": { exit: 0, why: "fixed -- PRIMARY_ALT_EMAIL is now an optional adapter export" },
  "audit-selftest.js": { exit: 1, says: "FAIL 2.4.7", why: "fixed from a crash to a graceful run -- 8/13 controls skip (no rail fixture), 1 genuine FAIL (2.4.7, not yet investigated)" },
  "form-validation-audit.js": { exit: 0, why: "fixed -- MODALS is now an optional adapter export, this app has none" },
  "adapter-check.js": { exit: 0, why: "the reference adapter carries the contract: 3 screens, two roles, and a sign-in that loads a page" },
  "form-flow-audit.js": { exit: 0, why: "clean on the one server-rendered form (/projects/new); eleven deliberate breaks of it were each reported" }
};

let drift = 0;
// `says` pins a phrase the audit prints when it exits non-zero, because an exit code alone cannot tell the documented failure from a different one:
// in another engine an audit expected to exit 1 could exit 1 for an unrelated reason and still match. It is checked only where the exit code is non-zero.
// A pin is a phrase every engine prints: a crash is pinned to the audit's own line (the engines word a TypeError differently), not to the message.
for (const [file, { exit: expected, says, why }] of Object.entries(EXPECTED)) {
  let actual = 0, output = "";
  try {
    execFileSync("node", [file], { stdio: "pipe" });
  } catch (e) {
    actual = e.status ?? 1;
    output = `${e.stdout || ""}${e.stderr || ""}`;
  }
  // CHECK outcome-pinned
  const saidIt = !says || output.includes(says);
  const ok = actual === expected && saidIt;
  console.log(`${ok ? "  ok " : "DRIFT"}  ${file.padEnd(24)} expected ${expected}, got ${actual}${actual === expected && !saidIt ? `, but it did not say "${says}"` : ""}  (${why})`);
  if (!ok) {
    drift++;
    // What the audit said, so a drift in another engine can be read without running it again there.
    console.log(output.trim().split("\n").slice(-25).map((l) => "        | " + l).join("\n"));
  }
}

console.log(`\n${Object.keys(EXPECTED).length - drift}/${Object.keys(EXPECTED).length} match their documented outcome.`);
if (drift > 0) {
  console.log(`${drift} drifted. Update docs/portability/adapter-reference-app.md AND this file's`);
  console.log("EXPECTED map together, with a reason -- drift is worth understanding before silencing.");
}
process.exit(drift > 0 ? 1 : 0);
