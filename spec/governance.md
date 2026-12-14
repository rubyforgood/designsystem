# Governance

How this spec is kept true, and how it changes. The other chapters say what the UI must do, how it is checked and how an app adopts
it. These say what the maintainers of the spec owe its readers: rules that do not move under them, claims that were measured, and a
version number that means something. Most of it is enforced by `bin/design/spec-lint.py`; the rest is procedure.

### GOV-001 · A rule's ID is permanent

**Rule.** Every rule has an ID that is unique, and never reused. A rule is never deleted. A rule that is withdrawn stays, marked
Retired, with a pointer to what replaced it.
**Why.** Audits, the plugin, fixtures and other people's documents point at rules by ID. A deleted rule leaves them pointing at nothing, and a reused ID
makes an old citation say something its author never read.
**Verify.**
- audit: `spec-lint.py#id-unique`
- audit: `spec-lint.py#id-gap`
**Decide.** Nothing: holds as written.
**Default.** `PREFIX-nnn` with consecutive numbers within a prefix, and a gap in the numbering reported as a deletion.
**Refs.** None.
**Status.** Beta.
**Evidence.** This repository's convention, held by the lint with a control for a duplicate and one for a gap. It cannot see a rule that was deleted
from the end of a prefix, because nothing follows it to make a gap, and so cannot see its ID being reused. No published source was read.

### GOV-002 · A rule that rests on weak ground is not Stable, and says why

