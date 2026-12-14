# The spec

The normative rules of the Ruby for Good design system, written to be adopted by any application.
The index is [`design.md`](../design.md). Each chapter is one file in this folder.

## How a rule is written

Every rule has a stable ID, so audits, the plugin and citations can point at it without depending
on a heading that might be reworded. The ID never changes and is never reused. A retired rule keeps
its ID, marked `Status: Retired`, with a pointer to what replaced it.

```
### A11Y-006 · Every control has an accessible name

**Rule.**      what must be true, in one or two sentences.
**Why.**       the WCAG criterion, the research, or the failure this prevents.
**Verify.**    how it is checked, as typed entries (below).
**Decide.**    what an adopting team has to decide, or "Nothing: holds as written."
**Default.**   what this system ships or recommends for that decision, and where it lives.
**Refs.**      WCAG criteria and other sources.
**Status.**    Stable | Beta | Experimental | Retired.
**Evidence.**  (optional) where the rule has no published equivalent, says so.
```

| Field | Why it exists |
| --- | --- |
| Rule | The part that holds on any stack. If it names a framework, a class, or a pixel value, it belongs in Default, not here. |
| Why | A rule with no reason cannot be weighed against a real constraint, and gets dropped the first time it is inconvenient. |
| Verify | A rule nobody can check drifts. "Manual" is an honest answer; blank is not. |
| Decide | The part that is the adopter's. A team's answer is recorded in its own decisions log, not by editing this spec. |
| Default | Lets a team adopt without deciding everything first. A default is a starting point, never a requirement. |
| Status | Lets a rule be introduced without being presented as settled. |

### Statuses

- **Stable.** A published source, or a measurement that can be repeated, supports the whole rule. An adopter can treat it as settled.
- **Beta.** A source or measurement supports part of the rule, or the rule is a practice taken from one product. It is kept and applied, and is expected to change as a source is found or a
  second system is checked. Its Evidence says which part is supported.
- **Experimental.** No source was found, or the source read points the other way. The rule is a choice this system made, and an adopter should weigh it as one.
- **Retired.** Replaced by another rule, which the status names. The ID is never reused.

Beta and Experimental rules are listed in [`weak-rules.md`](../docs/portability/weak-rules.md) with what would settle each, and the lint requires the row (GOV-002). The line between Beta and
Experimental is a judgment and the lint does not check it; it checks that the rule says which it is and is listed.

### Verify entries

Each line of **Verify** is one typed entry. A bare "Manual" is rejected: a rule nothing fails when
it is broken still has to say how to look.

```
- audit: `keyboard-audit.js#positive-tabindex`
- axe: `scrollable-region-focusable`
- manual: [procedure](manual-checks.md#a11y-011)
```

| Entry | What it must point at | What the lint confirms |
| --- | --- | --- |
| `audit: script#check` | A named check in a script in `bin/design/` | The script exists and has a `// CHECK check` marker directly above the code that does it |
| `axe: rule` | An axe-core rule id | The rule is in [`bin/design/axe-rules.json`](../bin/design/axe-rules.json), and whether this suite's own axe runs would execute it |
| `manual: [text](file#anchor)` | A written procedure | The file and its `<a id>` anchor exist |

Add `[stack: Name]` to an audit entry whose check only works on one framework. Such a rule is listed
as automated on one stack, not as automated.

A rule whose only verifiers are axe rules this suite never runs (axe tags some rules `best-practice`,
and `wcag-audit.js` runs only the `wcag2a`, `wcag2aa`, `wcag21a` and `wcag21aa` tags) is rejected,
because it would claim a check that cannot fire here. Give it a manual procedure or an audit.

A rule whose **Decide** is "Nothing" is a *requirement*. A rule with a real decision is a *slot*: the
principle is required, the value is yours.

## ID prefixes

| Prefix | Chapter |
| --- | --- |
| `A11Y` | [Accessibility](accessibility.md) |
| `FND` | [Foundations](foundations.md) |
| `COPY` | [Copy and content](copy.md) |
| `CMP` | [Components](components.md) |
| `PAT` | [Patterns](patterns.md) |
| `RSP` | [Responsive behavior](responsive.md) |
| `AUD` | [Auditing](auditing.md) |
| `ADP` | [Adopting](adopting.md) |
| `GOV` | [Governance](governance.md) |

More prefixes are added as chapters land, per [ADR 17](../docs/architecture/decisions/0017-archive-the-human-essentials-docs.md).

## Checked in CI

[`bin/design/spec-lint.py`](../bin/design/spec-lint.py) holds every chapter to this format and
generates [`rules.json`](rules.json) and [`coverage.md`](coverage.md), which lists the rules no audit
verifies. Run `python3 bin/design/spec-lint.py --write` after changing a rule. The lint checks that
what a rule names exists, down to the named check. It does not prove the check works: fixture tests do.

## Fixture tests

For an audit check a rule names, `spec/fixtures/` can hold a **fail page** (broken the way the check is
about) and a **pass page** (changed in a way that is not a violation, so the check must stay silent),
listed in [`manifest.json`](fixtures/manifest.json). `node bin/design/fixture-tests.js` runs the
canonical audit against each and requires it to report the first, with the stated text, and stay silent
on the second. A run that examined anything other than one page counts as a failure, because a check that
looked at nothing has not passed.

Two controls keep the fixtures honest. `--selftest` inverts every expectation and requires each run to
register as a mismatch. `--mutants` disables one check at a time in a copy of the audit and requires its
fixtures to notice, so a fixture that still passes with its check removed is caught. The lint requires a
mutant for every fixture check, and `coverage.md` marks the checks that have fixtures.

The component behavior checks a rule names (in the Storybook adapter's `behavior-checks/`) get the same control from
[`component-mutants.js`](../bin/design/adapters/storybook/component-mutants.js): it breaks that behavior in a temporary copy of the component source, rebuilds
Storybook from the copy, and requires the check to fail, after requiring it to pass unmutated. Your working tree is
read and never written, and the runner fails if the files it read changed while it ran, so a run that is killed
partway leaves nothing mutated behind.

A green run means: on these pages, this audit reports a violation of this shape and stays silent on this
benign shape. It does not mean the audit finds every violation of the rule.

Rules that are weaker than the rest (no published source, or one that only partly supports them) are
listed in [`weak-rules.md`](../docs/portability/weak-rules.md), with what would settle each.

## Provenance

Each rule is generalized from a rule in the archived original spec, or says it is new. The
mapping lives in [`docs/portability/rewrite-inventory.md`](../docs/portability/rewrite-inventory.md).
