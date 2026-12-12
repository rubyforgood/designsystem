# Auditing

How every rule in this spec is checked, and how the checks are checked. An audit is a rule you can run, and it is also a
claim about what it looked at, which is the claim nobody checks. Everything here is enforced by this repository's own tooling
where it can be: the spec lint, the fixture runner, the mutant runners and the pinned-outcome harness. The way of working
behind it is in the plugin's `audit-suite` skill.

### AUD-001 · Every rule says how it is checked, in a form a tool can read

**Rule.** A rule names how it is verified: an automated check, an axe rule, or a written manual procedure. A blank, or a bare
"manual", is not an answer.
**Why.** A rule that nothing fails when it is broken drifts, and a rule nobody can check is a claim and not a requirement. A manual
procedure is an honest answer if it says what to look at, how, and what a pass is.
**Verify.**
- audit: `spec-lint.py#verify-typed`
**Decide.** Nothing: holds as written.
**Default.** `- audit: script#check`, `- axe: rule` or `- manual:` with a link to a procedure, which `spec-lint.py` holds every rule to.
**Refs.** None.
**Status.** Beta.
**Evidence.** The header of `spec-lint.py` records six wrong claims found by hand in the first spec (a component that did not do
what the rule said, a number nobody had measured), which is what the lint replaced. No published source was read.

### AUD-002 · A check a rule names exists in the script it names

**Rule.** When a rule's Verify names `script#check`, the script exists and carries a marker for that check (`// CHECK check`, or
`# CHECK check`), which belongs directly above the code that does it.
**Why.** A check that is removed or renamed leaves the rule pointing at nothing, and the rule still reads as automated. The marker
proves the check exists. It does not prove the check works; the next rules do.
**Verify.**
- audit: `spec-lint.py#check-exists`
**Decide.** Nothing: holds as written.
**Default.** A comment marker above each check.
**Refs.** None.
**Status.** Beta.
**Evidence.** This system's convention, with a negative control for a missing marker and one for a marker in a `#` comment. The lint finds the marker
anywhere in the file and does not check that it sits above the code. No published source was read.

### AUD-003 · A run that examined nothing has not passed

**Rule.** An audit prints how many things it examined, and a run that examined none, or a different number than it was pointed at,
is a failure, not a pass. A lint that found no rules fails.
**Why.** A check that examined nothing reports no failures, which cannot be told from a check that examined everything and found
nothing. One app's audit read one class of control on 25 named pages and reported "301 controls, 0 defects"; widened to every
control on every screen it found 14.
**Verify.**
- audit: `fixture-tests.js#vacuous-run`
- audit: `spec-lint.py#none-examined`
**Decide.** Nothing: holds as written.
**Default.** The audit prints a count (`N page(s) read`), and the fixture runner requires it to equal the pages it was given and a
second count (controls, lists, targets) to be at least one.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record of the audits that reported zero and missed defects. The fixture runner requires the count for the audits it runs, with a second count (controls, lists, targets) from a profile written by hand per
audit; an audit with no profile cannot be run by it, and nothing checks that every other audit prints one. No published source was read.

### AUD-004 · Every automated check is shown to fail and to stay silent

**Rule.** Each automated check a rule names is given a page that is broken the way the rule is about, which the check must report, and a
page that is changed in a way that is not a violation, which it must stay silent on.
**Why.** A planted defect proves a check can fire. It cannot catch a check that fires when it should not, because a check that
fires wrongly still fires when it should. One app's five false positives (a scrollbar thumb filling 95% of its track, a region an
earlier check had already scrolled, an indicator that transitions in) each passed their planted-defect control.
**Verify.**
- audit: `spec-lint.py#fixture-pair`
**Decide.** Nothing: holds as written.
**Default.** `spec/fixtures/`, with a manifest the lint reads; a pass page is a benign look-alike, not an empty page.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record, and this repository's fixtures (a pass page for each exception of the target-size check, for
example). A control has to be sited where the check looks: one app wrote a negative control that was silent with the fix removed, because
it was placed below the fold. The lint checks the manifest's structure and that a fail and a pass run exist for each check that has fixtures; it does not require every check to have
fixtures, and `spec/coverage.md` marks which are fixture-tested. `fixture-tests.js` runs them.

### AUD-005 · A fail run fails for the stated reason

**Rule.** A fixture that should make a check fail also says what the report must contain, and a run that fails without it counts as a
mismatch.
**Why.** A check that fails because the page did not load, or because of a different defect, has not been shown to detect this one.
**Verify.**
- audit: `fixture-tests.js#fail-for-stated-reason`
**Decide.** Nothing: holds as written.
**Default.** A `contains` string (or an axe rule id) on each fail run.
**Refs.** None.
**Status.** Beta.
**Evidence.** Caught in this repository: the fixture for the reflow audit's cut-off check failed without the stated text, which showed the audit was
measuring after the page had scrolled (fixed). No published source was read.

