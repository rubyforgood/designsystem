# 18. Rewrite the spec as chapters with stable rule IDs, each rule checked, and the checks themselves checked

Date: 2026-12-11

## Status

Accepted. Carries out the plan in [17. Archive the Human Essentials docs and rewrite the spec as a generic
one](0017-archive-the-human-essentials-docs.md) and fixes the shape that record left open. ADR 15 names an ADR 16 for a future
decision (migrating a second real app); this record is numbered 18 so as not to take that slot.

## Context

ADR 17 archived the spec that described one app and left `design.md` as a placeholder index, with a generic spec to be written chapter by
chapter. It decided that every rule has a stable ID and states the rule, why, how it is verified, the decision an adopter makes and the
default this repository ships. It did not say how the rules are kept true, or how an adopter would know that the audits that check them can
be trusted. Writing nine chapters over four days (2026-12-08 to 2026-12-11) forced those answers, and several were learned by getting them
wrong first: a recalled figure, a quotation that was a fetch tool's own note, audits that ignored the viewport option they were passed, an
audit of the citations that read only the index and so examined almost nothing.

## Decision

1. **The spec is nine chapters in `spec/`, one ID prefix each** (A11Y, FND, CMP, PAT, COPY, RSP, AUD, ADP, GOV), indexed by `design.md`. An ID
   is unique and never reused; a withdrawn rule stays, marked Retired.
2. **Each rule has the same fields in the same order** (Rule, Why, Verify, Decide, Default, Refs, Status, and Evidence where there is no
   published source), and `bin/design/spec-lint.py` holds every chapter to that format in CI.
3. **Every rule names how it is checked, as a typed entry**: an audit (`script#check`, with a `CHECK` marker above the code), an axe rule
   that this suite's own runs actually execute, or a written manual procedure with a Pass condition. A rule with none is rejected. The lint
   generates `spec/rules.json` and `spec/coverage.md`, which lists what no audit verifies.
4. **A rule on weak ground is not Stable.** A rule with no published source, or a partial one, is Beta or Experimental, says why in its Evidence,
   and has a row in `docs/portability/weak-rules.md`; the lint requires the row. (Superseded 2026-12-14: that list was removed, and the Evidence line is the record; see GOV-002.)
5. **An audit check is itself checked.** It has a fail page and a pass page (a benign look-alike), a fail run must say what the report
   contains, a runner mode inverts every expectation, and a copy of the audit with the check disabled must be noticed by at least one fixture
   (mutants). Component behavior checks are mutated the same way. Where a reference system exists, each audit's outcome is pinned and drift
   fails. An audit that examined nothing is a failure.
6. **The audits reach an app through one adapter**, which is checked before any audit runs against it (`adapter-check.js`), and each audit
   declares what it reads so that a change selects the audits it could affect.
7. **No one app's content in normative text**, enforced by a scan. The origin app's evidence stays in the archive.
8. **A figure is measured when it is written, a quotation is a source's own words and is read where it is published, and a wrong claim is
   corrected in place.** These are rules in the Governance chapter, and the claims that could not be verified were removed.
9. **The package's version means something while it is 0.x**: a patch never breaks, a minor may, and the plugin's version is raised
   whenever a skill changes.

## Consequences

Measured on 2026-12-11: 286 rules, of which 199 are checked by an audit, one by an audit on one stack and 86 by a manual procedure; 119 are Beta and 63
Experimental, each listed as weak, and 104 are Stable. The fixture suite runs 340 pages against 142 mutants, and the reference-app harness pins 37 outcomes. These
numbers come from the lint and the suite and will change; the ADR is a record of the decision, not of the count.

What this does not do. No chapter has been read cold by someone who did not write it (GOV-013), so every chapter is marked as awaiting review or in
progress. The screen-reader sheet has not been run by a person, so no rule says that something is heard. Audits run in Chromium in CI; Firefox and WebKit
runs exist and are not blocking, and the differences have not been sorted. Eighty-six rules rest on a manual procedure, and several of them
could become portable audits. Eight decisions belong to the product owner and are listed in `docs/todo.md`. The 0.2.0 release, which carries one breaking
change, and the notice to adopting apps are held until the chapters have been read.

The cost is volume: a rule is a page of fields, and a new audit comes with a fixture, a mutant and a row. That cost is what keeps a rule from being a suggestion.
