# To do

> **Historical record, Human Essentials migration, 2026.** See
> [`docs/field-notes.md`](field-notes.md) for context. A generic adopter starts with their own
> empty version of this file, the same way `design.md`'s own [Backlog](../archive/human-essentials/design.md#backlog) is
> HE's, not a template.

Things found, verified, and deliberately not fixed at the time. Each one names what it is, why it
was left, and what fixing it involves — so picking one up does not start with re-deriving it.

This is not a wish list. Nothing goes here that has not been confirmed in the code, and anything
fixed comes out in the same commit as the fix, with a row in [changelog.md](changelog.md).



## Open as of 2026-12-11, in one place

Each is detailed in its own section below where it has one.

- **CI:** read the `checks` run of each push when it finishes (about 35 minutes) and relay any red job.
- **Engines:** sorted for the fixtures and the reference-app audits, both blocking; open for Safari and Firefox themselves and for comparing what a clean audit examined. See [Engines](#engines-sorted-for-the-fixtures-and-the-reference-app-audits).
- **Screen-reader sheet:** [T1 to T7](../spec/screen-reader-sheet.md) need a person with VoiceOver and with NVDA; until they are run,
  no rule says "heard". See [Screen-reader sheet](#screen-reader-sheet-written-not-run).
- **Release hold:** the 0.2.0 version bump and the adopter notice stay held until the chapters are done.
- **Owner decisions** in this file: CMP-086, 023, 082, 043, 075, 080, FND-017 and COPY-016.
- **Rules without a published source:** about 40 are Beta or Experimental with an Evidence line; the 42 still without a source are in the table below.
- **Selection across pages** needs a rule decision (see Selection and pinned columns).
- **A candidate Components rule:** a narrowing applied by clicking in the results is still a filter.
- **Not yet assigned in Patterns:** the rich text editor, and a "building a form page" skeleton.
- **Chapters are all written** (GOV-001 to GOV-015 last; GOV-015 added 2026-12-12 with the check that links into the spec resolve). ADR 18, the README, CONTRIBUTING and CLAUDE.md are brought in line, the plugin is 0.1.1, and `docs/unreleased.md` drafts the 0.2.0
  notes. Still to do (instructions for a reader: [cold-read.md](cold-read.md); for trying it in an app: [trial-in-an-app.md](trial-in-an-app.md)): a cold read by a person of every chapter (a subagent read Auditing, Adopting and Governance on 2026-12-11 and its 21 findings were addressed; Foundations,
  Components, Patterns, Copy, Responsive and Accessibility have not been read cold), and the 0.2.0 release and adopter notice, held.

## Weak rules: what is still open after the sweep of 2026-12-09

The rules that are weaker than the rest are the Beta and Experimental ones, each with an Evidence line
(86 as of 2026-12-09). On 2026-12-09 two groups of them were worked on: the ones a script could settle,
and the ones missing a published source. The groups below are what that sweep did not cover, so none of
them is forgotten.

- **Screen-reader tests.** Rules that depend on what VoiceOver, NVDA, JAWS or TalkBack say, which a browser
  run cannot show: CMP-008, 010, 016, 020, 026, 047, 063, 068, 078, 081, 084 and COPY-007, among others.
  Needs a test sheet (rule, story to open, phrase expected) and someone with the readers to run it once.
  Each rule then becomes confirmed or is rewritten to match. Claude cannot run a screen reader.
- **Decisions only the owner can make:** all eight were decided on 2026-12-14, taking every recommendation in [docs/owner-decisions.md](owner-decisions.md). Three changed code (CMP-086 swaps and says so; CMP-082 gains a `separator`; CMP-075 no longer opens on focus), five stay as written. Open in the sense of GOV-014: none. Left from them: a usability check of CMP-075 and CMP-080, and a source for CMP-082's default.
- **Still without a published source after the sweep.** Sources were fetched and read on 2026-12-09 for the
  rules that now cite them. These were looked at or not reached, and still rest on reasoning or practice. Status and
  title are from the spec as of 2026-12-12. Material's segmented button page returned no body text (CMP-026), and
  React Aria's TagGroup page names no keys (CMP-077, 080). For each, find a source, correct the rule, or drop it.
  Five of them were Stable (CMP-001, 014, 016, 024, 026), citing a source whose own Evidence line says it supports only part of the
  rule; GOV-002 makes such a rule Beta, and they were moved to Beta on 2026-12-14 (the table's status column shows it).

  | Rule | Status | Title |
  |---|---|---|
  | A11Y-007 | Beta | Native label association is not enough on custom controls |
  | A11Y-011 | Beta | Disable a control only when pressing it would cost something |
  | COPY-008 | Beta | A button label is the verb that will happen |
  | COPY-009 | Beta | A label does not repeat what is already on screen |
  | COPY-013 | Beta | Instructional copy describes the whole control under it |
  | COPY-014 | Beta | Supporting text says something the title does not |
  | COPY-015 | Experimental | Domain vocabulary is explained where it is used |
  | FND-002 | Beta | Each text role has one treatment, defined once |
  | FND-004 | Beta | One case convention, enforced on what the reader sees |
  | FND-010 | Beta | One spacing scale |
  | FND-019 | Beta | Directional glyphs share one frame of reference |
  | FND-020 | Experimental | A generic form verb carries no glyph |
  | CMP-001 | Beta | Variant is what the action means; size is where it sits |
  | CMP-012 | Beta | A message on a timer pauses while it is hovered or focused |
  | CMP-014 | Beta | An empty collection says why it is empty and what to do next |
  | CMP-015 | Beta | An empty state does not repeat an action that is already on screen |
  | CMP-016 | Beta | A figure and its label are a name–value group, label first |
  | CMP-018 | Beta | A group of figures is named, and says what it counts and over what |
  | CMP-020 | Beta | The number drawn beside a list item is hidden from assistive technology |
  | CMP-022 | Beta | Soft tiles mean a thing; circles mean a person |
  | CMP-024 | Beta | A back link is a real link to a stated destination |
  | CMP-026 | Beta | A control that chooses one of several options is a radio group |
  | CMP-027 | Beta | A view someone may want to link to has its own address |
  | CMP-032 | Beta | Pagination says what is shown and how much there is |
  | CMP-034 | Beta | Break a list into pages when showing it whole would hurt |
  | CMP-039 | Beta | Use a modal only when the interruption is worth it |
  | CMP-046 | Beta | A tooltip holds nothing you can interact with |
  | CMP-059 | Experimental | A disclosure's label does not change when it opens |
  | CMP-061 | Beta | The revealed field comes right after the control that reveals it |
  | CMP-062 | Beta | A revealed field is visibly tied to the answer that revealed it |
  | CMP-075 | Beta | The keyboard opens, moves, picks, closes and leaves |
  | CMP-076 | Beta | The wrapped select is still the value |
  | CMP-077 | Experimental | In a multi-select each choice is a chip you can remove |
  | CMP-078 | Beta | An empty result still leaves a valid list |
  | CMP-079 | Experimental | Enter, a comma or Tab adds a value; a duplicate is refused |
  | CMP-080 | Experimental | A chip can be removed with the keyboard |
  | CMP-081 | Beta | Each change is announced without moving focus |
  | CMP-082 | Beta | The values submit as one comma-separated field |
  | CMP-083 | Experimental | A preset is a complete answer |
  | CMP-084 | Experimental | The current preset is marked |
  | CMP-085 | Experimental | Custom dates commit once, after a pause |
  | CMP-086 | Experimental | An inverted range is swapped |
- **Rows that need nothing more.** Rows marked "Nothing more", "stays a slot" or "keep the manual procedure"
  (for example CMP-041, A popover's trigger says whether it is open and what it opens; CMP-051, A tooltip stays until it is dismissed or the hover or focus ends; CMP-054, Arrow keys move between a menu's items; CMP-057, A disabled menu item stays focusable and cannot be activated; CMP-058, A disclosure is a real button that Enter and Space toggle; COPY-006, A house style on "please" is chosen and enforced; COPY-010, One voice, chosen on purpose; COPY-011, "We" needs a real sender) only lengthen the list. Remove them, or mark
  them "accepted", so the list shows open work only.

## Patterns chapter: what is written and what is next

Started 2026-12-09 in increments, like Components. **Written:** Forms and validation (PAT-001 to PAT-006) and Form
structure (PAT-007 to PAT-011), address fields (PAT-012, PAT-013), Saving (PAT-014 to PAT-021: autosave, repeated rows), Page actions (PAT-022 to PAT-029) and Row actions (PAT-030 to PAT-035) and Tables: paging, export and sorting (PAT-036 to PAT-041) and Tables: selection and pinned columns (PAT-042 to PAT-048) and Filtering in place (PAT-049 to PAT-055) and Navigation and app shell (PAT-056 to PAT-063) and Page composition (PAT-064 to PAT-070). **To come:** nothing assigned in this chapter except the rich text editor and a "building a form page" skeleton, neither written. The two sweeps became Components rules (CMP-098 and CMP-099, 2026-12-11).

**Verification, forms: done 2026-12-09 except one thing.** `form-flow-audit.js` checks PAT-001, 002, 003, 004
and 006, and COPY-018 (error wording), on a real page, with fixture pages and a mutant for each, and a form on
the reference app that it passes and broken copies of it that it reports. Form structure (PAT-007 to 010, nested
forms included) is checked the same way. What is still open: screen readers: PAT-004's "not read twice" half and the other screen-reader rules need a person
with VoiceOver or NVDA and a test sheet, which is the first item in the entry above on the rules that are weaker than the rest.

## Page actions: what was not ported, and what is open

Written 2026-12-09 (PAT-022 to PAT-029). Not ported from the archive: the form wraps the card and not the reverse
(an implementation of PAT-008, specific to that app's templates); that a label such as "Make a correction" implies the
record is wrong (a Copy matter, and the instance is that app's); the app's helper names and the 38px control height
(`button-audit.js` still checks the height only where an app's markup has the origin app's classes). Open: a
source for the card half of PAT-022; whether Carbon and Primer align their button rows the way PAT-025 reads them;
a source on destructive buttons (Primer's page was truncated when read); a conditional export (PAT-029). No reference
story was written: the rules are about what a page puts in the header's slot, which the component cannot enforce, and
the audit reads real pages instead. The page-level count of primaries is checked in the header only; a second
primary in a card is not found.

## Row actions: what was not ported, and what is open

Written 2026-12-09 (PAT-030 to PAT-035). Not ported from the archive, with the reason: a row's actions are one unit and do not
wrap (measured on one app, no source, and its fix is the table's own scroll); the portalled fixed panel that escapes a sticky
column's stacking context (an implementation of a popover, CMP-044 holds the portable half); the app's confirm dialog being wired
by intercepting the click in the capture phase (a Rails/UJS detail); the legacy helper shims; and a chart's series count and
table-per-chart (they belong in a chart section, not here, and Charts are not ported). Open: sources for PAT-030's second design
system, PAT-032's threshold at the source of PatternFly and Ant Design, PAT-033 and PAT-035. `confirm-audit.js` stays Rails-coupled and
exits 1 on the reference app for that reason (see `docs/portability/adapter-reference-app.md`); `native-dialog-audit.js` replaces
it for adopters. `native-dialog-audit.js` does not press a control inside a closed menu: a menu-aware version would need the
adapter to say how to open one.

## Paging, export and sorting: what was not ported, and what is open

Written 2026-12-10 (PAT-036 to PAT-041). Not ported from the archive, with the reason: the three named bands and the helper that
carries them (an app's own constant); the pager's per-page markup, `Kaminari` partials and the footer helper (a stack's
implementation; the portable half is CMP-031 to CMP-034); the disabled-link contrast figures (Local measurements); the flash
allow-list and the URL-rebuild lesson as rules of their own (the second is folded into PAT-038's Why, the first belongs with
"a message raised after the page loaded" in page composition). Open: a published source for PAT-036's row-height bands, PAT-038's
scope wording, PAT-039's long downloads, PAT-040's second-press reversal, and PAT-041. `export-scope-audit.js` does not click, so
it does not find an export that is a form post or a script; it looks each shown row up by its first cell only (2026-12-11).
`table-sort-audit.js` reads the rows of the page only, so a sort that is right on page 1 and wrong across pages is not seen, and
a sort reachable only by a gesture other than a click is not pressed.

## Navigation and app shell: what was not ported, and what is open

Written 2026-12-11 (PAT-056 to PAT-063). Not ported from the archive, with the reason: the sidebar's route-prefix matching and
the controllers that mark an item (a Rails shape; PAT-056 checks the result by behavior); the auth shell's layout (a page
with no navigation is a different page, and the skip link is A11Y-002); the Devise sign-in copy (Rails). Open:

- Sidebar rules PAT-059 to PAT-063 are manual and Experimental: no published source was read for any of them.
- PAT-057's audit needs the adapter to name the tenant, and cannot tell that a person can switch or that confirmations
  repeat the name.
- PAT-058 reads at 816 px without paper margins and does not make a PDF.
- `nav-current-audit.js` finds a tab strip only as a `nav` inside `main` that holds a marked link; a strip built from
  `role="tablist"` is not followed (CMP-028 says a link-based strip is not a tablist, so that is the intended case).
- The reference app is changed: its navigation marks the current page, its header names the tenant, and it hides both in print.

## Responsive: what was not ported, and what is open

Written 2026-12-11 (RSP-001 to RSP-012), with three audits: `reflow-audit.js` (RSP-002, RSP-003), `target-size-audit.js` (RSP-004), and a `WIDTH`
option on `wcag-audit.js` (RSP-008). Not ported from the archive, with the reason: the Turbo opt-out for row actions (a stack's
framework); the Keyboard part (already A11Y-020 to A11Y-022, plus the scrim not being a tab stop, which is in the modal rules); the
tab-set and drawer implementation details (Rails classes). Open:

- Three ideas are written as manual rules because their audits are coupled to one app and not ported: overlays at 320 by 640
  (`overlay-audit.js`, RSP-009), the short-viewport chrome measure (`responsive-audit.js`, RSP-010) and clipped text (RSP-011). Each could be
  a portable audit with fixtures, as `reflow-audit.js` and `target-size-audit.js` were extracted from the same script.
- `reflow-audit.js` does not find content clipped by an `overflow: hidden` ancestor (RSP-003), checks neither 400% zoom nor the 256 pixel height.
- `target-size-audit.js` does not apply the equivalent-control, user-agent or essential exceptions, so a finding may be a control that qualifies.
- RSP-006 has not been audited against this system's own components, some of which size to the viewport.
- `responsive-audit.js` is still the Rails-era combined audit and has no `// CHECK` markers; it is not named by a rule.
- The reference app was changed: its text fields have a 28px minimum height and its checkbox label has padding (RSP-004 found 152x18 and 279x21 targets).

## Audits ran at Playwright's default size: found and fixed

Found 2026-12-11 while writing the RSP-008 fixture. `wcag-audit.js`, `wcag-manual.js`, `table-audit.js`, `wayfinding-audit.js` and
`flash-of-hidden-audit.js` (and their reference-app and Storybook copies) passed `viewportSize: { width, height }` to `newPage` or
`newContext`. The option is `viewport`; `viewportSize` is ignored, so each ran at Playwright's default 1280 by 720, and the 1600, 1400 and
900-tall values written in them were never used. The change was measured: the fixture suite and `known-outcomes.js` behaved the same
after it, so no recorded outcome depended on the old size. Open: whether `table-audit.js` at its intended 1600 wide finds anything new on a real app.

## Components in a page: the two sweeps

Written 2026-12-11 (CMP-098, CMP-099), as `behavior-checks/margin-sweep.js` and `reset-sweep.js`: one entry per story, made from the built
Storybook's index, run by `component-behavior-audit.js` (which now accepts `tag: null` for an entry with no single element to wait
for) and with mutants in `component-mutants.js`. They found two real defects: `<rfg-conditional-reveal>` put a 0.75rem margin on
its own element, and `<rfg-error-summary>`'s list lost its indent and bullets under a reset. Both fixed. Open:

- The reset sweep reads only what a `::slotted` rule or a page-level rule naming an `rfg-` element declares: 47 of 121 stories read
  nothing, because their component styles only inside its shadow root. Whether a component that styles nothing a reset can reach
  needs a reset story at all is not decided.
- It reads Tailwind's preflight shape in `@layer base` and no other reset (a `normalize.css`, an unlayered reset).
- The margin sweep reads margin, not padding on a borderless host (Shevlin's point), and the states the stories render.
- "A repeated element does not special-case its last instance" (archive, Page composition) is still unwritten.

## Page composition: what was not ported, and what is open

Written 2026-12-11 (PAT-064 to PAT-070). Not ported from the archive, with the reason: "one icon per card, not one per row" (written
under the origin app's icon tiles; a neighbor of PAT-059 and CMP-022 and not yet its own rule); the unequal-grid measurements (kept
as PAT-066's evidence); the stat band's separators and column map (the Stats component, CMP-018 and CMP-019); the "building or
changing a page" checklist (Adopting chapter), "when the system does not cover it" (Governance chapter), the template compile
audit and page audit (Ruby and Rails); the tag input (a component not yet ported); "a repeated element does not special-case its
last instance" (a CSS lesson, a candidate for the two sweeps). Open:

- PAT-065 to PAT-068 and PAT-070 are manual; PAT-064's audit knows only the pages the adapter lists as retired.
- `fixture-tests.js` gained a `.redirect` convention so a fixture can stand in for a retired page.
- The reference app gained a retired address (`/reports/summary`, 301 to `/dashboard`) and a record page (`/projects/1`).

## Filtering in place: what was not ported, and what is open

Written 2026-12-11 (PAT-049 to PAT-055). Not ported from the archive, with the reason: the Turbo Frame markup, `target: "_top"`,
`data-turbo` and `turbo_action: "advance"` (a stack's implementation; the portable halves are PAT-050, PAT-053 and the
form-outside-the-region lesson, which `live-focus-stays` checks by behavior); the auto-submit controller resolving its frame late
(an implementation detail); `FilterHelper`, the UUID-suffixed ids and the `filters[...]` scope split (a Rails shape); the empty
string versus nil lesson (a language detail, not a UI rule); the flash not clearing when a filter applies (belongs with "a message
raised after the page loaded" in page composition); the date range picker's commit rules (already CMP-085 and 086); the filter bar
collapsing behind a Filters button and its chips (Components chapter, CMP-095 and 096); a narrowing applied by clicking in the results
is still a filter and must be visible and reversible (not yet a rule; a candidate for the Components filter-bar group); the
measurements on the filter-row control (63px and 1,011px, that app's own). Open: a published source for PAT-051's delay, 052, 053,
054 and 055; the count being heard once (screen-reader sheet, T7); whether a status that rewrites identical text is announced
(T3 tests it). `live-results-audit.js` tries a select and a text filter, not a checkbox, a date or a chip; it reads text and cannot
hear it; two filters that leave the same count read as a silent update; and the reference story for this section (a filter bar over
a table with a status region) is not built, because a story would need its own behavior checks and mutants and the reference app
variant (`/dashboard?live=1`) already shows the pattern.

## Screen-reader sheet: written, not run

Written 2026-12-11: [`spec/screen-reader-sheet.md`](../spec/screen-reader-sheet.md) holds seven tests (PAT-004, 016, 017, 018, 031, 043, 049),
each with a question, the page, the steps, what to write down, and what the answer changes; its results tables are empty, because
no screen reader has been run. [`spec/screen-reader/harness.html`](../spec/screen-reader/harness.html) isolates what the product
pages cannot show: a status region inserted with its text, a repainting status, row headers over same-named controls, and a native
header checkbox set to indeterminate beside one with `aria-checked="mixed"`. Needs a person with VoiceOver and with NVDA; until
rows are recorded, no rule may say "heard". The sheet also states that the Autosave story's server is simulated (latency by
`data-latency`, failure by the name `Broken`), which the older manual procedures for PAT-017 and PAT-018 do not.

## Adopting: what was not ported, and what is open

Written 2026-12-11 (ADP-001 to ADP-014), with one new tool, `adapter-check.js` (ADP-006). Not ported from the archive, with the reason: the
page-building checklist's items that are already rules (heading structure, case, table captions, empty states, names, color not alone, buttons
not links: FND, CMP and A11Y rules); the summary-on-the-data's-page rule, retired-page redirect and cards-in-a-grid, which are Patterns (PAT-064
and others); the Rails adapter template, which stays in the plugin. Open:

- Nothing outside the skill's text records the way-of-working rules (ADP-008 to ADP-011); they have not been tried by a second adopter.
- `adapter-check.js` does not check the optional exports an audit reads, so an adapter can pass it and still crash an audit; the reference-app harness is what finds that.
- ADP-012's script reads Rails paths and has no fixtures. A portable version would take the stylesheet and template paths from the adapter.
- The chapter does not say how to assess whether to adopt, or how to install the tokens and components; the README does, and the plugin's skill. The chapter's Verify entries
  are manual for all but ADP-005, ADP-006 and ADP-012.
- The migration skill's merge-from-upstream, error-state and copy references are not rules here.

## Governance: what was not ported, and what is open

Written 2026-12-11 (GOV-001 to GOV-014), with one new lint check (GOV-002, `weak-evidence` in `spec-lint.py`): every Beta or Experimental rule needs an Evidence line. (It began on 2026-12-11 as `E-WEAK`, a row in a hand-kept `weak-rules.md`; that list was removed on 2026-12-14, see GOV-002.) Not ported from the archive: the Backlog (a historical list of one app's
open items), the changelog's per-commit table (one app's history), and the "Citing another system" section's measurement examples (kept as Evidence). Open:

- GOV-011 (plugin version) and GOV-013 (the cold read) have no check and no history; GOV-012's version guard has not been run against a mismatched tag.
- `citation-audit.py` read only `design.md` (now an index) and the decision log until 2026-12-11, so its clean count examined almost nothing; it now reads the chapters too (98 claims) and fails if it finds none.
- Nothing finds a number in a Rule line (GOV-005), or a quotation that is not the source's words (GOV-008).
- Stories and the components' README and comments cited `design.md` sections that no longer exist; 29 story links, about 90 code comments, `components/README.md`, `tokens/README.md`, `bin/design/README.md`, the root README and CONTRIBUTING now point at the spec's chapters. Nothing checks links to `spec/` in `.js` files (the doc-link audit reads Markdown).
- `docs/changelog.md` is the origin app's own history; this package's record is GitHub releases and, until 0.2.0, `docs/unreleased.md`.

## Auditing: what was not ported, and what is open

Written 2026-12-11 (AUD-001 to AUD-013). It adds `// CHECK` markers (and `# CHECK` for Python, which `spec-lint.py` now accepts) to the
checks that check the checks: `fixture-tests.js`, `component-mutants.js`, `known-outcomes.js`, `which-audits.rb`, `citation-audit.py` and `spec-lint.py`.
`which-audits.rb` gained `--check-declarations` (CI runs it: a file in `bin/design` that neither declares what it reads nor is excused
fails), and its first run found two audits with no declaration (`spelling-audit.rb`, `theme-tokens-audit.js`), now declared. Open:

- AUD-008, AUD-009 and AUD-013 are manual. A lint that reads each audit for an inventory call is not obvious; a "not examined" line could be required of every audit.
- AUD-001 to AUD-006 have markers but no fixtures: the lint's own selftest is their control, the fixture runner's `--selftest` is AUD-006's.
- AUD-011's tool is Ruby and its bundles (`RENDER`, `VIEWS`) name a Rails layout; an adopter must change them.
- `audit-selftest.js` (plant a defect in a live page) cannot run here and is not a rule; the `audit-suite` skill's rules on the reporting arm
  of a check (break the output as well as the detection) and on caches no older than their inputs are not yet rules.
- The `audit-suite` skill's "six ways a check lies" and "measure before optimizing" are in the skill, not the spec.

## Engines: sorted for the fixtures and the reference-app audits

Started and sorted 2026-12-11. The audits take `BROWSER=firefox` or `BROWSER=webkit` (one line at the top of each), and `.github/workflows/checks.yml`'s `engines` job runs the whole
fixture suite in each engine. Its first run gave 7 failures in Firefox and 5 in WebKit of 340 runs, none in Chromium. Three were real engine differences, now in the rules' Evidence: Firefox's
click from Space carries `shiftKey` false while Shift is held (PAT-044, whose Default and fixtures now track Shift from the keys); Playwright's WebKit reports no box-shadow on a native-appearance
button (A11Y-012, whose pass fixture now sets `appearance: none`); and WebKit scrolls a focused control into view on the next rendering update, so `pinned-columns-audit.js` waits two frames after
`focus()` (PAT-046, PAT-048; the earlier note that `scroll-padding` did not clear a focused control in WebKit was this timing, and `scroll-padding` works there). Two were the harness: Firefox
refuses a navigation now and then in CI, on different pages each time (the fixtures adapter tries a navigation up to three times and prints the error if all fail), and the focus-visible check's timing. All 340 runs behaved as in Chromium in both engines in CI on `ab6004d`; on `86de12b` two Firefox runs failed on a refused navigation, which the three tries are for. The job blocks.

Then the reference-app harness (`known-outcomes.js`) ran in both engines in CI. Chromium matched all 37 pinned exit codes, and Firefox and WebKit all but one: `reflow-audit.js` found the dashboard
scrolling sideways by 8px at 320px in Firefox and WebKit on Linux, which is a real defect in the page (the heading and buttons did not fit on a line), now fixed with `flex-wrap`. Firefox also refused a navigation
now and then, which `wcag-manual.js` (it has its own `goto`) and the fixtures adapter now try up to three times. That step blocks too.

Open:

- The harness compares exit codes, and, for the eight audits expected to exit 1, a phrase each prints (added 2026-12-12). An audit expected to exit 0 is compared by exit code only, so a clean pass is not compared with what it examined.
- Only Playwright's builds were run, on Linux in CI and WebKit on macOS locally. Safari and Firefox themselves were not. On macOS, Playwright's WebKit also fails the skip-link fixtures (confirmed 2026-12-12 with a probe: Tab there skips links and buttons and stops only on a text field, as Safari does by default, where Chromium stops on all of them; this also made `audit-selftest.js` report two controls wrong in WebKit on macOS, where Linux reports the documented one), which CI's Linux build does not; Firefox could not start in the sandbox this was written in.
- Tab-driven audits run in WebKit on macOS cannot be trusted for that reason; use CI's Linux WebKit for them.
- The component behavior checks (`component-behavior-audit.js`, `BROWSER=webkit`) were run against Storybook in Playwright's WebKit on macOS on 2026-12-15: 4 failures of 1230. One was a real
  defect, now fixed: a native `<select>` is drawn at 22px and ignores the field's padding and minimum height (`appearance: none` is what makes WebKit take them), so a select beside a text input
  was 12px shorter and a filter bar's row did not line up (CMP-100's Evidence; the check is `field-select-height`). Two are not defects in the component and are unresolved: the modal's
  focus return after a click (Safari does not focus a button on click, so the dialog has nothing to give focus back to and it lands on the body; it holds when the opener is reached by
  keyboard; the component cannot know the opener unless the host says so), and the table's keyboard scroll (a plain scrolling div with `tabindex="0"` does not move on ArrowRight in
  this build either, so it is not the table). The wcag audit found 0 violations and the keyboard audit no findings in that build, subject to the Tab limit above. Firefox could not start in
  the sandbox (a missing profile folder). `component-behavior-engines` in CI runs the same checks in both engines on Linux and blocks (from 2026-12-15, after one run with 0 failed in each). Its first run (`32bd872`): WebKit on Linux passed 1231 of 1231, so the modal and table failures above belong to the macOS build, not to WebKit. Firefox on Linux failed 8:
  three were the secondary, ghost and ghost_danger button fills reading their hover color (Firefox applies `:hover` under the pointer a previous story left behind; the runner now moves the
  pointer away before each story), and five were Tab: the autosave pattern's two "fast save" checks, the combobox after Tab out of a half-typed box and when reopened, and the popover's Tab leaving its panel. Firefox hands Tab to its own toolbar when it runs off the last control on a page, so the control never blurred, where Chromium and WebKit wrap to the first; the runner now gives Firefox a one-pixel control at the end of the page (kept last, after a panel a popover moves to the body), and all five passed. That makes five Firefox checks run with a page that has one more control than the story has, which a story whose last control is a Tab stop under test would not see; the runs in the other two engines have no such control.

## Selection and pinned columns: what was not ported, and what is open

Written 2026-12-10 (PAT-042 to PAT-048). Not ported from the archive, with the reason: the selection bar's markup, the Stimulus
controller and the `.pin-col`, `--select-width` and `--pin-width` CSS (an app's implementation); a batch action being an ordinary
link with ids on its query string and scoped on the server (a Rails shape; the portable half is that the server scopes what it
is given, which is general security practice and not a table rule); freezing the selection column with the identifier (folded
into PAT-046's Default only by implication; no check reads it); the actions column frozen to the right (the mechanism is PAT-046
and PAT-048, the case for it is one app's report); the rail (a fixed scroll control that appears at the fold: an implementation
of PAT-047's signal, with no source); the finding that `box-shadow` on a `td` is not painted under `border-collapse` (a Chrome
detail the archive measured, worth a fixture if the signal is ever checked by pixels). Open: sources for PAT-042, 044, 045, 046
and 047; whether a native `indeterminate` is announced as partly checked (screen-reader sheet); Firefox and Safari for PAT-044;
`pin-does-not-hide-focus` passes a control that is half under the column because 2.4.11 says "entirely", and a check for the
half-hidden case was tried on 2026-12-11 and not kept (on a column frozen to the right, Chromium left a control 14% covered
whatever `scroll-padding` or `scroll-margin` was set; a remedy is needed before a rule can ask for it); a column held by script
on a table that never scrolls is not seen; `selection-audit.js` does not test a range across pages, and no rule yet says what a
selection should do when the person changes page (keep it, clear it, or say so), which is a decision before it is a check.

## No surface-only card primitive

*About this repo, not Human Essentials.* Found 2026-12-08 while writing CMP-023.

The Components chapter says a team should be able to use a card's surface without the full card (CMP-023).
`components/card.js` does not ship that: the nearest thing is a `<rfg-card>` with no heading, subtitle or
actions (the `SurfaceOnly` story), which is a workaround, not a primitive. Left unfixed because the name and
shape of a new public primitive (a CSS class, a token set, a second element) is a design decision.

## `<rfg-callout>` gives alert and status roles to notices that are present at load: fixed

*About this repo, not Human Essentials.* Found 2026-12-08 while writing CMP-010. **Closed the same day:** a callout now has no live-region role unless the caller sets `role="status"` or `role="alert"`; a behavior check and a mutant pin it. This is a breaking change for any callout that is inserted by script and relied on being announced, so it needs the 0.2.0 minor bump and a notice to adopting apps *before* release (see CONTRIBUTING.md); the version and the notice are not done. The record below is as found.

`components/callout.js` sets `role="alert"` for warning and danger and `role="status"` otherwise, on every
callout, including one that is already on the page when it loads. MDN says the alert role "is for content
that is dynamically displayed, not for content that appears on page load" and that a page with several
visible alerts should not use it. The component's behavior check (`callout.js` in the Storybook adapter)
asserts the current roles, so it would need to change too. Left unfixed because it changes a shipped default:
the options are no live-region role by default (with an opt-in for a callout inserted after load), or keep
the default and document `role="none"`. CMP-010 says what is right and names this as the divergence.
Fixing it means a minor version bump per CONTRIBUTING.md's 0.x policy and a note to adopting apps.

## Warning-tone icons fall below 3:1 on their tinted surfaces: fixed

*About this repo, not Human Essentials.* Found 2026-12-08 while checking spec claims against the tokens. **Closed the same day:** added `--color-*-text` tokens (the 700 step) and moved the icon color in `icon-tile.js`, `callout.js` and `flash-message.js` onto them, with a measured behavior check per component and a mutant for each. The record below is as found.

Measured in Chromium against `tokens/tokens.css`: the warning tone (`--color-warning`) is 2.76:1 against a 15%
tint of itself, which is what `components/icon-tile.js` paints behind a warning icon, and 2.95:1 against an 8%
tint (`components/flash-message.js`). WCAG 1.4.11 asks 3:1 of an icon that carries meaning. `components/callout.js`
passes at 3.01:1 on a 6% tint, barely. The other tones measure 3.09:1 or higher on the same tints. axe does not
evaluate icon fills, so no check here reported it. Left unfixed because the fix changes shipped visuals: either a
darker warning icon (the 700 step measures 5.06:1 on white) or a lighter tint. Fixing it means adding text-tone
tokens (see FND-006) and a story that measures the icon.

## README intro: rewritten

*About this repo, not Human Essentials.* Added and closed 2026-11-23.

The intro led with the Storybook link and with how the system was built before saying what it is
or what an adopter gets. It now opens with what the system is and who it's for, lists what an app
gets, gives the first step, and links Storybook in context. The evidence-first story follows as
"How it was built."

## 0.x versioning policy: agreed

*About this repo, not Human Essentials.* Added and closed 2026-11-23.

[CONTRIBUTING.md](../CONTRIBUTING.md)'s versioning policy for 0.x is agreed and no longer marked
as a draft. A minor release may break things, a patch release never does, the release notes are
the changelog, old names are deprecated for one minor release before removal where that's cheap,
and adopting apps hear about a breaking release before it ships.

## Two component bugs found while rewriting the Storybook docs: fixed in v0.1.1

**Fixed 2026-11-23** (see `components/README.md`'s `<rfg-table>` and `<rfg-filter-bar>`
sections for the fix and how it was checked). The story-level check proposed in the last paragraph
below now exists too: `bin/design/adapters/storybook/component-behavior-audit.js`, run in CI. It
fails all 20 of its checks against the v0.1.0 code (see
[`adapter-storybook.md`](portability/adapter-storybook.md)). The original entry follows.


*About this repo, not Human Essentials.* Added 2026-11-23. Both ship in v0.1.0, and both are
flagged as known issues on their Storybook pages until fixed.

- **`<rfg-table>` column classes don't apply.** The styles target cells with selectors like
  `::slotted(table) .numeric`. `::slotted()` can't reach a descendant of the slotted element, so
  the rule matches nothing. Measured in the built Storybook: a `td.numeric` computes to
  `text-align: center` and `font-variant-numeric: normal`, not right-aligned tabular digits. The
  fix is probably styling those cells from light DOM, e.g. a stylesheet the component adopts into
  its root document.
- **`<rfg-filter-bar>` doesn't submit its controls.** It renders `<form method="get">` inside its
  shadow root and slots the controls from light DOM. Light-DOM controls aren't part of a form in a
  shadow root: in the built Storybook, the slotted control's `.form` is `null`, and the form's
  `elements` doesn't include it. A slotted submit button wouldn't submit the shadow form either.
  Fix options: render into light DOM (as `<rfg-button>` does, for the same reason), or drop the
  internal form and document that the host wraps the bar in its own `<form>`.

Neither was caught before because axe and the keyboard audit don't check either behavior. A
story-level check (computed `text-align` on a `numeric` cell; `control.form` non-null) would catch
both again.

## Behavior checks for every component: done, and they found five more bugs

*About this repo, not Human Essentials.* Added and closed 2026-11-23.

`bin/design/adapters/storybook/behavior-checks/` now has a file for each of the 29 components (436
checks, in CI). Writing them found bugs in the tooltip, date range picker, card, page header and
the menu story, all fixed in v0.1.3. See
[`adapter-storybook.md`](portability/adapter-storybook.md). Not covered yet: a flash message
pausing its timer on focus (only hover is checked), and tab panels' own `tabindex`.

## Test suite

**Three flakes fixed on 2026-09-04, and eight consecutive clean runs since.** Before them, 15
full-suite runs produced 5 failures across 4 distinct examples, never the same one twice — about
one run in three. Afterwards: **3,298 examples, 0 failures, 1 pending, on eight fresh seeds.**

| Example | Cause |
| --- | --- |
| `request_system_spec:119` | no `wait_for_filters` after `click_on "Clear all"` — the only clear-all in the suite without one |
| `donation_site_spec:198` | the spec queried `DonationSite.active`, unscoped and unordered, where the app queries `current_organization.donation_sites.alphabetized.active` |
| `audit_system_spec:74` | `await_select2` took the starting `data-select2-id` from a non-retrying `Nokogiri` snapshot; before select2 initialized that read nil, so it waited for id `1` |
| *(one more)* | `PG::TRDeadlockDetected` — self-inflicted, a second `rspec` against the same test database |

**What eight clean runs does and does not support.** At the previous rate it would happen about
**4%** of the time, so that rate almost certainly no longer holds. It does *not* establish zero: a
5% residual rate would still give eight clean runs two times in three. If a failure appears, treat
it as new, keep the output, and diagnose by reading — all three above were solved that way, none by
bisecting.

**The `--seed 43125` entry is closed as unreproducible.** It recorded 7 failures in
`adult_incontinence_report_service_spec` from `create(:kit)` raising `Name has already been taken`.
It has not reproduced in **23 full-suite runs** across 2026-09-03 and 04, and no run has contained
that string at all. A seed is only a reproduction against an identical set of loaded files, and 31
spec files were added within a day of it being written, so it stopped selecting that ordering almost
immediately. `Seeds.seed_base_items` was found non-idempotent in the same area and fixed, which may
or may not be related — it is guarded in the factory, so it should not have been reachable. Kept as
a record rather than a task: if those seven ever return, this paragraph is the context.

## Design system

**`UiHelper` is a retained shim, not outstanding work — the entry that said otherwise was wrong.**
It read "one legacy button helper survives", which implies a straggler in an otherwise finished
migration. Measured 2026-09-04 and re-measured 2026-09-08, unchanged: **11 of its 27 methods are
live**, `submit_button` alone in 18 files, and `migration-map.md:180` records the decision to keep
them — "unchanged API, design system output; `type:`/`size:` map onto variants". It emits design
system classes, not Bootstrap. The nine that genuinely mattered were *table cells*, where `type:
"primary"` produced a filled button in a row, and that grep returns zero. `edit_button_to` in a
page header renders `:primary`, which is what design.md asks a page's main action to be. **There
is nothing here to complete.**

**The avatar disc is `essentials_avatar_disc`, and the deferral that kept it duplicated was
wrong.** The entry said merging it with `essentials_step_number` needed a size and a semantics
argument — true, and beside the point. The two copies were *identical to each other*, so extracting
them needed no argument at all; the question about `step_number` was a different question, and
deferring the first because of the second is how a two-line job survives a migration.

Worse, both copies were **buggy**: they passed `display_name`, which returns the literal
`"Name Not Provided"`, so a nameless user's avatar read **"NN"** — 9 such users in the development
database. The partner bar looked like it guarded against that with
`display_name.presence || email`, but `display_name` is never blank, so the fallback was dead code
and it showed "NN" too. The trigger's `aria-label` had the same fault, so two different users
announced as *"Account menu for Name Not Provided"* — the fault this project already found and
fixed once in `users/_organization_user`.

`essentials_step_number` stays separate, and that half of the reasoning holds: one is a person, the
other a position in a list.

## Skills: available outside this repo, as a Claude Code plugin

**Closed 2026-11-23, by a plugin, not the symlink proposed below.** The five skills now live in
`plugin/skills/`, packaged as the `design-system` plugin and listed by this repo's own marketplace
(`.claude-plugin/marketplace.json`). Anyone can install them with
`/plugin marketplace add https://raw.githubusercontent.com/rubyforgood/designsystem/main/.claude-plugin/marketplace.json` and then
`/plugin install design-system@rubyforgood`. `.claude/skills` is now a symlink to
`../plugin/skills`, so they still load when working in this repo. This removes the tradeoff below:
an installed plugin is a versioned copy managed by Claude Code, so it doesn't break if a checkout
moves, and it updates when `plugin.json`'s version changes.

Checked 2026-11-23: `claude plugin validate` passes for both the marketplace and the plugin. A
local install into an empty, separate config directory came to 144 KB and contained all five
skills. An earlier layout, with the whole repo as the plugin, came to 2.4 GB because it copied
`node_modules`. `claude --plugin-dir plugin -p` listed all five as `design-system:*`. Installs from
GitHub, each into a fresh, separate config, also checked 2026-11-23. With the marketplace added by
the raw URL of `marketplace.json` and the plugin's `git-subdir` source, all five skills install and
the whole `plugins/` directory is about 150 KB. Added as `rubyforgood/designsystem` instead, it
works too, but the marketplace clone alone is 58 MB, mostly `videos/`. That's why the README gives
the URL form.

The original entry follows, unedited, as history.

**Standing item, asked for three times.** The five skills in `.claude/skills/` — **18 files, 1,599
lines**, re-measured 2026-09-08 — are only active when working *in this repository*. Claude reads
skills from the current repo and from `~/.claude/skills/`, and **nothing has ever been written to
the second**: that directory still does not exist on this machine (re-checked 2026-09-08). The
earlier figures here said 17 files and 1,383 lines, which was true on 2026-09-04 and drifted as the
audit and evidence skills were extended.

Most of what is in them is not specific to this app, this stack, or even to design —
`audit-suite`, `evidence-discipline` and `wcag-conformance` are about method — so the whole of it
is currently unavailable to every other project.

**The proposal is a symlink, not a copy**: one set of files, versioned in this repo, visible from
everywhere.

```bash
mkdir -p ~/.claude/skills
cd /Users/gia/essentials/worker-toolkit-human-essentials/repo
for s in audit-suite design-system-migration evidence-discipline wcag-conformance session-durability; do
  ln -s "$PWD/.claude/skills/$s" ~/.claude/skills/$s
done
```

It writes five pointer entries into `/root/.claude/skills/` and nothing else. **The tradeoff**: a
symlink points at a path, so if this repo moves or is deleted the skills silently stop working. A
copy avoids that and introduces two versions that drift — which is the worse failure, and the one
this project has spent a week finding in its own documents.

**Verified 2026-09-08, and it was the one thing worth checking before relying on it.** The premise
had never been tested here — the directory has never existed on this machine, so "Claude also reads
`~/.claude/skills/`" was an assumption the whole plan rested on. It holds, and **symlinks are
followed**, which was the second half and the half that could have failed silently.

How it was checked, because a self-report from a model is weak evidence on its own. A canary skill
was written to `/tmp/canary-skill/SKILL.md` carrying **two different random tokens** — one in the
frontmatter `description`, one in the body — and installed the way the plan proposes, as a symlink:
`~/.claude/skills/canary-probe -> /tmp/canary-skill`. Then `claude -p` was run from `/tmp`, a
directory with no `.claude/skills` of its own, asking for both tokens. Both came back. Two tokens
rather than one because they answer different questions: the description token proves the skill was
*registered*, the body token proves the file was actually *read*.

**The negative control is what makes it evidence.** The symlink was removed while
`/tmp/canary-skill/SKILL.md` was left on disk inside the working directory, and the same prompt
returned `NO-CANARY-SKILL`. So discovery came through `~/.claude/skills/` and not from the file
happening to sit near the session's cwd — which is exactly the confound a positive result alone
would not have excluded.

Corroborating, though not sufficient by itself: the client binary
(`~/.local/share/claude/versions/2.1.250`) contains 14 references to `~/.claude/skills/`, including
operational ones like a `synced` subdirectory named in help text about a skills-sync setting. String
evidence shows the path is *known*; only the canary shows it is *loaded*.

Both test artifacts were removed afterwards and `~/.claude/skills/` was left absent, so this entry
still describes the machine as it stands. **The remaining tradeoff is unchanged** and is the only
open question: a symlink points at a path, so if this repo moves or is deleted the skills stop
working silently.

## `responsive-audit` flicker: closed, and it was hiding two real defects

Fixed on 2026-09-08 at the fifth attempt. Recorded in full because four attempts failed for the
same reason and the shape is worth recognizing.

**What it was.** Findings alternated 8/9, always `/items/inventory`. The audit reported "50
target(s) under 24px" on that page at six or seven widths, and whether 320 was among them varied
per run.

**The cause.** `clipped_text_controller` gives a truncated `<td>` `tabindex="0"` so a keyboard user
can reach its tooltip, which makes the cell match the audit's target selector. On that page the
marked cell is the 40×28 one **wrapping** each row's disclosure button, and WCAG 2.5.8's spacing
exception asks whether a 24px circle on the target reaches *another* target's hit area. A container
that encloses the target always intersects that circle, so the exception was unpassable and all
fifty buttons were reported. Whether the cell was marked depended on how the page had been reached,
which is where the run-to-run variation came from.

**A target's own ancestor is not a neighbor.** One predicate — `!a.contains(b) && !b.contains(a)`
— and three runs of the full audit now produce byte-identical output. Verified the honest way: the
underlying population still swings (`allTargets` 133 or 183 between runs) and the reported result no
longer moves with it, which is better than suppressing the swing, because the audit no longer
depends on it.

**Why four attempts missed it.** They compared counts, then positions. The number that moved was
neither the sizes (`undersized` sat at 52 throughout) nor the geometry, but the count of *other*
elements considered — and nothing printed that. The `DUMP` flag added at the fourth attempt is what
finally answered it, in one run.

**Two real defects found underneath, both fixed the same day:**

- The disclosure button was **20×28**, from a hand-written near-copy of `ROW_ICON_CLASSES` that
  dropped `size-7`, against design.md's rule that every control in an actions column is 28×28. The
  audit had been reporting it at every width and it read as noise. **A permanently noisy check is
  a check whose true findings get filed as noise.**
- `clipped_text_controller` measured `textContent`, which counts `sr-only` text, so a cell whose
  only text is a screen-reader label counted as clipped: **55 cells marked at 320px, 50 of them
  holding nothing but "Show storage locations for …"**, each a tab stop raising a bubble that
  repeated a deliberately hidden string. After: 5 marked, 0 unreadable. Both pinned by
  `item_system_spec.rb`, each watched failing first.

**Still open, and deliberately left**: `allTargets` on that page is 133 on a fresh wide load and 183
on a fresh narrow one, and a resize between them does not converge. That is the clipped-cell scan
reacting to `resize` while stacking labels arrive on a `matchMedia` change, and it no longer affects
any audit result. It is worth a look if a *user-facing* symptom ever points at it.

## The short-viewport chrome check: extracted, and its controls now live in the harness

`responsive-audit` reports when fixed or sticky chrome covers more than half of a 740x360 window.
Until 2026-09-08 it fired on `/admin/base_items` and `/admin/partners` at "186px of a 360px
viewport", and that was a false positive: it counted the frozen actions column, `position: sticky;
right: 0` on every cell, whose vertical band scrolls away with the content and occludes no fixed
strip at all. Sticky elements with `top` and `bottom` both `auto` are pinned sideways and are
excluded now.

The run now prints how many pinned elements it considered, so "no page crosses the threshold" can
be told apart from "nothing was measured" — and that line immediately corrected me. Having removed
the column from the count, a four-page spot check found nothing pinned and I wrote down that the
check had gone inert on this app. **It has not.** A full run considers **30 elements across 146
page visits**, identical on three consecutive runs, and every one of them is `.table-rail` — the
fixed 24px horizontal scroll rail on a wide table, at 24px of a 360px viewport, about 7%. Genuine
vertical chrome, correctly counted, comfortably under the threshold.

So the *measurement* has live input. What has no live positive is the **reporting path** above 50%:
no screen in this app reaches it, because the topbar is `position: relative` and so scrolls, and
the nav drawer below `lg` is `fixed inset-y-0` translated off-canvas. Nothing here would notice if
the threshold arm broke.

**Done on 2026-09-08.** The measurement is `shortViewportChrome(page, where)`, exported from
`responsive-audit.js` behind a `require.main === module` guard, with a swappable sink so the
threshold has one definition and `audit-selftest` can collect what it reports. The harness is
**13 controls over 6 checks, 0 wrong** in 12 seconds, and the full run's output is byte-identical
either side of the extraction — same 1,606 combinations, same 30 pinned elements across 146 page
visits, same findings.

**Both controls were verified by breaking the code, and the negative one had no teeth at first.**
It injected a right-pinned sticky table and expected silence; it was silent, and *still silent with
the fix removed*, because `document.body.append` put the table below a page far taller than the
360px window, so every cell failed the check's own on-screen test and the control measured nothing.
Sited at the top of the document it fails correctly without the fix — `covers 360px of a 360px
viewport` — and the positive fails when the threshold is made unreachable. A control has to be
sited where the check looks, which is the second time that exact mistake was made in a day.

One thing fixed on the way: `settle` in the harness did not reset the viewport, and one page object
serves all thirteen controls, so a control that resizes would have left the other twelve running at
740x360. The reset is central now, where a future control cannot forget it.

## Seven tables with no empty state, deliberately

A sweep for a `<tbody>` or `.data-table` driven by a `.each` with no
`shared/essentials/empty_state` in the file found sixteen. **Nine were built** — see the change
log. These seven are the remainder, and each shows the line items of a *saved* record whose model
validates that it has at least one, so the empty branch is unreachable:

`adjustments/show`, `audits/show`, `distributions/validate`, `transfers/show`,
`transfers/_validate_modal`, `partners/requests/validate`, `requests/show`.

Worth revisiting only if one of those validations is relaxed. Written down so the next sweep does
not spend an afternoon rediscovering that they are fine.

## The sideways swipe: closed, both halves of the entry were wrong

Kept as a record because the entry was confidently wrong twice, and the way it was settled is the
reusable part.

**The page does not pan.** Checked at 320px and 375px across all 154 routes: nothing swipes. Then
checked properly, by removing `html { overflow-x: clip }` entirely and rebuilding — still nothing
pans, `root 320/320`, `body 320`. The layout no longer overflows the root at all, so there is
nothing left for the rule to clip. The `.notes` column cap is the likely reason. The rule stays as
a guard; it is simply no longer load-bearing on any screen we have.

**`responsive-audit.js` was never blind to it.** The entry said it "compares `scrollWidth` with
`clientWidth` … reads a proxy and reports clean while the page pans", and asked for a check that
swipes and watches the `h1`. That check was already in the audit — added in `cfeee9130` on
**2026-08-21**, three days *before* this entry was written on 2026-08-24. It uses a real
`page.mouse.wheel` gesture, and `bodyOverflow` is only its `else` branch. Proven with a positive
control: a 2000px element with the clip rule removed pans the page 900px, and the audit reports
`swipes 900px sideways`.

**The first control was invalid, which is the lesson.** Removing the clip rule on its own produced
no pan and an audit that said "clean" — which looks exactly like a false negative and is not one.
Nothing overflowed, so there was nothing for clipping to suppress. A control for a *guard* has to
restore the condition the guard exists to suppress, not just remove the guard. Two changes were
needed together: clip off **and** overflowing content.

One real gap was found and hardened: the gesture sat inside `if (anchor)`, so a screen with no
`<h1>` skipped the swipe entirely. That is 0 of 151 screens today. In the case tested, the
`bodyOverflow` fallback still flagged the page — with the wrong message — so the old code was not
blind there. The case it would genuinely have missed is the original bug's own signature: clip on,
body not overflowing, page pans anyway, no heading. That last step is reasoning, not a
measurement; it could not be reproduced, because the pan itself no longer happens.


## Saving: what was not ported, and what is open

From the archived Autosave and Line item rows sections, not written as rules: "test an autosave by waiting for the
settled status text, not a fixed sleep" (it is advice about writing tests, and belongs with the audit-suite
skill); one entry-point control per collection and an empty collection's own state, a running total in the
footer, dividers between rows, and the spacing between rows (no source found; the last two are foundations or
Local). Open: focus after a row is added or removed has no source and no rule; whether a failed autosave should
move focus; and a `SaveStatus` component, which the autosave story hand-builds from a `<p role="status">`.