### AUD-006 · The runner that checks the fixtures is itself checked

**Rule.** The fixture runner has a mode that inverts every expectation, and requires every run to register as a mismatch.
**Why.** A runner that agrees with whatever it is told passes every fixture, including the ones that should fail.
**Verify.**
- audit: `fixture-tests.js#inverted-expectation`
**Decide.** Nothing: holds as written.
**Default.** `node bin/design/fixture-tests.js --selftest`, run in CI.
**Refs.** None.
**Status.** Beta.
**Evidence.** This repository's practice. While the Responsive fixtures were written, both the run and the selftest reported the fixture that
should fail at 400 pixels as passing, which led to finding that the audits' viewport option was ignored. No published source was read.

### AUD-007 · Break the check, and its fixtures must notice

**Rule.** For each fixture-tested check, a copy of the audit with that check disabled is run against its fixtures, and at least one fixture
must behave differently. For a component behavior check, the behavior is broken in a copy of the component and the check must fail,
after passing unmutated.
**Why.** Mutation testing, in the words of its Google study, "assesses test suite efficacy by inserting small faults into programs";
here the thing mutated is the check, or the component it checks. A fixture that still passes with its check removed tests nothing. `component-mutants.js` works on a copy and fails if the files it read changed, so a run killed halfway leaves nothing mutated behind; `fixture-tests.js --mutants` writes
its mutants to temporary copies and has no such change check.
**Verify.**
- audit: `fixture-tests.js#mutant-noticed`
- audit: `bin/design/adapters/storybook/component-mutants.js#mutated-fails`
**Decide.** Nothing: holds as written.
**Default.** `node bin/design/fixture-tests.js --mutants` and `component-mutants.js`, both in CI.
**Refs.** [Petrović and Ivanković, State of Mutation Testing at Google (ICSE-SEIP 2018)](https://research.google/pubs/state-of-mutation-testing-at-google/).
**Status.** Beta.
**Evidence.** The abstract's first clause is read. Google's study is of mutating the code under test, and this system mutates the audit;
that is this system's use of the idea. A mutant can be noticed for the wrong reason: a first set of target-size mutants were all
"noticed" because every fixture failed for an unrelated cause, and only a mutant that changes one fixture's verdict is evidence.

### AUD-008 · An audit's scope is read from the system, not listed by hand

**Rule.** An audit enumerates what it checks from the system's own inventory (the router, the schema, the story index, the adapter's
target list), never from a list written in the audit.
**Why.** A hand-written list goes stale silently, and its staleness is invisible in a passing run. One app's audit sampled 8 pages
while another covered 155; widened, it found 14 failures, none in the sample.
**Verify.**
- manual: [procedure](manual-checks.md#aud-008)
**Decide.** Where the inventory comes from.
**Default.** The adapter's `targets()`, and the built Storybook's `index.json` for components.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record. This repository's audits take `targets()` or an adapter list with a default of every target; the
sweeps over every story take the index. No published source was read.

### AUD-009 · What an audit could not reach is reported, not silent

**Rule.** A page an audit could not examine (a redirect, an error, a gated route, a page with nothing of the kind to measure) is listed
by name in the report, and a page that was skipped does not read the same as a page that was clean.
**Why.** A skipped page and a clean page produce the same summary line. One app's route enumerator substituted the wrong record into a
nested route, got a 404, and logged it under "not reached" for a whole migration, so one screen was never audited while every
audit said the app was clean about every page it looked at.
**Verify.**
- manual: [procedure](manual-checks.md#aud-009)
**Decide.** Whether an unexpected skip fails the run.
**Default.** Print the list; read it each run; treat an entry that stays as a bug in the enumerator.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record. This repository's newer audits print a "not examined" line for a page with nothing to measure
(`nav-current-audit.js`, `live-results-audit.js`), and the reference-app harness names the audits documented as vacuous. A check that
a given audit does this is manual.

### AUD-010 · An audit's outcome against a reference system is pinned, and drift fails

**Rule.** Where an audit can be run against a reference system, its exit code is pinned with the reason, and, for an audit that exits non-zero, a phrase it prints, so that a
different failure cannot pass as the documented one. A run that differs from the pin fails and prints which audit drifted and what it said.
**Why.** An audit can change what it reports without anyone deciding to. Pinning the outcome, clean, a real finding, or a documented
vacuous pass, makes a change a decision. "Exit 0" alone would be wrong for an audit documented to find something.
**Verify.**
- audit: `bin/design/adapters/reference-app/known-outcomes.js#outcome-pinned`
**Decide.** The reference system.
**Default.** `examples/reference-app/`, with the pins in `known-outcomes.js` and the measured outcome in `docs/portability/adapter-reference-app.md`, updated together.
**Refs.** None.
**Status.** Beta.
**Evidence.** This repository's harness, 37 audits pinned as of 2026-12-11. It is a control for the audits, not for the reference app.

### AUD-011 · After a change, audits are chosen by what each declares it reads

**Rule.** Each audit declares, in the file, what it reads. A tool selects the audits a change could affect from those
declarations, and a file in the audit directory that neither declares nor is excused as not an audit fails the run.
**Why.** The suite grows past what anyone holds in mind, and asking which audits a change affects is answered by recall, which
omits. One app's change removed fifty tab stops, and the seven audits that measure exactly that were skipped. A checklist is memory
written down; making omission impossible by construction is what fixes it.
**Verify.**
- audit: `which-audits.rb#undeclared-fails`
**Decide.** The bundles of paths an audit can name.
**Default.** `AUDIT-READS: <bundles or paths>` near the top of each audit; `ruby bin/design/which-audits.rb --check-declarations` in CI.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record. The first run of this check against this repository's tree found two audits with no declaration
(`spelling-audit.rb`, `theme-tokens-audit.js`), which were fixed. The tool is Ruby and its bundles name a Rails layout; an adopter
changes the bundles.

### AUD-012 · A count that must not grow is held by a baseline

**Rule.** Where a count of something unsatisfactory cannot be driven to zero at once, it is recorded as a baseline that a check
requires not to grow, and lowering it is a deliberate step.
**Why.** A number that can drift up unnoticed is not under control. A baseline lets the count fall without ever rising, and the
failing run is the signal.
**Verify.**
- audit: `citation-audit.py#baseline-ratchet`
**Decide.** What is counted.
**Default.** A JSON baseline next to the audit, `--check` to fail on growth and `--bless` to lower it.
**Refs.** None.
**Status.** Beta.
**Evidence.** This repository's citation audit, which counts claims that assert agreement across four or more systems while naming no artifact a reader could look up, holds at a baseline of 0.
No published source was read.

### AUD-013 · An audit runs in each browser engine the product supports

**Rule.** The browser audits, or at least the fixtures that test them, are run in every engine the product supports, not only the one they were written in; a difference is
either a fault in the audit's assumption or a real difference between engines, and is recorded as one.
**Why.** An audit that measures a behavior in one engine says nothing about another, and the engines differ in places a rule depends on.
**Verify.**
- manual: [procedure](manual-checks.md#aud-013)
**Decide.** Which engines are supported, and whether a difference blocks the build.
**Default.** `BROWSER=firefox` or `BROWSER=webkit` on the Playwright audits (not `adapter-check.js`, `component-behavior-audit.js` or `component-mutants.js`, which do not read it), and the `engines` CI job, which runs the fixture suite and then the pinned-outcome harness against the reference app in Firefox and WebKit, and blocks the build.
**Refs.** None.
**Status.** Beta.
**Evidence.** Measured on 2026-12-11. The first CI run of the 340 fixture runs in Playwright's engines on Linux gave 7 failures in Firefox and 5 in WebKit, none in Chromium. They were three real
engine differences and two assumptions in the harness. Real: Firefox sends the click that Space makes with `shiftKey` false while Shift is held (PAT-044); Playwright's WebKit reports
no box-shadow on a native-appearance button (A11Y-012); and WebKit scrolls a focused control into view on the next rendering update, not during `focus()`, so an audit that
reads geometry straight after `focus()` reads it too early (PAT-046 and PAT-048, fixed in the audit). Harness: Firefox in CI refuses a navigation now and then (three pages in two runs, each loading in the runs either side), so the fixtures adapter tries a navigation up to three times and prints the error if all fail. After the
fixes all 340 runs behave as in Chromium in both engines, in CI. The audits run against the reference app (`known-outcomes.js`, 37 audits) matched their pinned exit codes in both engines after one more fix, to the page and not the audit: `reflow-audit.js` found the
dashboard scrolling sideways by 8px at 320px in both engines on Linux (not in Chromium or in WebKit on macOS), and the page's heading now wraps. The eight audits expected to exit 1 are also pinned to a phrase they print (2026-12-12); checking that found two pins worded by the JavaScript engine (a crash's message differs between V8 and WebKit), now pinned to the audit's own line instead. The audits expected to exit 0 are compared by exit code only. Safari and Firefox on other systems were not tried. No published source was read.