**Rule.** A rule with no published source, a source that only partly supports it, or a practice taken from one product is Beta or Experimental, and has an Evidence line that says what is
weak about it and what would settle it.
**Why.** A rule presented as settled that is one person's preference gets cited as if it were a standard, and is hard to change after. Saying why it is weak is what lets a later reader
strengthen, change or drop the rule instead of inheriting it.
**Verify.**
- audit: `spec-lint.py#weak-evidence`
**Decide.** What counts as enough of a source to be Stable.
**Default.** Stable needs a published source or a measurement that can be repeated. Beta or Experimental needs its Evidence line; [the statuses](README.md#statuses) say which is which. The
count by status is in `spec/rules.json`.
**Refs.** None.
**Status.** Beta.
**Evidence.** Until 2026-12-14 this was also kept as a hand-maintained list, `docs/portability/weak-rules.md`, with one row per weak rule, and the lint required the row. It was removed: the row repeated
what each rule's status and Evidence line already say, and keeping the two in step caused errors (two rules with no row, and a row left behind for a rule that had become Stable). The 12 rules whose only
record of what was weak was a row now have an Evidence line. The lint checks that a Beta or Experimental rule has an Evidence line, and not that the line says anything true; it does not catch a weak rule
marked Stable.

### GOV-003 · Normative text is about no single app

**Rule.** The rules read the same on any app. The name of the application the system came from, its components and its domain do not appear in them.
**Why.** A reader adopting the system has to separate what holds anywhere from what held for one app, and each leak makes that their work. Evidence from
the origin app is kept in an archive, not in the rules.
**Verify.**
- audit: `spec-lint.py#leak-scan`
**Decide.** The terms that mark a leak.
**Default.** A list of terms in `spec-lint.py`, applied to link text and prose and not to link targets, so the archive and the record of archiving can be named by path.
**Refs.** [ADR 17](../docs/architecture/decisions/0017-archive-the-human-essentials-docs.md).
**Status.** Beta.
**Evidence.** This repository's decision (ADR 17), enforced by an executable scan with controls for a name, a helper and a domain term. A leak in words the list
does not contain is not found. No published source was read.

### GOV-004 · What the spec generates is what is committed

**Rule.** The machine-readable index of rules and the coverage table are generated from the chapters, committed, and checked to match. A change to a rule
that does not regenerate them fails.
**Why.** A generated file that is edited by hand, or not regenerated, disagrees with the rules it summarizes. A tool reading the index then acts on a spec
that no longer exists.
**Verify.**
- audit: `spec-lint.py#generated-fresh`
**Decide.** Nothing: holds as written.
**Default.** `python3 bin/design/spec-lint.py --write` after any change to a rule; `spec/rules.json` and `spec/coverage.md`.
**Refs.** None.
**Status.** Beta.
**Evidence.** This repository's practice; the lint compares the committed bytes with what it would write. No published source was read.

### GOV-005 · A rule states what holds on any stack, and the implementation goes in Default

**Rule.** The Rule line names no framework, class name, helper or pixel value. Those are in Default, where an adopter can replace them.
**Why.** A value in the rule is a value adopters copy, including where it is wrong. "A button is 40px" is the law of one product; "a target is at least 24 by 24
pixels" holds on any.
**Verify.**
- manual: [procedure](manual-checks.md#gov-005)
**Decide.** Nothing: holds as written.
**Default.** Tag a Local value as a Default and say why it was chosen.
**Refs.** None.
**Status.** Beta.
**Evidence.** The way every chapter here is written; a number in a Rule line is found by reading, and the lint does not look for one. No published source was read.

### GOV-006 · A figure belongs to whoever measured it, and was measured when it was written

**Rule.** A number in the spec or its records is one that was counted or measured in the session it was written, with what was measured and under what
conditions. A figure attributed to someone else's product is marked as recalled unless it was read. A figure of this system's is never presented as theirs.
**Why.** A recalled number is wrong often enough to matter, and a decision is made on it. The cost is not the wrong number but the decision built on it. A
number without its conditions ("tables are 1,225 pixels wide") is wrong somewhere else, and nobody knows why.
**Verify.**
- manual: [procedure](manual-checks.md#gov-006)
**Decide.** Nothing: holds as written.
**Default.** The date and the commit beside a count, and "measured on this app at 1440 pixels" and not "tables are 1,225 pixels wide".
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record, from the `evidence-discipline` skill: a count of views wrong by two, a runtime estimate of 40 minutes against 4.5 measured, a
claim in a normative spec that was never measured and was false. A count taken from one spelling of a search is a lower bound, not a count. No published source was read.

### GOV-007 · A citation names the artifact, and checks the specific behavior

**Rule.** When a rule is argued from what other systems do, each system is named with something a reader can look up (a component, a documented page), or the
claim says it is an observation. Each system is checked against the exact behavior and not the category. An absolute ("all", "none", "nobody") is used only
where every case was checked; "I found no system that does this" gives a reader the same information and is true.
**Why.** One decision was justified with "three of the four keep it in the toolbar", naming four systems, when only one took the filters away. The other three were
counted by describing all four as "keeping it in the toolbar", true of the category and false of the behavior. One question from a reader brought it down.
**Verify.**
- audit: `citation-audit.py#baseline-ratchet`
- manual: [procedure](manual-checks.md#gov-007)
**Decide.** Which systems count as precedent.
**Default.** Three named systems, each against the specific behavior; `python3 bin/design/citation-audit.py --check` fails if the count of unevidenced
claims of the riskiest form rises.
**Refs.** None.
**Status.** Beta.
**Evidence.** One app's record: after the toolbar error, the audit found 32 more claims in the same form. The audit finds claims whose form outruns their checking,
and cannot tell whether one is true. It reads the chapters of this spec, `design.md` and the decision log (98 claims citing two or more systems, none outstanding, on 2026-12-11; 17 four-system claims in the decision log are excused because they are corrected in place by annotation);
until the chapters were added it read only the index and would have reported a clean count on almost nothing. No published source was read.

### GOV-008 · A quotation is the source's own words

**Rule.** A passage in quotation marks is exact text from the source, read where it is published. A source that was searched for and not opened is not cited as
read. A paraphrase is not put in quotation marks.
**Why.** A quotation tells the reader the source said it. A remembered or summarized line in quotation marks is a claim about someone else, and a wrong one is
worse than none. A fetch tool can return its own note ("the page does not say") as if it were the page's words; one such note was nearly kept as a quotation.
**Verify.**
- manual: [procedure](manual-checks.md#gov-008)
**Decide.** Nothing: holds as written.
**Default.** Fetch the page, copy the sentence, and keep it short enough to be a quotation and not a reproduction.
**Refs.** None.
**Status.** Beta.
**Evidence.** This repository's practice: a tool's own note was caught in a draft Evidence line (PAT-064) and removed. No published source was read.

### GOV-009 · A wrong claim is corrected in place, by annotation

**Rule.** When a written claim turns out to be false, the correction says what was claimed, what was measured, and which is right, next to the claim. A decision
record that proves wrong is superseded by a later entry that points to it. Neither is silently edited.
**Why.** Someone made a decision on the strength of the old claim. They need to find it, and a silent edit destroys the evidence that makes the correction useful.
**Verify.**
- manual: [procedure](manual-checks.md#gov-009)
**Decide.** Nothing: holds as written.
**Default.** "Corrected 2026-12-08: this said X; Y was measured." beside the claim, and a new entry in the decision log.
**Refs.** [Nygard, Documenting Architecture Decisions](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
**Status.** Beta.
**Evidence.** The same page and sentence as ADP-003. The rule for a claim in a spec, as against a decision record, is this system's practice and the
`evidence-discipline` skill's.

### GOV-010 · The version number says whether an upgrade can break an app

**Rule.** While the major version is 0, a minor release may break an app and a patch release never does. Each breaking change is listed in the release notes with
what an app changes. Apps are told before a breaking release ships, and pin an exact version. Where it is cheap, an old name keeps working for one more minor
release with a warning that names its replacement.
**Why.** An app that cannot tell from the number whether an upgrade is safe stops upgrading, or upgrades blind. Semantic Versioning says "Major version zero (0.y.z)
is for initial development" and "Anything MAY change at any time"; saying plainly what a minor and a patch mean on top of that is what lets an adopter rely on the number.
**Verify.**
- manual: [procedure](manual-checks.md#gov-010)
**Decide.** When the system is 1.0.
**Default.** This repository's policy in `CONTRIBUTING.md`: a patch never breaks, a minor may; 1.0 waits until at least two apps beyond the origin app use the package.
**Refs.** [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).
**Status.** Beta.
**Evidence.** Both quotations were read on the page. The patch-never-breaks promise is stricter than the specification asks of a 0.y.z release and is this repository's own; the
specification's patch rule is stated for versions above 0.

### GOV-011 · A change to what an installed skill says bumps the plugin's version

**Rule.** A change to a skill in the plugin raises the plugin's `version`, in the same change.
**Why.** An installed copy updates only when the version changes. A fix to a skill that does not bump it never reaches the people who installed it, and nobody sees that it did not.
**Verify.**
- manual: [procedure](manual-checks.md#gov-011)
**Decide.** Nothing: holds as written.
**Default.** `plugin/.claude-plugin/plugin.json`, bumped with the edit to `plugin/skills/`.
**Refs.** None.
**Status.** Experimental.
**Evidence.** The mechanism is stated in `CONTRIBUTING.md` and was not tested here. Nothing checks it: a commit that edits a skill and leaves the version alone passes every audit.

### GOV-012 · A release is cut from a tag that matches the package's version

**Rule.** A release is built from a pushed tag, and the build fails if the tag does not equal the version in the package's manifest.
**Why.** A publish with the wrong number either publishes the wrong version or fails halfway, and a failed publish is the one step that cannot be re-run blind.
**Verify.**
- manual: [procedure](manual-checks.md#gov-012)
**Decide.** Who may cut a release.
**Default.** `.github/workflows/release.yml`, triggered by a `v*` tag, with a step that compares the tag with `package.json`.
**Refs.** [ADR 15](../docs/architecture/decisions/0015-publish-to-npm-via-a-tag-triggered-release-workflow.md).
**Status.** Beta.
**Evidence.** The guard is read in the workflow; it has not been run against a mismatched tag here. No published source was read.

### GOV-013 · A chapter is read cold by someone who did not write it before it is called settled

**Rule.** Before a chapter's rules are treated as settled, a reader who did not write them goes through it without the author's context, and what they could not follow or
could not verify is fixed or recorded.
**Why.** An author reads what they meant. The errors that survive are the ones the author cannot see: a claim that was never measured, a link that points at the wrong place, a rule
that says one thing in its title and another in its body.
**Verify.**
- manual: [procedure](manual-checks.md#gov-013)
**Decide.** Who reads.
**Default.** The chapter table in `design.md`, where each chapter's status says whether it is awaiting review, in progress or read, and a reader other than the author, with the chapter, its manual procedures and the audits.
**Refs.** None.
**Status.** Experimental.
**Evidence.** No chapter of this spec has been read cold by a person. On 2026-12-11 one reader that was not its author (a subagent given only the repository, not this conversation) read the Auditing, Adopting and Governance chapters and found 21 problems (rules stated more strongly than the lint enforces, a stale count, a changelog that did not exist for this package, unsourced text in quotation marks, a rule that contradicted the rules it listed), which were addressed. That is the case for the rule, and it is not a human cold read; each chapter is marked awaiting review or in progress. Several carried-over claims in the first chapters
were found wrong by re-verifying them (the Foundations and Accessibility sweep of 2026-12-08), which is the case for it. The rule is untested.

### GOV-014 · A decision only the owner can make is recorded with its options, and the rule says so

**Rule.** Where a rule's answer needs a person with authority over the product, the open question is kept in one list, with the options and what each costs, and the rule's Decide field names it. It is
not settled by whichever default shipped.
**Why.** A default that ships becomes the decision by inertia. Writing the question down keeps it a decision, and lets the person who owns it find it.
**Verify.**
- manual: [procedure](manual-checks.md#gov-014)
**Decide.** Who the owner is.
**Default.** The "Decisions only the owner can make" entry in `docs/todo.md`, which points to [`docs/owner-decisions.md`](../docs/owner-decisions.md), where each is listed by rule ID with its options.
**Refs.** None.
**Status.** Beta.
**Evidence.** This repository holds eight such decisions (CMP-086, 023, 082, 043, 075, 080, FND-017 and COPY-016). No published source was read.

### GOV-015 · A link to the spec resolves, wherever it is written

**Rule.** Every link to a section of the spec, in a document or in code, names a heading that exists. A link to a file that does not exist, or to a heading that was renamed, is
reported when the heading or file changes and not when a reader follows it.
**Why.** A pointer that goes nowhere reads as an explanation that exists, and a reader cannot tell the two apart. The places a link hides in code (a component's comment, a
Storybook description, a script's header) are the ones nothing reads when a heading is renamed.
**Verify.**
- audit: `doc-link-audit.rb#doc-links`
- audit: `doc-link-audit.rb#source-links`
**Decide.** Which files count as code that links into the spec.
**Default.** `ruby bin/design/doc-link-audit.rb` checks fragments and paths in documents, and in the comments and strings of the code folders, against the headings of the file named;
`--selftest` plants dead and live links and shows each is reported or left alone. Fragments follow GitHub's heading slugs.
**Refs.** None.
**Status.** Beta.
**Evidence.** Measured 2026-12-12 in this repository. When the spec moved into chapters, about 120 citations in stories, component comments and READMEs pointed at sections of the old
`design.md` that no longer existed; they were found by searching, because the audit then read only documents. Reading code as well found five more: references to two documents that left with the
archive, in five files. A dead fragment planted in a component's comment and in a Storybook description was reported, and the tree was clean after reverting. It reads paths from the repository
root and GitHub URLs into this repository, and does not follow a relative path such as `../spec/x.md` in code. No published source was read.
