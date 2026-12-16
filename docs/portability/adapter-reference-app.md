# Adapter: examples/reference-app

Phase 2's second worked example of the adapter contract in
`.claude/skills/design-system-migration/templates/adapter.md`, alongside `adapter-rails.md`. That
file says outright: "whether this shape survives contact with Django or Next.js is unknown until
somebody tries." This is the first actual try.

**The question this answers:** the audit tooling classification (Phase 0) claimed 21 of 22 JS
audits are "likely portable via the adapter." This runs 7 of them, unmodified, against a real
second app, and reports what actually happened — not what was assumed.

## The target

`examples/reference-app/` — a ~230-line Node `http` server, zero dependencies, zero framework.
Deliberately unlike Rails on every axis an audit might quietly assume: no ERB, no Devise (sign-in
fields are `#identifier`/`#secret`, not `name="user[email]"`), no Tailwind class vocabulary copied
from `design.md`, two roles instead of three (no partner-equivalent audience at all, rather than
inventing one to keep the shapes familiar). Built to fail honestly rather than to pass by
resembling Human Essentials.

The adapter: `bin/design/adapters/reference-app/targets.js`, implementing the same nine exports as
`bin/design/targets.js`. Route enumeration reads the app's own dispatch table
(`route-targets.js` — the "walk the app directory" case from `adapter.md`, since there's no
framework router to introspect). `PARTNER` is an honest `() => false`, not a fabricated third
role.

## Method

Copy an audit file **byte-for-byte**, unmodified, into the adapter's directory so its
`require("./targets")` resolves to the new adapter instead of Rails's. Run it against the running
reference app. If the claim "swap the adapter and it runs unmodified" is true, this either works or
fails for reasons that are about the *audit's own assertions*, not about wiring.

7 of the 21 "likely portable" audits were run this way: `keyboard-audit.js`, `tooltip-audit.js`,
`table-audit.js`, `disclosure-audit.js`, `wcag-audit.js`, `icon-audit.js`, `row-actions-audit.js`.
Chosen to span the different shapes Phase 1 found (plain seam import, the RUNS-duplicate pattern,
the 2-role-subset pattern), not to be a random sample.

## Results

| Audit | Outcome | Why |
| --- | --- | --- |
| `keyboard-audit.js` | **Clean.** Ran unmodified, 3 screens, no findings. | Pure focus/tabindex/`inert` checks — genuinely portable, no Local values embedded. |
| `wcag-audit.js` | **Clean**, after one bug fix (below). 3 pages, 0 axe violations, gracefully skipped 5 hardcoded HE paths as 404. | The axe-core scan itself is fully portable. The hardcoded `SIGNED_OUT` path list (already flagged in Phase 1) degrades gracefully instead of crashing — the `audit()` function's own status check absorbs it. |
| `disclosure-audit.js` | **Partial.** Correctly *found* the reveal via `aria-controls` — no coupling there — then flagged it as defective: 22px indent (wants ≥20px, passes), no left rule, hangs 12px off its trigger (wants 6px), doesn't line up with its label. | Detection mechanism is portable; the exact pixel thresholds are Local (confirms Phase 0's tagging of this section almost exactly). My reference app's CSS is reasonable, just not HE's specific numbers. |
| `table-audit.js` | **Silent vacuous pass.** Exit 0, reported `rows: 0` on `/dashboard`, which has a real 3-row table. | Selector is `table.data-table tbody tr`. My table has no `data-table` class. This is the exact "vacuous pass" failure mode `audit-suite` warns about — a clean exit that means nothing was actually checked, not that nothing was wrong. |
| `row-actions-audit.js` | **Same vacuous pass**, same cause. "0 tables, 0 with row actions." | Corroborates `table-audit.js` — the `.data-table` class-name coupling isn't a one-off, it's load-bearing across multiple audits. |
| `tooltip-audit.js` | **Crash.** Uncaught `TypeError: Cannot read properties of null (reading 'focus')`, exit 1. | Its keyboard-focus verification is hardcoded to `page.goto(BASE + "/donations", ...)` — a literal Human Essentials route — then queries `main .cell-actions [data-tooltip]` and calls `.focus()` on the result with no null check. Neither the path nor the selector exist on a different app, and the audit doesn't check before dereferencing. |
| `icon-audit.js` | **Crash**, different kind. `ENOENT: icon-lexicon.json`. | Not adapter coupling at all — `icon-audit.js` reads `bin/design/icon-lexicon.json`, a **content dependency** co-located with the script (the app's own icon-to-meaning vocabulary), declared honestly in its own header (`AUDIT-READS: RENDER, bin/design/icon-lexicon.json`). A third coupling category, distinct from code-coupling-to-Rails and hardcoded-pixel-values. |

## Bugs this run found in Phase 1's own fixes

Two of the seven crashed not from the audit's original code but from **my own Phase 1
de-duplication**, before this run:

- `wcag-audit.js`'s new `emailFor` derivation did `RUNS.find(([, p]) => p === PARTNER)[0]` —
  correct against the Rails adapter (which has all three roles) and an unguarded crash against
  this one (which has two). Fixed with optional chaining (`?.[0]`); the existing
  `if (email) await signIn(...)` guard downstream already handled an undefined email correctly, so
  the only bug was the `[0]` access itself.
- The same pattern, same fix, applied proactively to three more call sites written in the same
  pass (`tab-set-audit.js`, `audit-selftest.js`, `wcag22-audit.js`) before they could fail the same
  way, even though those look for `BANK` rather than `PARTNER` and are lower risk.

**This is the actual value of Phase 2, stated plainly:** these four bugs were invisible by
inspection. `node --check` passed on all of them; `seam-check.rb` passed; reading the code, the
derivation looked obviously correct. They only surfaced by running against an app with a
genuinely different role count — which is exactly why Phase 0's "likely portable, not yet
verified" hedge on the classification doc mattered, and why asserting portability without a
second adapter would have been wrong in a way nothing short of running one would have caught.

## What this means for the plan

Three distinct portability problems, not one, now with real instances of each:

1. **Adapter/wiring coupling** — fixed by Phase 1's work (the seam) and now measured, not just
   claimed, to hold for at least `keyboard-audit.js` and `wcag-audit.js`.
2. **Local values embedded in an audit's own assertions** (exact classes, pixel thresholds, a
   hardcoded path) — `table-audit.js`, `row-actions-audit.js`, `disclosure-audit.js`'s thresholds,
   `tooltip-audit.js`'s `/donations` + `.cell-actions`. This is Phase 4's job (reparameterize
   against tokens/config), not Phase 1/2's.
