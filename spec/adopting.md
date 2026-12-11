# Adopting

How an app takes this system on, and how it keeps the result true. The rules in the other chapters say what a screen must do. These
say what an adopting team does so that its screens come to do it, and stays that way: where decisions are written down, how the
audits are wired to an app, and the order the work goes in. They are the way of working behind the plugin's `design-system-migration`
skill, written as rules a team can be held to.

### ADP-001 · Every decision the spec leaves to the adopter is made once and written down

**Rule.** Each rule marked Decide is answered by the adopting team, in writing, before the code that depends on it is built. The
answer lives in one place, with the rule's ID beside it.
**Why.** A spec that says "pick a size and enforce it" has not chosen one. An unwritten answer is made again on every screen, differently,
and the audit that enforces it has nothing to read.
**Verify.**
- manual: [procedure](manual-checks.md#adp-001)
**Decide.** Where the answers live (an adapter export an audit reads, a decision log, or both).
**Default.** An adapter export for each decision an audit enforces, and a row in the decision log for why.
**Refs.** None.
**Status.** Beta.
**Evidence.** The way this repository's own Local values are held: a Default beside each Decide, and optional adapter exports for the ones an
audit reads. No published source was read.

### ADP-002 · A question the spec does not answer is a gap in the spec, filled before the code changes

**Rule.** When the spec does not decide something a change needs, the change begins by finding what established systems do, naming them,
and writing the rule. The code follows the rule.
**Why.** A decision made only in the code is not a decision anyone can find or enforce, and the same question comes back from the next
screen. A claim of best practice cannot be disagreed with; a claim that Carbon ships an `OverflowMenu` documented for table rows can.
**Verify.**
- manual: [procedure](manual-checks.md#adp-002)
**Decide.** Which systems count as precedent for this product.
**Default.** Three named systems, each checked against the specific behavior and not the category (a named component or documented page, or "observed" when the product publishes none).
**Refs.** None.
**Status.** Beta.
**Evidence.** The skill records one app's loop. A rule here that rests on no published source is marked Beta or Experimental and has a row in `docs/portability/weak-rules.md`. No published source
was read for the method itself.

### ADP-003 · What is true now and why it became true are kept in different places, and a reversed decision is superseded

**Rule.** The spec says what the UI must do. A decision log says why, including what was rejected. A decision that proves wrong is
annotated or superseded by a later entry that points to it, and is never edited away.
**Why.** The two documents answer different questions and decay differently. In the words of the architecture-decision-record practice,
"If a decision is reversed, we will keep the old one around, but mark it as superseded." The reason given there is the one that
applies here: "It's still relevant to know that it was the decision, but is no longer the decision."
**Verify.**
- manual: [procedure](manual-checks.md#adp-003)
**Decide.** The form of the log.
**Default.** Dated entries with the choice, the alternatives rejected and why, appended and never rewritten; a rule promoted into the spec when it generalizes.
**Refs.** [Nygard, Documenting Architecture Decisions](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
**Status.** Beta.
**Evidence.** Both quotations were read on the page. Nygard writes about architecture decisions; that the same shape suits design decisions is this
system's practice, and is what its decision log and its annotated corrections do.

### ADP-004 · A change is recorded in the same commit as the work

**Rule.** A commit that changes what the UI does also changes the spec if a rule moved, the record of changes, and the decision log if a judgment
call was made. They are not batched for later.
**Why.** A document updated later is a document that is wrong in between, and a stale record is worse than none because the next reader trusts it.
A changelog is, as its maintainers put it, "for humans, not machines": it answers when it arrived and what to blame, which a diff does not.
**Verify.**
- manual: [procedure](manual-checks.md#adp-004)
**Decide.** Whether a tool refuses a commit that touches the UI and no record.
**Default.** One entry per change in the record of changes (a change log, or the release notes), and a commit that moves a rule edits the chapter it moves in. This repository keeps the record of changes an adopter sees in `docs/unreleased.md` until a release, and in GitHub releases after; `docs/changelog.md` is the origin app's own history.
**Refs.** [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
**Status.** Beta.
**Evidence.** The quotation was read on the page. The same-commit practice is one app's; the skill records a working tree rolled back nine
times without the branch moving, which only a committed record survives. Chapter commits here change the spec and audits, which are not part of the package's release notes, so they leave `docs/unreleased.md` alone. No published source was read for the practice itself.

### ADP-005 · One file knows what framework the app is

**Rule.** The audits reach the app through one adapter: its address, its sign-in, its list of screens and its roles. An audit that carries its own
copy of any of those is a defect.
**Why.** A private sign-in is a second place for a fault to hide. One app's copies each failed differently: one did not sign out first, so a second role
silently audited the first; one waited for the network to go idle, which never happens on a page that polls; one matched a submit button inside a
closed menu and waited thirty seconds. Each was fixed once, in the seam.
**Verify.**
- audit: `seam-check.rb#private-sign-in`
**Decide.** The framework's way of listing its screens.
**Default.** A `targets.js` the audits import; `ruby bin/design/seam-check.rb` holds the count of audits with a private sign-in at zero, and may not rise.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record, held by a baseline of zero since 2026-09-04. The check finds a private `signIn` function by its source text, so a
copy under another name is not found, and it looks at sign-in only: a private copy of the address, the screen list or the roles is not checked.

### ADP-006 · An adapter carries the contract, and describes an app the audits can walk

**Rule.** Before any other audit is run against an adapter, the adapter is checked: it exports what the contract names, lists at least one screen, gives
every screen to some role and every role at least one screen, and can sign in and load a page.
**Why.** An audit run against a half-written adapter does not fail; it reports on what it was given. An empty screen list reads "0 pages, 0 defects", a
role that visits nothing is a run with nothing in it, and a screen no role claims is never looked at by anything.
**Verify.**
- audit: `adapter-check.js#adapter-exports`
- audit: `adapter-check.js#adapter-targets`
- audit: `adapter-check.js#adapter-roles`
- audit: `adapter-check.js#adapter-signin`
**Decide.** The roles, and who is allowed to see which screens.
**Default.** `node adapter-check.js` beside the adapter; `--static` when the app is not running; `--selftest` runs 14 controls on adapters written inline.
**Refs.** None.
**Status.** Beta.
**Evidence.** Measured here: the reference app's adapter reports 3 screens, two roles that visit 2 and 1, and a sign-in that loads `/dashboard`. The
14 controls are a sound adapter, eleven broken ones (a missing function, no screens, a repeated or relative path, a role that visits nothing, a screen no role visits) and two
benign look-alikes. The sign-in check needs a running app and a Chromium install, and is skipped, and says so, under `--static`. It does not check the
optional exports any single audit reads.

### ADP-007 · A skip list names the whole address, never a fragment

**Rule.** When the list of screens leaves out something that is not a screen (a download, an export, a one-shot state change), each exclusion names the
controller and action together, or the full path pattern, and never the action name alone.
**Why.** A filter meant for one controller's partial hides a real screen on another, and every audit inherits the gap. The enumerator is itself a place
to be blind.
**Verify.**
- manual: [procedure](manual-checks.md#adp-007)
**Decide.** Which routes are not screens.
**Default.** Exclusions as `controller#action`, each with the reason beside it, and the screens excluded printed in the enumerator's output.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record: a bare action-name filter hid a real screen on a second controller, and every audit inherited it. No published source was read.

### ADP-008 · One audit runs end to end before a second is written

**Rule.** An adopting team gets one audit running against its own app, signed in and reading real screens, and puts the harness that pins each audit's outcome (AUD-010) in CI,
before it writes or ports more.
**Why.** A suite nobody can run is worth less than one check that runs on every commit, and a second audit written against an adapter nobody has proven
inherits whatever is wrong with it.
**Verify.**
- manual: [procedure](manual-checks.md#adp-008)
**Decide.** Which audit goes first.
**Default.** `adapter-check.js`, then `wcag-audit.js`, which needs nothing from the adapter beyond the contract; the pinned-outcome harness is `known-outcomes.js`, which an adopter writes for their own app or a reference app.
**Refs.** None.
**Status.** Experimental.
**Evidence.** The skill's advice from one app's migration. This repository's reference app follows it: `known-outcomes.js` pins 37 audits and runs in CI. It has not been tried by a second adopter.

### ADP-009 · Fix the pattern, not the page

**Rule.** A defect reported on one screen is answered by the rule, a sweep of every instance of the pattern, and a check that fails if it returns. A fix to
the one screen alone is not a fix.
**Why.** A one-screen fix is a future inconsistency, and the same report arrives next week from a different screen. The frustration that follows, of having to point out elements one at a time on the same page, is about the sweep and not the screen.
**Verify.**
- manual: [procedure](manual-checks.md#adp-009)
**Decide.** Nothing: holds as written.
**Default.** Find every instance from the system's own inventory (AUD-008), fix them in one change, write the rule, add the check.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record. This repository's two sweeps over every story (CMP-098, CMP-099) found real defects in conditional-reveal and error-summary that
no per-component check had. No published source was read.

### ADP-010 · A design decision is previewed, rendered, with options and a recommendation, before it is built

**Rule.** When two defensible answers exist, the person who decides is shown two to four rendered options, what each costs, a recommendation with its
reasons, what established systems do with names, and the current state beside them. Following a rule that already exists is not such a decision and is not asked.
**Why.** A description cannot be chosen between, and an option sized to the data that happened to be seeded fails on real data. A preview that shows only
the look misses the interaction: a design that looked right lost the person's scroll position on every selection.
**Verify.**
- manual: [procedure](manual-checks.md#adp-010)
**Decide.** Who chooses.
**Default.** A standalone page served over HTTP and linked by address, never a file path, with the interaction walked and not only the render.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's record: the skill reports that 56 of about 200 instructions were a person choosing between options. It is a way of working, not a
property of a screen, and it is the least testable rule here; nothing was read to support it.

### ADP-011 · Shell first, then components, then screens

**Rule.** The order of a migration is the layout and navigation shell, then the components, then screens in the order people meet them, and the old
stylesheet is retired last.
**Why.** A page moved before the shell is moved twice, and a screen built from utility strings drifts. Retiring the old stylesheet last is what makes the
dead-class check below meaningful.
**Verify.**
- manual: [procedure](manual-checks.md#adp-011)
**Decide.** The order of screens.
**Default.** The shell (the Navigation and app shell rules, PAT-056 to PAT-063), then the components (the Components chapter), then screens by how early people meet them.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's order, from the skill. Another app's constraints may differ, and nothing was read to support it.

### ADP-012 · After the old stylesheet goes, a class nothing defines is an error

**Rule.** Once a legacy UI framework's stylesheet is removed, every class name in the templates and the helpers that build markup is checked against what the
compiled stylesheet defines. A name nothing defines is reported.
**Why.** A leftover class does not raise. It renders as nothing, and the page looks plausible. Only a static pass over every template finds it, because a browser
sweep visits only the pages on its list. A merge from a mainline that is still writing the old classes is how they return.
**Verify.**
- audit: `undefined-classes.py#dead-class` [stack: Rails]
**Decide.** Which classes are hooks and not styles.
**Default.** The script (its self-probes use the origin app's class names, and an adopter edits them) reads the compiled stylesheet and the view and helper sources, proves its own extractor on known-good and known-dead classes before it reports, and separates out classes that are hooks for scripts or gems.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record: the script found the last leftover classes of a retired framework. It reads Rails paths (`app/views`, `app/helpers`, `app/assets/builds/tailwind.css`), expects its origin app's own classes in its probes, skips that app's mailer and static paths, has no fixtures here and cannot run in this repository, which has no `app/`. It is the only rule in this chapter checked on one stack.

### ADP-013 · What is deliberately not migrated is written down, with a reason

**Rule.** The list of what was left behind is kept, and every entry says why. Finishing means the list is true, not that it is empty.
**Why.** A documented leftover is a decision. An undocumented one reads as an oversight, gets "fixed" wrongly, or costs the next person an afternoon deciding
whether it matters.
**Verify.**
- manual: [procedure](manual-checks.md#adp-013)
**Decide.** Where the list lives.
**Default.** A table of exclusions beside the table of translations (old pattern, new pattern), in the same document.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's practice, and this repository's own "what was not ported" lists in `docs/todo.md`. No published source was read.

### ADP-014 · Pages are tested in a browser that runs their JavaScript

**Rule.** A change to a page is checked with something that loads it in a real browser, as well as with request-level tests, and the automated audits run
against the rendered page.
**Why.** A request test never loads a browser. It does not notice a page that renders but cannot be used: markup a browser reparses differently, a script that
toggles a class that no longer exists, a form whose fields ended up outside it. Heading skips, unnamed controls and duplicate landmarks are visible only in
what is rendered.
**Verify.**
- manual: [procedure](manual-checks.md#adp-014)
**Decide.** Which browser engines (AUD-013).
**Default.** The browser audits in this suite, run against every screen the adapter lists.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record: all three kinds of fault named above were found in its migration only by browser-driven tests. No published source was read.