3. **Content dependencies co-located with an audit** — `icon-audit.js`'s lexicon file. Different
   from #2: not a value baked into code, a whole reference file the audit expects to find beside
   itself. Needs its own treatment — likely: the adapter directory supplies its own version of the
   file, the same way it supplies its own `targets.js`.

**Resolved 2026-09-23, in a later session.** This section originally read: "Also unresolved,
surfaced again by actually building a second adapter (first noted in
`audit-tooling-classification.md`): the contract's export *names* are Human Essentials'
vocabulary (`BANK`/`PARTNER`/`ADMIN`), not generic ones. This adapter had to export under those
same names for the copied audit files' destructuring to resolve at all, even though this app's
actual roles are 'member' and 'admin.' Renaming the contract itself is a bigger, separate decision
— noted, not done here." Per evidence-discipline, annotated rather than deleted: the finding was
real, and this is the record of it having been acted on rather than just noticed.

The contract now exports `PRIMARY`/`SECONDARY`/`ADMIN` — both adapters (`bin/design/targets.js`
and this one) and every one of the 13 audit files that destructured the old names by identifier
were updated together, in the same pass, specifically because a partial rename (some files on the
old names, some on the new) would have silently broken imports rather than just leaking
vocabulary. Verified with the full `known-outcomes.js` harness before and after: all 8 documented
outcomes unchanged, confirming the rename was a pure identifier change with no behavioral side
effects. `PARTNER` becoming `SECONDARY` rather than something tied to this reference app's own
"member" vocabulary was deliberate — the contract's names describe the *shape* of a role (the
default/primary audience, an optional second distinct portal, an admin tier), not any one
adopter's domain words for it.

## Results: second batch (14 more scripts, 2026-09-24)

Phase 2's remaining "likely portable" scripts from `docs/portability/audit-tooling-classification.md`,
run the same way: copied unmodified into this adapter directory, executed against the running
reference app, every "clean" result checked against `examples/reference-app/server.js`'s actual
markup before being trusted (per `audit-suite`'s provenance rule — a green exit is not, by itself,
evidence of anything).

| Audit | Outcome | Why |
| --- | --- | --- |
| `address-audit.js` | **Clean, 4 address fields on 1 screen**, 0 findings (changed 2026-12-09; it was a vacuous pass, 0 fields). | The reference app now has an address form, `/addresses/new`, served but not in `ROUTES` and listed in the adapter's `ADDRESS_PAGES` (for the reason `/projects/new` is in `FORM_PAGES`). Four deliberate breaks of it are reported: see the section at the end. |
| `confirm-audit.js` | **Exit 1, changed 2026-12-09** (it was a vacuous pass, 0 confirmations). The dashboard's three Delete buttons now carry `data-confirm`, so it finds them, and it then looks for the Rails app's own dialog markup (`data-confirm-dialog-target`), which this app does not have: 3 findings that are coupling, not defects. | It is not portable and was only passing because there was nothing to find. `native-dialog-audit.js` is the portable version (see the section at the end). |
| `flash-of-hidden-audit.js` | **Clean.** 3 pages checked, nothing painted then hidden. | No client-side JS on the reference app to cause a flash — real, if unexciting, clean result. |
| `layout-shift-audit.js` | **Clean.** Every screen under Chrome's 0.02 noise floor. | Genuinely portable measurement (Cumulative Layout Shift is a browser-native metric, not a Local value). |
| `overlay-audit.js` | **Vacuous pass.** 0 dialogs/popovers opened across 3 screens (0 with anything to open). | No modal/overlay UI on the reference app. Same "nothing there to check" shape as `address-audit.js`. |
| `responsive-audit.js` | **Real findings, portable.** 12 findings across 2 pages: horizontal swipe at 320px on `/dashboard`, and a 152×18 `<input>` under the 24px target-size minimum on `/settings` at every width tested. | Both are genuine WCAG issues (1.4.10 Reflow, 2.5.8 Target Size Minimum) on the reference app's own unstyled markup — confirmed by reading `server.js`: `#notify-email` on `/settings` has no sizing applied at all. Detection is fully portable; exits 0 regardless of findings (this audit doesn't gate its own exit code on finding count — worth knowing before wiring it into CI as a pass/fail gate). |
| `route-sweep.js` | **Real finding, portable.** 3/3 screens flagged: "font sans-serif". | The reference app never loads a brand font — real, correctly-detected gap. Same exit-code caveat as `responsive-audit.js`: findings present, exit 0. |
| `tab-set-audit.js` | **Vacuous pass.** 0 tabs across 0 discovered sets. | No tab UI on the reference app. Genuine absence. |
| `wayfinding-audit.js` | **Clean.** 3 screens, every one either a nav root or carries a breadcrumb. | Portable structural check; reference app's nav happens to satisfy it. |
| `wcag-manual.js` | **Real findings, portable, exit 1.** Flags 1.4.4/1.4.10/1.4.12/2.4.7 zoom/reflow/spacing checks and 2.4.1/2.4.2 bypass-blocks/page-title checks. | Confirmed against `server.js`: the skip link's target (`<main id="main">`) has no `tabindex="-1"`, so it's a real 2.4.1 Bypass Blocks defect, not a false positive. Manual-technique checks, no Local values embedded. |
| `wcag22-audit.js` | **Real findings, portable, exit 1.** WCAG 2.2-specific criteria (2.4.11 Focus Not Obscured, 2.5.7 Dragging, 3.2.6 Consistent Help, 3.3.7/3.3.8). | Same skip-link defect surfaces here too (2.4.11-adjacent), confirmed genuine, not coupling. |
| `button-audit.js` | **Fixed.** Was a hard crash (~30s timeout signing in as a hardcoded, Human-Essentials-only literal, `user_1@example.com`, that doesn't exist on any other app). Now exits 0, 2 roles checked, 0 findings. | The audit's own fourth pass (checking that the same action renders the same way for two *different* users of PRIMARY's role) needed a second identity the adapter contract never provided. Fixed by adding an **optional** `PRIMARY_ALT_EMAIL` export to `targets.js` — the Rails adapter provides it (keeping the original check), this adapter doesn't (it has only one PRIMARY-role user), and the audit now degrades to its three standard passes instead of crashing when it's absent. Also wrapped the sign-in step itself in a try/catch, matching the audit's own existing per-path skip pattern, as defense in depth. |
| `audit-selftest.js` | **Fixed.** Was a hard crash (5s timeout in `ensureRail`, waiting on `.table-rail-track`, a Human Essentials-specific scroll-rail component this app doesn't have). Now exits 1 (see below), 5/13 controls ran, 8 skipped, 1 genuine FAIL. | This file is inherently HE-coupled by design — it's a regression harness for the *checking library's logic*, exercised against real HE markup fixtures (a scroll rail, a specific help-link, frozen columns), not meant to be a portable audit in the same sense as the others. The fix wasn't to make it portable (that would mean synthesizing every fixture, out of scope here) but to make it **fail honestly**: `ensureRail` now throws a clear, specific error instead of an opaque Playwright timeout when `.table-scroll` doesn't exist, and every control runs inside a try/catch that turns a missing-fixture error into a logged `SKIP`, not a crash that kills the other 12 controls. The one surviving FAIL (2.4.7, focus-indicator-suppression) is a genuine, newly surfaced finding worth a follow-up — not yet investigated. |
| `form-validation-audit.js` | **Fixed.** Was 4 false "could not be opened" findings (a hardcoded `MODALS` list of 4 Human-Essentials-specific modal triggers — CSV import, invite-user, etc. — none of which exist on any other app). Now exits 0, 0 forms/0 modals checked, 0 findings (this app currently has no `new`-route forms or modals at all). | Same reparameterize-against-the-adapter fix as `button-audit.js`: `MODALS` moved out of the audit script and into `targets.js` as an **optional** export, with the audit falling back to `[]` when an adapter doesn't provide one. The Rails adapter keeps its four hand-cataloged modals; this adapter reports zero, honestly, instead of four false negatives. |

Combined with the original 8, that's **22 of ~40** scripts with real, measured portability evidence.
Of the 14 in this batch: 4 are vacuous passes on an app that genuinely has no matching UI at all
(address, confirm, overlay, tab-set), 3 are clean passes on a real check (flash-of-hidden,
layout-shift, wayfinding), 4 surface real, confirmed findings (responsive, route-sweep, wcag-manual,
wcag22-audit — the latter two share one underlying skip-link defect), and 3 needed an actual code
fix, now applied (button, audit-selftest, form-validation).

## Reproducing this

```bash
npm install                                   # playwright, once
npx playwright install chromium               # browser binary, once
npm install --no-save --prefix /tmp/axe axe-core   # for wcag-audit.js only

node examples/reference-app/server.js &       # PORT defaults to 4100
rm -f /tmp/reference-app-targets.json         # force a fresh route list

cd bin/design/adapters/reference-app
node keyboard-audit.js                        # etc.
```

## Kept as a running regression check (Phase 6)

The exact outcomes above — which audits run clean, which crash, which vacuously pass — are pinned
in `bin/design/adapters/reference-app/known-outcomes.js` and run on every push/PR by
`.github/workflows/checks.yml`. This isn't `audit-selftest.js` (the original control harness,
per the `audit-suite` skill) — there's no Rails app in this repo for that harness to plant defects
into — it's the closest equivalent this repo can actually run: proof that these documented
findings haven't silently drifted, in either direction, rather than a one-time snapshot that goes
stale the moment anyone touches `examples/reference-app` or the copied audits.

## Annotation, 2026-12-08: canonical audits have moved ahead of the adapter copies

The outcomes above were measured against the copies of each audit that live in
`bin/design/adapters/reference-app/`, and `known-outcomes.js` still runs those copies. Since then the
canonical audits in `bin/design/` have changed, for the spec's fixture tests (see
[`spec/README.md`](../../spec/README.md)). The copies were deliberately **not** updated, because doing
so would change documented outcomes and each such change needs its own measured re-run. The differences:

| Audit | What changed in `bin/design/` | What the adapter copy still does |
| --- | --- | --- |
| `tooltip-audit.js` | The behavior section is driven by an optional `TOOLTIP_BEHAVIOR` adapter export and prints "skipped" without one. The unguarded dereference is gone. | Still hardcodes `/donations` and crashes, as documented above. Run against the reference app, the canonical version exits 0 and reports `0 icon-only controls across 3 screens, 0 defects` with the behavior section skipped, which is a vacuous pass. |
| `keyboard-audit.js` | Finds click-only elements through a wrapped `addEventListener` and `onclick`, not only Stimulus's `data-action`. | Matches only `data-action`. On the reference app both report no findings across 3 screens. |
| `wcag-audit.js` | Also runs axe's `best-practice` and `wcag22aa` rules, in a separate group that fails the run (`WCAG_ONLY=1` restores the old behavior); prints the real axe version. | Runs the four 2.1 tags only. On the reference app the canonical version reports no violations in either mode (3 screens). |
| `wcag-manual.js` | Gained `// CHECK` markers only. | Unchanged behavior. |
| `unsafe-link-audit.js` | New. Not in `known-outcomes.js`. On the reference app it reports `no unsafe links` across 3 screens. | Not applicable. |

Each of those reference-app results is weak for the same reason as the rest of this document: the
reference app has three screens.

## Added 2026-12-09: `form-flow-audit.js`, and a form on the reference app

The Patterns chapter's "Forms and validation" rules (PAT-001, 002, 003, 004, 006) needed an audit that looks at
a real server-rendered form, so `form-flow-audit.js` was written and the reference app gained one: `/projects/new`,
which posts to `/projects`, validates on the server and sends the whole page back. A first run of the actions-aligned check reported this form, because its labels sit beside the inputs and the check measured the inputs' edge; the check was changed to count a field's label (PAT-008), which is the column. It is served but deliberately
not in `ROUTES`, so every other row in this document still describes three screens; the adapter lists it as
`FORM_PAGES`, the way a modal is listed in `MODALS`.

| Run | Result |
| --- | --- |
| Against the form as built | `1 form(s) checked, 3 field(s) read`, `no findings`, exit 0. |
| Against a copy of the server with `novalidate` removed | One finding: "no novalidate". |
| Against a copy that sends the page back with the values dropped | One finding: "came back without 1 of 1 value(s)". |
| Against a copy that does not mark the invalid fields | One finding: "2 of 2 empty required field(s) not flagged invalid". |
| Against a copy that raises a second alert | One finding: "2 alerts for one failed submit". |
| Against a copy whose message reads "Project name can't be blank" (COPY-018) | One finding: "error message reads like a framework default or blames the person". |
| Against a copy with the radio group's fieldset removed (PAT-007) | One finding: "1 group(s) of radios or checkboxes with no fieldset and legend". |
| Against a copy with the submit control after the closing `</form>` (PAT-009) | One finding: "1 submit control(s) that belong to no form". |
| Against a copy with the actions row before the fields (PAT-008) | One finding: "the form's actions come before its last field". |
| Against a copy with the actions row right-aligned (PAT-008) | One finding: "do not line up with the left edge of the fields". |
| Against a copy with a form written inside another (PAT-010) | One finding: "a <form> is written inside another <form> in the page source". |

The ten breaks above are the check's negative controls on a real server, beside the fixture pages in `spec/fixtures/PAT-*`
(which test the same checks on static pages). The clean result is weak in the way every result here is weak: one
form of three text fields and a radio group, built by the person who wrote the audit. `known-outcomes.js` pins the clean exit.

## Added 2026-12-09: an address form, and address-audit.js made portable

`address-audit.js` was a vacuous pass here (no address fields on the app). It also carried three of Human
Essentials' own decisions as if they were rules: the words for each part of an address, a state chosen from a list,
and a single `address` box being a finding. Those are now optional adapter exports (`ADDRESS_LABELS`,
`ADDRESS_STATE_SELECT`, `ADDRESS_PARTS_ONLY`; the Rails adapter exports them with the same values, so its audit is
unchanged), and the audit's remaining checks are the portable ones (PAT-012, PAT-013). Two of its claims were also
corrected: it said a number input "loses a leading zero and refuses ZIP+4", which no source supports, and it now
gives GOV.UK's reasons. A first fixture run showed the street check demanding `street-address` of a one-line
street box that carried `address-line1`; both are now accepted there (a textarea still needs `street-address`).

The reference app gained `/addresses/new`: street, city, state and a ZIP, each with its token. Four broken copies:

| Break | Result |
| --- | --- |
| The city field's `autocomplete` removed | One finding: "city autocomplete=(none), wanted address-level2". |
| The ZIP changed to `type="number"` | One finding: "zip is type=number". |
| The ZIP's `inputmode` removed | One finding: "zip has no numeric inputmode". |
| The city field's label removed | One finding: "city has no accessible name". |

The clean result is weak in the same way as the form's: four text fields, built by the person who wrote the audit.
The state field is a text box here because `ADDRESS_STATE_SELECT` is not exported by this adapter.

## Added 2026-12-09: page header actions on the reference app (PAT-023 to PAT-028)

`button-audit.js` read one thing from the adapter, the Rails app's `data-page-header="actions"` and its Tailwind
variant classes; on the reference app it examined no header at all. It now takes `PAGE_ACTIONS` (the container's
selector; the default is the Rails one), `BUTTON_VARIANTS` and `PAGE_ACTIONS_ALIGN` ("right" by default) from the
adapter, and gained `actions-only-actions` (text in the container that is not inside a link, a button, a menu or a form
control). The reference app's dashboard header now holds `Add address` (secondary) and `New project` (primary), and the
audit reports "page headers checked: 1 across 2 roles", 0 findings. Five broken copies of the dashboard are each
reported once, and by the right check:

| Break | Finding |
| --- | --- |
| four actions | more than three actions: 4 |
| two primary buttons | more than one primary |
| the primary first | primary is not last |
| a danger button in the last slot, no primary | a destructive action in the last slot |
| a word (`Approved`) among the buttons | text among the actions that is not an action |

The audit still exits 0 whatever it finds; the printed report is what is read, as the fixtures do.

## Added 2026-12-09: row actions and confirmations (PAT-030 to PAT-034)

`row-actions-audit.js` was a vacuous pass here (it looked for `table.data-table`). It now reads the adapter's `TABLES`,
`ROW_ACTIONS_HEADER`, `TABLE_PAGES` and `BUTTON_VARIANTS`, with the Rails app's values as the defaults, and gained
`actions-visible-without-hover` (hidden at rest must mean shown on focus and drawn on touch), `actions-named-by-row` and
`actions-quiet`; its two older checks became `actions-menu-at-three` and `actions-stable`. The dashboard's table (three
rows, an Edit and a Delete each, named by row) is clean: "1 tables, 1 with row actions". Five broken copies were each
reported by the right check:

| Break | Finding |
| --- | --- |
| the buttons are `opacity: 0` until the row is hovered | hidden at rest, not on focus; hidden at rest, not on touch |
| every `aria-label` is just "Edit" or "Delete" | not named by row: edit, delete |
| the first row has no Delete | varies row to row [1,2] |
| a third action in every row, no menu | 3+ inline, no menu |
| a filled (`btn-primary`) Edit | a filled action in a row |

`native-dialog-audit.js` is new. The dashboard's three Delete buttons carry `data-confirm` and open a `<dialog>`; the audit
presses each, never accepts, and reports "3 confirmation(s) pressed on 1 page(s)", none a finding. Two broken copies: one
calls `confirm()` (three findings, "a native browser dialog opened") and one opens nothing (three findings, "no dialog
opened"). It is the portable successor to `confirm-audit.js`, which is Rails-coupled: now that the reference app has
confirmations, `confirm-audit.js` finds them and fails on the Rails dialog's markup, so its pinned outcome moved from 0 to 1
(coupling, not a defect).

## Added 2026-12-10: export and sorting on the reference app (PAT-037, 038, 040)

The dashboard now filters (`?status=`), sorts (`?sort=name`, `?sort=-name`, `status`), pages (`?per=`, `?page=`), states its
total ("Showing 1-3 of 3 items"), and links to `/dashboard.csv`, which holds the whole filtered and sorted list. Its Name and Status
headers are links that move `aria-sort` and reverse on a second press.

`export-scope-audit.js` compares four exports with their lists (everything, filtered, a later page, filtered and sorted) and finds
nothing. Two broken copies of the server:

| Break | The audit reports |
| --- | --- |
| the export honors `page` and `per`, so it holds only the page | 1 finding: the export holds 1 row, the 1 on this page, and the list says 3 |
| the export link drops the filters | 2 findings: the export holds 3 rows and the list says 2 |

`table-sort-audit.js` presses Name twice and finds nothing. Five broken copies, one finding each:

| Break | The audit reports |
| --- | --- |
| Status always claims `aria-sort` | 2 columns say they are the sort order |
| no `aria-sort` anywhere | pressing the control did not mark the column |
| a second press does not reverse | a second press should reverse it |
| `aria-sort` on the link instead of the header | pressing the control did not mark the column |
| the sort links hold an icon with no name | a sort control has no name |

## Added 2026-12-10: selection and pinned columns on the reference app (PAT-043, 044, 046, 048)

Two variants of the dashboard, chosen by query: `?select=1` adds a checkbox column (each box named "Select First item" and so on,
a header box, a `role="status"` count, a Shift range) and `?columns=many` adds eight columns and pins Name inside a named,
focusable scroll region with `scroll-padding-left` wider than the pinned column. The layout also collapses its sidebar below 600px,
which the pinned-column audit's 390px width needs to leave a table any room.

`selection-audit.js` finds nothing and ticks nine boxes. Four broken copies of the server:

| Break | The audit reports |
| --- | --- |
| every row box is "Select" | row boxes share a name |
| the header box is never indeterminate | 1 of 3 rows chosen and the header reads none, not partly chosen |
| the count is never written | 2 rows chosen and no live region says so |
| no range logic | Shift-click and Shift+Space did not choose the row between (two findings) |

`pinned-columns-audit.js` finds nothing and focuses 42 controls. Three broken copies:

| Break | The audit reports |
| --- | --- |
| no `scroll-padding` | focus on a control leaves it wholly under the pinned column |
| the table fits at every width | a column is pinned and the table fits at every width tried |
| the pinned column is 400px wide | the pinned column is more than half of the scrolling area |

The first run of the pinned-column audit on the page as first written reported a real fault: Name had stretched to about 450px, far
more than the 150px of `scroll-padding`, so focused links in the next columns sat wholly under it. The page was fixed (a narrower
column and a wider padding), not the audit.

## Added 2026-12-11: filtering in place on the reference app (PAT-049 to PAT-051, 053, 054)

One more variant of the dashboard, `?live=1`: a filter form (a Status select and a Search box), a status region outside the results
that says "N items", and a script that fetches the filtered page, replaces only the results, rewrites the status text, replaces the
address and updates the export link; the Search box waits 300 ms. The server also gained a `q` filter on the name.

`live-results-audit.js` finds nothing: one filter change read, one text burst typed. Seven broken copies of the server, each
reported once and for its own reason:

| Break | The audit reports |
| --- | --- |
| the status is never rewritten | the status said "3 items" (what it said before), not how many results there are now |
| the results are `aria-live="polite"` | the results are inside or are a live region |
| the Search box updates on every keystroke | five characters caused 5 requests and 5 changes to the status |
| the address is not written | the address did not take status=Active |
| the export link is not updated | the export link still points at /dashboard.csv?live=1 |
| focus is sent to the results | focus was no longer on the control that was changed |
| the status sits inside the replaced results | the status region that was on the page is gone or is inside the part that was replaced |

## Added 2026-12-11: the table audits read more (PAT-037, 040, 046)

Three of the limits the first versions recorded were closed:

- `table-sort-audit.js` presses every sortable column (the first twice) and reads that column's cells after each press, so a header
  that says "ascending" over rows that are not ascending is a finding. On the reference app it presses 3 times and reads 3 columns,
  and finds nothing. Against a copy whose server ignores the direction: "Name says descending after a second press but the rows are
  not in that order". Its first version compared an unparsable date as NaN and passed it; the mutant for the day-first branch found
  that, and an unparsable reading is now skipped and counted, not passed.
- `export-scope-audit.js` looks each shown row up in the export by its first cell. On the reference app it looks up 8 rows in 4
  exports and finds nothing. Against a copy whose export holds the same number of rows with the names reversed, all 4 exports are
  findings ("3 of the 3 row(s) shown are not in the export"), where the count alone passed them.
- `pinned-columns-audit.js` also reads a first-row cell that holds still when the container is scrolled to its far end, so a column
  held by script is seen. Against a copy of the page with the column held by a scroll handler, 300px wide and no `position: sticky`:
  "at 390px the pinned column is 316px of a 342px scrolling area, more than half" (the output also says "1 held by script").

Tried and not kept: a check for a control only partly under a pinned column (PAT-048 Evidence).

## Added 2026-12-09: repeated rows on the reference form (PAT-021)

`form-flow-audit.js` gained `row-controls-named-apart`: two controls in a form with the same accessible name that sit
in no named group (a fieldset with a legend, a named `role="group"`) or row (a row header) are a finding. The
reference project form gained two task rows, each a fieldset whose legend is "Task 1" and "Task 2", holding a
"Task name" field and a "Remove" button. As built it reports nothing. Against a copy whose rows are plain `div`s:
one finding, "2 name(s) shared by controls that sit in no named group or row: task name (x2), remove (x2)".
Fixtures cover a bare set of rows (fail) and the same rows with a legend, with a row number in each name, and in a
table with row headers (pass). The name the audit computes is an approximation of the browser's (labels,
`aria-label`, `aria-labelledby`, a button's text); it does not run the full accessible-name algorithm.

## Added 2026-12-11: navigation and app shell (PAT-056 to PAT-058)

Three audits were run against the reference app before it was changed. `nav-current-audit.js` reported that neither
`/dashboard` nor `/settings` marked anything as current; `tenant-shown-audit.js` (given `TENANT_NAME`) reported no banner on
either; `print-audit.js` reported the sidebar and a banner still printing. The page was fixed rather than the audits: the
navigation marks its current item with `aria-current`, a header names the tenant (`Example Org`), and print styles hide
the header, the sidebar and the skip link. As built all three report nothing. Against broken copies: nothing marked, and
everything marked, were each reported by the navigation audit, and a banner naming only the person by the tenant audit.
The print audit's chrome and width checks are covered by fixtures only. `known-outcomes.js` holds all three (32 entries).

## Added 2026-12-11: page composition (PAT-064, PAT-069)

Two routes were added so the audits have something to read: a retired address (`/reports/summary`, 301 to `/dashboard`) and a record
page (`/projects/1`, a description list with a dash and a link as its unfilled values). As built both audits report nothing. Against
broken copies: a 302 and a 404 were each reported by the retired-pages audit, and an empty value by the detail-list audit. The
audits were not run against the reference app before the routes existed, so there is no "found a real fault" row here, unlike the
navigation audits. `known-outcomes.js` holds both (34 entries).

## Added 2026-12-11: reflow and target size (RSP-002 to RSP-004)

`reflow-audit.js` reported nothing at 320 px on either page; a copy with a 700 px banner on the dashboard was reported by both of its
checks. `target-size-audit.js` reported two real findings on `/settings` the first time: the checkbox and its label as one 152x18 target, and
the email field as 279x21. The reference app was fixed (a 28 px minimum height on text fields and select, and padding on a checkbox's
label), after which it reports nothing, and a copy without the CSS is reported again. `known-outcomes.js` holds both (36 entries).

In the engines (2026-12-11, CI on Linux): `reflow-audit.js` reported the dashboard at 320 px in both Firefox and WebKit, though not in Chromium or in WebKit on macOS: the page scrolled sideways by 8 px,
because the heading and its two buttons (`.head`) did not fit on one line. I did not identify the font, and did not run Firefox on a machine of my own; the likely cause is the wider fallback for `sans-serif` there.
The reference app's `.head` now wraps. That is a real finding about the page, not about the audit.

## Added 2026-12-16: clipped text (RSP-011)
`clipped-text-audit.js`, written for this repository from the Rails-coupled check in `responsive-audit.js`, first read 0 clipping boxes on both pages and
reported nothing, which says nothing about the app: it had no box that clips text. The reference app's dashboard now cuts a name with an ellipsis at 14rem
(`.title`), so the audit reads 3 boxes at 320 px and reports none; a copy without the ellipsis and with a 5rem box was reported (`span.title cuts "Second item"`).
`known-outcomes.js` holds it (38 entries).

## Added 2026-12-16: chrome on a short viewport (RSP-010)
`short-viewport-audit.js`, written from the Rails-coupled `shortViewportChrome` in `responsive-audit.js` (the app-specific selectors removed, the threshold and viewport
made adapter exports), first counted 0 fixed or sticky elements on both pages: the reference app had no chrome, so its clean result said nothing. Its header is now
sticky (about 37px of 360, with `scroll-padding-top` so a focused control is not under it), and the audit counts one element on each page and reports nothing. A copy with
a header 160px taller was reported on both pages (187px of 360). `known-outcomes.js` holds it (39 entries).

## Added 2026-12-16: overlays at 320 by 640 (RSP-009)
`overlay-fit-audit.js` is new (the Rails `overlay-audit.js` finds its triggers by Stimulus attributes). On the reference app it first found no trigger, because the Delete buttons that open
the page's dialog carry `data-confirm` and no ARIA; they now carry `aria-haspopup="dialog"` and `aria-controls="confirm"`, and the audit opens 3 overlays, reads 6 controls and
reports nothing at 320 by 640. A copy with the dialog 26rem wide and no maximum was reported on all three. `known-outcomes.js` holds it (40 entries).

## Added 2026-12-11: the adapter check (ADP-006)
`adapter-check.js` reports on the reference adapter: 3 screens, `member@example.org` visits 2 and `admin@example.org` visits 1, and a sign-in that loads
`/dashboard`; no findings. Its 14 inline controls (a missing function, no screens, a repeated or relative path, a role that visits nothing, a screen no
role visits, and two benign look-alikes) all behave as intended. `known-outcomes.js` holds it (37 entries).
